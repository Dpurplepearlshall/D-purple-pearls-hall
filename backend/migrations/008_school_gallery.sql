ALTER TABLE school_site_pages
  DROP CONSTRAINT IF EXISTS school_site_pages_page_key_check;

ALTER TABLE school_site_pages
  ADD CONSTRAINT school_site_pages_page_key_check
  CHECK (page_key IN ('home', 'about', 'academics', 'islamic-education', 'admissions', 'calendar', 'fees', 'school-life', 'contact', 'gallery'));

INSERT INTO school_site_pages (page_key, title, intro, body)
VALUES ('gallery', 'Gallery', '', '')
ON CONFLICT (page_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS school_gallery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caption VARCHAR(120) NOT NULL,
  mime_type VARCHAR(32) NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  image_data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS school_gallery_created_at_idx ON school_gallery (created_at DESC);
