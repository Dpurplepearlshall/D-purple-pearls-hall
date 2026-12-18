import { describe, expect, it } from 'vitest';
import { hashPassword, comparePassword } from './auth.js';
import { academicSourceSchema, decodeGalleryImage, galleryCaptionSchema, galleryPhotoSchema, resultSchema, schoolInquirySchema, schoolSitePageKeySchema, schoolSitePageSchema, selfServicePasswordResetSchema, studentSchema } from './validation.js';

describe('password security', () => {
  it('hashes and verifies passwords without storing plaintext', async () => {
    const hash = await hashPassword('a-secure-password');
    expect(hash).not.toContain('a-secure-password');
    expect(await comparePassword('a-secure-password', hash)).toBe(true);
    expect(await comparePassword('wrong-password', hash)).toBe(false);
  });

  it('validates self-service password resets against school IDs and registered email format', () => {
    expect(selfServicePasswordResetSchema.safeParse({
      role: 'student',
      schoolId: 'ST-001',
      email: 'student@example.com',
      newPassword: 'a-new-secure-password'
    }).success).toBe(true);
    expect(selfServicePasswordResetSchema.safeParse({
      role: 'owner',
      schoolId: 'Umm Raaidah',
      email: 'student@example.com',
      newPassword: 'a-new-secure-password'
    }).success).toBe(false);
    expect(selfServicePasswordResetSchema.safeParse({
      role: 'teacher',
      schoolId: 'T-001',
      email: 'not-an-email',
      newPassword: 'a-new-secure-password'
    }).success).toBe(false);
  });

  describe('result validation', () => {
    it('requires a current class when uploading a term result', () => {
      const result = resultSchema.safeParse({
        studentAdmissionNumber: 'ST-001',
        term: 'Term 1',
        subject: 'Mathematics',
        score: 85
      });
      expect(result.success).toBe(false);
    });

    it('accepts a class and constrains scores to 100', () => {
      const result = resultSchema.parse({
        studentAdmissionNumber: 'ST-001',
        className: 'JSS 2A',
        term: 'Term 1',
        subject: 'Mathematics',
        score: 85
      });
      expect(result.className).toBe('JSS 2A');
      expect(() => resultSchema.parse({ ...result, score: 101 })).toThrow();
    });

    it('accepts Nursery 1 and Nursery 2 for student records', () => {
      expect(studentSchema.parse({ admissionNumber: 'N-001', name: 'Pearl Student', currentClass: 'Nursery 1' }).currentClass).toBe('Nursery 1');
      expect(studentSchema.parse({ admissionNumber: 'N-002', name: 'Pearl Student', currentClass: 'Nursery 2' }).currentClass).toBe('Nursery 2');
    });
  });

  describe('public school website validation', () => {
    it('accepts only known public page keys and bounded editable content', () => {
      expect(schoolSitePageKeySchema.safeParse('islamic-education').success).toBe(true);
      expect(schoolSitePageKeySchema.safeParse('gallery').success).toBe(true);
      expect(schoolSitePageKeySchema.safeParse('private-records').success).toBe(false);
      expect(schoolSitePageSchema.safeParse({
        title: 'About the school',
        intro: 'A short introduction.',
        body: 'School information.'
      }).success).toBe(true);
      expect(schoolSitePageSchema.safeParse({
        title: 'A',
        intro: '',
        body: ''
      }).success).toBe(false);
    });

    describe('school gallery validation', () => {
      it('accepts named image uploads using supported image formats', () => {
        expect(galleryPhotoSchema.safeParse({
          caption: 'Sports day',
          mimeType: 'image/jpeg',
          imageData: '/9j/4AAQSkZJRg=='
        }).success).toBe(true);
        expect(galleryPhotoSchema.safeParse({
          caption: 'Sports day',
          mimeType: 'text/html',
          imageData: 'PGh0bWw+'
        }).success).toBe(false);
      });

      it('validates gallery captions', () => {
        expect(galleryCaptionSchema.safeParse({ caption: 'School assembly' }).success).toBe(true);
        expect(galleryCaptionSchema.safeParse({ caption: 'x' }).success).toBe(false);
      });

      it('checks image bytes against their declared type and size limit', () => {
        expect(decodeGalleryImage('image/jpeg', '/9j/4AAQSkZJRg==')).not.toBeNull();
        expect(decodeGalleryImage('image/png', '/9j/4AAQSkZJRg==')).toBeNull();
        expect(decodeGalleryImage('image/jpeg', Buffer.alloc(1_000_001, 0xff).toString('base64'))).toBeNull();
      });
    });

    it('requires HTTPS for an optional academic source URL', () => {
      expect(academicSourceSchema.safeParse({ url: 'https://example.com/records' }).success).toBe(true);
      expect(academicSourceSchema.safeParse({ url: 'http://example.com/records' }).success).toBe(false);
      expect(academicSourceSchema.safeParse({ url: null }).success).toBe(true);
    });

    it('validates contact messages before they enter the owner inbox', () => {
      expect(schoolInquirySchema.safeParse({
        name: 'Amina Example',
        email: 'amina@example.com',
        subject: 'Admission question',
        message: 'Please share the admission requirements.'
      }).success).toBe(true);
      expect(schoolInquirySchema.safeParse({
        name: 'Amina Example',
        email: 'not-an-email',
        subject: 'Question',
        message: 'Short'
      }).success).toBe(false);
    });
  });
});
