import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createTablePdf } from './pdf.js';

const schoolLogo = readFileSync(new URL('../assets/school-logo.jpg', import.meta.url));
const schoolLogoWatermark = readFileSync(new URL('../assets/school-logo-watermark.jpg', import.meta.url));

describe('PDF data exports', () => {
  it('creates a table-formatted PDF and escapes text content', () => {
    const pdf = createTablePdf('Student List', [{
      title: 'Student List',
      headers: ['admission_number', 'name', 'current_class'],
      rows: [
        { admission_number: 'ST-001', name: 'A (Pearl) \\ Student', current_class: 'JSS 1' }
      ]
    }], schoolLogo, schoolLogoWatermark);
    const text = pdf.toString('ascii');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 1');
    expect(text).toContain('/MediaBox [0 0 842 595]');
    expect(text).toContain('/Subtype /Image');
    expect(text).toContain('/Logo Do');
    expect(text).toContain('/Watermark Do');
    expect(text).toContain('(Admission Number) Tj');
    expect(text).toContain('A \\(Pearl\\) \\\\ Student');
    expect(text).toContain(' re S');
    expect(text.endsWith('%%EOF')).toBe(true);
  });

  it('repeats table headings across pages for long exports', () => {
    const pdf = createTablePdf('Student List', [{
      title: 'Student List',
      headers: ['admission_number', 'name', 'current_class'],
      rows: Array.from({ length: 60 }, (_, index) => ({
        admission_number: `ST-${index + 1}`,
        name: `Student ${index + 1}`,
        current_class: 'JSS 1'
      }))
    }], schoolLogo, schoolLogoWatermark);
    const text = pdf.toString('ascii');
    expect(text).toMatch(/\/Count [2-9]/);
    expect((text.match(/\(Admission Number\) Tj/g) ?? []).length).toBeGreaterThan(1);
  });
});
