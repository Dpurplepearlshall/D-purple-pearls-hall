import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(120),
  password: z.string().min(8).max(128)
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(8).max(128),
  newPassword: z.string().min(8).max(128)
});

export const selfServicePasswordResetSchema = z.object({
  role: z.enum(['student', 'teacher']),
  schoolId: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9/-]+$/),
  email: z.string().trim().email().max(120),
  newPassword: z.string().min(8).max(128)
});

export const studentSchema = z.object({
  admissionNumber: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9/-]+$/),
  name: z.string().trim().min(2).max(120),
  currentClass: z.enum(['Nursery 1', 'Nursery 2', 'Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6', 'JSS 1', 'JSS 2', 'JSS 3', 'SS 1', 'SS 2', 'SS 3', 'Graduated'])
});

export const teacherSchema = z.object({
  teacherId: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9/-]+$/),
  name: z.string().trim().min(2).max(120)
});

export const registrationSchema = z.object({
  admissionNumber: z.string().trim().min(1).max(40),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(128)
});

export const teacherRegistrationSchema = z.object({
  teacherId: z.string().trim().min(1).max(40),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(128)
});

export const resultSchema = z.object({
  studentAdmissionNumber: z.string().trim().min(1).max(40),
  className: z.string().trim().min(1).max(80),
  term: z.enum(['Term 1', 'Term 2', 'Term 3']),
  subject: z.string().trim().min(1).max(80),
  score: z.number().min(0).max(100)
});

export const newsSchema = z.object({
  heading: z.string().trim().min(3).max(160),
  body: z.string().trim().min(1).max(10000)
});

export const schoolCalendarSchema = z.object({
  vacationDate: z.string().date().nullable(),
  resultsReleaseDate: z.string().date().nullable(),
  resumptionDate: z.string().date().nullable()
});

export const schoolSitePageKeySchema = z.enum([
  'home', 'about', 'academics', 'islamic-education', 'admissions', 'calendar', 'fees', 'school-life', 'contact', 'gallery'
]);

export const schoolSitePageSchema = z.object({
  title: z.string().trim().min(2).max(120),
  intro: z.string().trim().max(500),
  body: z.string().trim().max(12000)
});

export const academicSourceSchema = z.object({
  url: z.string().trim().url().max(2048).refine((value) => value.startsWith('https://'), 'The source document must use a secure HTTPS link.').nullable()
});

export const schoolInquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(5000)
});

export const galleryMediaSchema = z.object({
  caption: z.string().trim().min(2).max(120),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']),
  imageData: z.string().min(16).max(10_700_000).regex(/^[A-Za-z0-9+/]+={0,2}$/)
});

export const galleryVideoLinkSchema = z.object({
  caption: z.string().trim().min(2).max(120),
  videoUrl: z.string().trim().url().max(2048).refine(
    (value) => normalizeGalleryVideoUrl(value) !== null,
    'Use a secure YouTube or Vimeo video link.'
  )
});

export const galleryCaptionSchema = z.object({
  caption: z.string().trim().min(2).max(120)
});

type GalleryMimeType = 'image/jpeg' | 'image/png' | 'image/webp' | 'video/mp4' | 'video/webm';

export function decodeGalleryMedia(mimeType: GalleryMimeType, imageData: string): Buffer | null {
  const media = Buffer.from(imageData, 'base64');
  const valid = mimeType === 'image/jpeg'
    ? media.length >= 3 && media[0] === 0xff && media[1] === 0xd8 && media[2] === 0xff
    : mimeType === 'image/png'
      ? media.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      : mimeType === 'image/webp'
        ? media.length >= 12 && media.toString('ascii', 0, 4) === 'RIFF' && media.toString('ascii', 8, 12) === 'WEBP'
        : mimeType === 'video/mp4'
          ? media.length >= 12 && media.toString('ascii', 4, 8) === 'ftyp'
          : media.length >= 4 && media.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  const maxBytes = mimeType.startsWith('image/') ? 1_000_000 : 8_000_000;
  return valid && media.length <= maxBytes ? media : null;
}

export function normalizeGalleryVideoUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;

    const host = url.hostname.toLowerCase();
    if (['youtube.com', 'www.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'youtu.be', 'www.youtu.be'].includes(host)) {
      const videoId = host.endsWith('youtu.be')
        ? url.pathname.split('/').filter(Boolean)[0]
        : url.pathname === '/watch'
          ? url.searchParams.get('v')
          : url.pathname.match(/^\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
      return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)
        ? `https://www.youtube-nocookie.com/embed/${videoId}`
        : null;
    }

    if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
      const videoId = url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];
      return videoId ? `https://player.vimeo.com/video/${videoId}` : null;
    }

    return null;
  } catch {
    return null;
  }
}
