ALTER TABLE school_gallery
  ALTER COLUMN image_data DROP NOT NULL;

ALTER TABLE school_gallery
  ADD COLUMN IF NOT EXISTS media_type VARCHAR(16) NOT NULL DEFAULT 'image';

ALTER TABLE school_gallery
  ADD COLUMN IF NOT EXISTS source_url TEXT;

ALTER TABLE school_gallery
  DROP CONSTRAINT IF EXISTS school_gallery_mime_type_check;

ALTER TABLE school_gallery
  ADD CONSTRAINT school_gallery_mime_type_check
  CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/embed'));

ALTER TABLE school_gallery
  DROP CONSTRAINT IF EXISTS school_gallery_media_type_check;

ALTER TABLE school_gallery
  ADD CONSTRAINT school_gallery_media_type_check
  CHECK (media_type IN ('image', 'video'));

ALTER TABLE school_gallery
  DROP CONSTRAINT IF EXISTS school_gallery_video_source_check;

ALTER TABLE school_gallery
  ADD CONSTRAINT school_gallery_video_source_check
  CHECK (
    (media_type = 'image' AND mime_type IN ('image/jpeg', 'image/png', 'image/webp') AND image_data IS NOT NULL AND source_url IS NULL)
    OR (media_type = 'video' AND (
      (mime_type IN ('video/mp4', 'video/webm') AND image_data IS NOT NULL AND source_url IS NULL)
      OR (mime_type = 'video/embed' AND image_data IS NULL AND source_url IS NOT NULL AND source_url ~ '^https://(www\.youtube-nocookie\.com/embed/[A-Za-z0-9_-]{11}|player\.vimeo\.com/video/[0-9]+)$')
    ))
  );

ALTER TABLE school_site_settings
  ADD COLUMN IF NOT EXISTS directory_profile_seeded BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE school_site_pages
SET intro = 'A British-Nigerian curriculum and school facilities in Akowonjo, Alimosho, Lagos.'
WHERE page_key = 'about' AND body = '' AND intro = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET body = 'The public SchoolsCompass school profile describes D Purple Pearls Hall as a school in Akowonjo, Alimosho, Lagos, with the motto “Leading our young pearls to excellence.” Its profile lists a British-Nigerian curriculum, day and boarding, and facilities including an ICT centre, playground, sick bay, school bus, library, laboratory, swimming pool, multipurpose hall, and interactive whiteboards. It also lists activities such as swimming, debate, quizzes, spelling bee, arts and crafts, excursions, and voice training. Details can change; please confirm current programmes and facilities with the school. Source: https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a'
WHERE page_key = 'about' AND body = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET intro = 'Classes, curriculum, facilities, and school activities.'
WHERE page_key = 'academics' AND body = '' AND intro = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET body = 'The SchoolsCompass profile lists a British-Nigerian curriculum, a standard ICT centre, library and laboratory, interactive whiteboards, and activities including swimming, quizzes, debate, spelling bee, voice training, and arts and crafts. The profile says children can begin learning to read from age 3 and Qur’an reading, writing, and memorisation from age 2; contact the school to confirm current age groups and programme availability. The school website also describes Qur’an memorisation and Islamic learning. Ask the school to confirm current class availability, subjects, timetable, and programme details. Source: https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a'
WHERE page_key = 'academics' AND body = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET intro = 'Ask the school about available classes, entrance requirements, application dates, and visits.'
WHERE page_key = 'admissions' AND body = '' AND intro = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET body = 'The SchoolsCompass profile lists day and boarding options and says children can begin learning to read from age 3 and Qur’an reading, writing, and memorisation from age 2. These are directory-profile statements, not a guarantee of current class availability or admission. Requirements, available places, entrance dates, and application forms may change, so contact the school directly to confirm the current admission process. Source: https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a'
WHERE page_key = 'admissions' AND body = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET intro = 'Ask the school for a current fee schedule and payment instructions.'
WHERE page_key = 'fees' AND body = '' AND intro = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET body = 'The SchoolsCompass profile reviewed on 18 December 2026 lists an estimated tuition range of ₦50,000–₦150,000 per term and a sibling discount. These are directory estimates, not an official invoice or current fee quote. Confirm tuition, boarding charges, discounts, due dates, and approved payment methods directly with the school before paying. Source: https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a'
WHERE page_key = 'fees' AND body = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET intro = 'School events, clubs, sports, and activities.'
WHERE page_key = 'school-life' AND body = '' AND intro = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET body = 'The public SchoolsCompass profile lists swimming, quizzes and debate, spelling bee, prize-giving, excursions, voice training, martial arts, taekwondo, mathematics, entrepreneurship, press, and art and craft among its activities and clubs. Offerings may vary by term; contact the school to confirm. Source: https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a'
WHERE page_key = 'school-life' AND body = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET intro = 'Visit or contact the school in Akowonjo, Alimosho, Lagos.'
WHERE page_key = 'contact' AND body = '' AND intro = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_pages
SET body = 'The SchoolsCompass profile lists the address as 9, Olowologbon Street, Sobo bus stop, Akowonjo, Alimosho, Lagos State, and the phone number 0805 510 1313. It lists dpurplepearlshall.com as the school website. Please confirm current contact details and directions with the school. Source: https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a'
WHERE page_key = 'contact' AND body = ''
  AND (SELECT directory_profile_seeded FROM school_site_settings WHERE id = TRUE) = FALSE;

UPDATE school_site_settings
SET directory_profile_seeded = TRUE
WHERE id = TRUE AND directory_profile_seeded = FALSE;
