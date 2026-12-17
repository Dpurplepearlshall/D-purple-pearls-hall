CREATE TABLE IF NOT EXISTS school_site_pages (
  page_key VARCHAR(32) PRIMARY KEY CHECK (
    page_key IN ('home', 'about', 'academics', 'islamic-education', 'admissions', 'calendar', 'fees', 'school-life', 'contact')
  ),
  title VARCHAR(120) NOT NULL,
  intro VARCHAR(500) NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO school_site_pages (page_key, title, intro) VALUES
  ('home', 'Welcome to D Purple Pearls Hall', 'A school introduction, welcoming message, key announcements, and admission highlights will be published here.'),
  ('about', 'About Us', 'School history, vision, mission, values, leadership, facilities, and Islamic educational philosophy.'),
  ('academics', 'Academics', 'Classes, curriculum, subjects, academic calendar, examinations, teaching approach, timetables, assignments, and results.'),
  ('islamic-education', 'Islamic Education', 'Qur''an memorisation, Tajweed, Arabic, Islamic Studies, Aqeedah, Fiqh, Seerah, and character development.'),
  ('admissions', 'Admissions', 'Admission requirements, available classes, entrance examination dates, application details, and admission enquiries.'),
  ('calendar', 'School Calendar', 'Academic calendar, examination dates, school events, holidays, and meetings.'),
  ('fees', 'Fees & Payments', 'Public school-fee information. Private invoices, balances, payment histories, and receipts are not available on the public portal.'),
  ('school-life', 'School Life', 'Extracurricular activities, sports, clubs, events, hostel life, student achievements, and school gallery updates.'),
  ('contact', 'Contact Us', 'School address, phone numbers, email, office hours, and directions will be published here.')
ON CONFLICT (page_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS school_site_settings (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  academic_source_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT school_site_settings_academic_source_url_https
    CHECK (academic_source_url IS NULL OR academic_source_url ~ '^https://')
);

INSERT INTO school_site_settings (id) VALUES (TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS school_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  subject VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS school_inquiries_created_at_idx ON school_inquiries (created_at DESC);
