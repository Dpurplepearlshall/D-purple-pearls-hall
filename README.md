# D-purple pearls hall

Full-stack school whitelist portal built with React/Vite/TypeScript, an Express/Node TypeScript API, and PostgreSQL.

## Features

- Owner login uses the configured owner username; students sign in with their admission number and teachers with their teacher ID. Login uses JWT authentication and bcrypt password hashing.
- Students and teachers can register only when their admission number/teacher ID is active on the owner-managed whitelist; they provide a Gmail address and password, while their display name comes from the school record.
- Inactive or unlisted accounts cannot log in and receive a contact-owner message.
- Owner console to add, class-group, list, and deactivate students and teachers. Deactivating removes the login but preserves student records and past scores.
- Public school home page with announcements, owner-managed news posts, and vacation, results-release, and resumption dates.
- Public school website with seven main sections (Home, About, Academics, Admissions, News & Calendar, Gallery, and Contact Us); the owner can edit all school information pages and publish updates directly.
- School photo gallery with owner-only photo uploads, captions, caption editing, and deletion; the latest photos are previewed on the public home page.
- Contact-form messages are stored privately in the owner's contact inbox. Public fee content is informational only; private invoices, balances, and payment histories are not exposed.
- Owner-only Records & backups settings can link to an HTTPS academic source document; official student results continue to be stored in the portal database.
- Students can be entered in Nigerian class order (Nursery 1-2, Primary 1-6, JSS 1-3, SS 1-3); classes advance once annually from September, and SS 3 advances to Graduated.
- Teachers and owners can upload term results for an active student, including the student's current class; the class is retained with every result and in the upload history.
- Students see each term average out of 100 and their rank among students with results in that term.
- Student rankings are calculated within each class and term, not across the whole school.
- Students and owners can print a term report card showing subjects, scores, letter grades, average, and ranking.
- Owners can select an admission number in the student list to inspect the student's scores and the complete term ranking.
- Owner activity page lists login and result-upload events with timestamps.
- Students and teachers can reset their own password without owner approval by entering their school ID and the email address registered to their active account.
- The owner can download student, teacher, result, and activity reports as PDFs, plus a complete PDF data backup. Backups exclude passwords, password hashes, and tokens and should be stored securely.
- Owners can preview the branded PDF reports in the portal before downloading. Clicking a student's admission number opens a dedicated student-results page with class rankings.
- The secure online portal is installable as a Progressive Web App on supported browsers and can be added to a phone or computer home screen.
- SQL migration and create-only environment-driven owner seed, so an owner-changed password persists across restarts; no credentials or secrets are committed.

## Local setup

Requirements: Node.js 20+, npm, and PostgreSQL 14+.

1. Create a database, for example `d_purple_pearls`.
2. Copy `backend/.env.example` to `backend/.env` and set:
   - `DATABASE_URL` to your PostgreSQL connection string.
   - `JWT_SECRET` to a long random value (never commit it).
   - `OWNER_USERNAME` (default `Umm Raaidah`) and `OWNER_PASSWORD` to the first owner login. The password must be 8+ characters.
   - `FRONTEND_URL` to `http://localhost:5173`.
3. Copy `frontend/.env.example` to `frontend/.env` (the default API URL is suitable locally).
4. From the repository root run:

   ```sh
   npm install
   npm run migrate --workspace backend
   npm run seed --workspace backend
   npm run dev
   ```

   The API runs on `http://localhost:4000`; the Vite UI runs on `http://localhost:5173`.

To validate without starting servers:

```sh
npm run typecheck
npm run build
npm test
```

## Using the portal

The public school website presents seven main sections, including the Gallery. Use Apply to view admission enquiries, Contact to send the school a message, and Portal Login for student and staff accounts. Only publish confirmed school facts and authentic school photos. In the owner console, use Gallery to upload JPEG, PNG, or WebP school photos up to 1 MB, set and edit captions, and remove photos. Gallery images are shown on the public home page and Gallery section. Log in as the seeded owner, add active students with their class and teachers, then have each person register using their whitelisted ID and a password. Use Public website to edit and immediately publish section content, School news and School calendar to update announcements and dates, and Contact inbox to respond to visitor messages. The Records & backups tab keeps an optional HTTPS source-document link private to the owner; results remain in the secure portal database. If a student or teacher forgets a password, they can use the login page's “Forgot your password?” link and provide their school ID, registered email, and a new password; the owner does not need to approve the reset. Teachers upload results for active student admission numbers with current class, term, subjects, and scores. Students see term histories, averages, and rankings and can print a term report card. Owners can click an admission number in the class-grouped student register to inspect both active and inactive students' historical scores and class rankings, and print a term report card. Use Records & backups to download student, teacher, result, and activity reports as tables in PDF format or a complete PDF school-data backup. These reports omit account status and record-creation timestamps; the activity report retains event times. Keep downloaded exports and backups private; they do not contain login credentials.

## Environment variables

### Backend

`PORT` (default `4000`), `DATABASE_URL`, `JWT_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD`, and `FRONTEND_URL`.

### Frontend

`VITE_API_URL` (default `http://localhost:4000/api`).

## Render deployment

`render.yaml` defines the existing static frontend, an API web service, and a PostgreSQL database. The Blueprint uses only Free plans, sets a generated JWT secret, and prompts for `OWNER_PASSWORD`. On Free web services, database migrations and owner seeding run at API startup because Render does not support pre-deploy commands on Free instances.

Free Render resources are suitable only for a temporary demonstration, not production school records: the API can spin down after inactivity, and a Free PostgreSQL database expires 30 days after creation, has no backups, and is deleted after a further 14-day grace period unless upgraded. Export records and upgrade to a persistent database before the expiry date. If the Blueprint or its plan settings change, verify that every resource remains on the Free plan before deployment; do not add a payment method unless you explicitly decide to use paid resources. Configure email delivery separately before sending notifications; storing Gmail addresses is supported, but this project does not send email without an SMTP/provider credential.
# D-purple pearls hall

Full-stack school whitelist portal built with React/Vite/TypeScript, an Express/Node TypeScript API, and PostgreSQL.

## Features

- Owner login uses the configured owner username; students sign in with their admission number and teachers with their teacher ID. Login uses JWT authentication and bcrypt password hashing.
- Students and teachers can register only when their admission number/teacher ID is active on the owner-managed whitelist; they provide a Gmail address and password, while their display name comes from the school record.
- Inactive or unlisted accounts cannot log in and receive a contact-owner message.
- Owner console to add, class-group, list, and deactivate students and teachers. Deactivating removes the login but preserves student records and past scores.
- Public school home page with announcements, owner-managed news posts, and vacation, results-release, and resumption dates.
- Public school website with six main sections (Home, About, Academics, Admissions, News & Calendar, and Contact Us); the owner can edit all school information pages and publish updates directly.
- Contact-form messages are stored privately in the owner's contact inbox. Public fee content is informational only; private invoices, balances, and payment histories are not exposed.
- Owner-only Records & backups settings can link to an HTTPS academic source document; official student results continue to be stored in the portal database.
- Students can be entered in Nigerian class order (Nursery 1-2, Primary 1-6, JSS 1-3, SS 1-3); classes advance once annually from September, and SS 3 advances to Graduated.
- Teachers and owners can upload term results for an active student, including the student's current class; the class is retained with every result and in the upload history.
- Students see each term average out of 100 and their rank among students with results in that term.
- Student rankings are calculated within each class and term, not across the whole school.
- Students and owners can print a term report card showing subjects, scores, letter grades, average, and ranking.
- Owners can select an admission number in the student list to inspect the student's scores and the complete term ranking.
- Owner activity page lists login and result-upload events with timestamps.
- Students and teachers can reset their own password without owner approval by entering their school ID and the email address registered to their active account.
- The owner can download student, teacher, result, and activity reports as PDFs, plus a complete PDF data backup. Backups exclude passwords, password hashes, and tokens and should be stored securely.
- Owners can preview the branded PDF reports in the portal before downloading. Clicking a student's admission number opens a dedicated student-results page with class rankings.
- The secure online portal is installable as a Progressive Web App on supported browsers and can be added to a phone or computer home screen.
- SQL migration and create-only environment-driven owner seed, so an owner-changed password persists across restarts; no credentials or secrets are committed.

## Local setup

Requirements: Node.js 20+, npm, and PostgreSQL 14+.

1. Create a database, for example `d_purple_pearls`.
2. Copy `backend/.env.example` to `backend/.env` and set:
   - `DATABASE_URL` to your PostgreSQL connection string.
   - `JWT_SECRET` to a long random value (never commit it).
   - `OWNER_USERNAME` (default `Umm Raaidah`) and `OWNER_PASSWORD` to the first owner login. The password must be 8+ characters.
   - `FRONTEND_URL` to `http://localhost:5173`.
3. Copy `frontend/.env.example` to `frontend/.env` (the default API URL is suitable locally).
4. From the repository root run:

   ```sh
   npm install
   npm run migrate --workspace backend
   npm run seed --workspace backend
   npm run dev
   ```

   The API runs on `http://localhost:4000`; the Vite UI runs on `http://localhost:5173`.

To validate without starting servers:

```sh
npm run typecheck
npm run build
npm test
```

## Using the portal

The public school website presents six main sections. Use Apply to view admission enquiries, Contact to send the school a message, and Portal Login for student and staff accounts. Only publish confirmed school facts and authentic school photos. Log in as the seeded owner, add active students with their class and teachers, then have each person register using their whitelisted ID and a password. Use Public website to edit and immediately publish section content, School news and School calendar to update announcements and dates, and Contact inbox to respond to visitor messages. The Records & backups tab keeps an optional HTTPS source-document link private to the owner; results remain in the secure portal database. If a student or teacher forgets a password, they can use the login page's “Forgot your password?” link and provide their school ID, registered email, and a new password; the owner does not need to approve the reset. Teachers upload results for active student admission numbers with current class, term, subjects, and scores. Students see term histories, averages, and rankings and can print a term report card. Owners can click an admission number in the class-grouped student register to inspect both active and inactive students' historical scores and class rankings, and print a term report card. Use Records & backups to download student, teacher, result, and activity reports as tables in PDF format or a complete PDF school-data backup. These reports omit account status and record-creation timestamps; the activity report retains event times. Keep downloaded exports and backups private; they do not contain login credentials.

## Environment variables

### Backend

`PORT` (default `4000`), `DATABASE_URL`, `JWT_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD`, and `FRONTEND_URL`.

### Frontend

`VITE_API_URL` (default `http://localhost:4000/api`).

## Render deployment

`render.yaml` defines the existing static frontend, an API web service, and a PostgreSQL database. The Blueprint uses only Free plans, sets a generated JWT secret, and prompts for `OWNER_PASSWORD`. On Free web services, database migrations and owner seeding run at API startup because Render does not support pre-deploy commands on Free instances.

Free Render resources are suitable only for a temporary demonstration, not production school records: the API can spin down after inactivity, and a Free PostgreSQL database expires 30 days after creation, has no backups, and is deleted after a further 14-day grace period unless upgraded. Export records and upgrade to a persistent database before the expiry date. If the Blueprint or its plan settings change, verify that every resource remains on the Free plan before deployment; do not add a payment method unless you explicitly decide to use paid resources. Configure email delivery separately before sending notifications; storing Gmail addresses is supported, but this project does not send email without an SMTP/provider credential.
