import { useEffect, useState } from 'react';
import { api, type Activity, type GalleryMedia, type NewsPost, type PublicHome, type Result, type SchoolCalendar, type SchoolInquiry, type SchoolSitePage, type SitePage, type Student, type StudentResultDetails, type Teacher, type TermSummary, type User } from './api';

type Notice = { type: 'error' | 'success'; text: string } | null;
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};
const date = (value: string) => new Date(value).toLocaleString();
const activityTitle = (event: string) => ({
  login: 'Signed in',
  result_uploaded: 'Result uploaded',
  gallery_media_added: 'Gallery media added',
  gallery_media_updated: 'Gallery caption updated',
  gallery_media_deleted: 'Gallery media removed'
}[event] ?? event.replace(/_/g, ' '));
const schoolClasses = ['Nursery 1', 'Nursery 2', 'Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6', 'JSS 1', 'JSS 2', 'JSS 3', 'SS 1', 'SS 2', 'SS 3', 'Graduated'];
const publicSections: { key: SchoolSitePage; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'about', label: 'About Us' },
  { key: 'academics', label: 'Academics' },
  { key: 'admissions', label: 'Admissions' },
  { key: 'calendar', label: 'News & Calendar' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'contact', label: 'Contact Us' }
];
const editableWebsiteSections: { key: SchoolSitePage; label: string }[] = [
  ...publicSections,
  { key: 'islamic-education', label: 'Islamic Education' },
  { key: 'fees', label: 'Fees & Payments' },
  { key: 'school-life', label: 'School Life' }
];
type OwnerTab = 'students' | 'teachers' | 'activity' | 'news' | 'calendar' | 'gallery' | 'website' | 'inquiries' | 'password' | 'data';
const ownerTabs: { key: OwnerTab; label: string }[] = [
  { key: 'students', label: 'Students' },
  { key: 'teachers', label: 'Teachers' },
  { key: 'activity', label: 'Activity log' },
  { key: 'news', label: 'School news' },
  { key: 'calendar', label: 'School calendar' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'website', label: 'Public website' },
  { key: 'inquiries', label: 'Contact inbox' },
  { key: 'password', label: 'Password' },
  { key: 'data', label: 'Records & backups' }
];

function InstallAppButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  useEffect(() => {
    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
  }, []);
  if (!prompt) return null;
  return <button className="secondary install-button" onClick={async () => {
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }}>Install app</button>;
}

function Field({ label, value, onChange, type = 'text', placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return <label><span>{label}</span><input required type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></label>;
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label><span>{label}</span><input type="date" value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}

function GalleryPreview({ item, owner = false }: { item: GalleryMedia; owner?: boolean }) {
  if (item.media_type === 'video' && item.source_url) {
    return <iframe
      className="gallery-video-embed"
      src={item.source_url}
      title={item.caption}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      allow="encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
    />;
  }
  if (item.media_type === 'video') {
    return <video className={owner ? 'gallery-video owner-media-preview' : 'gallery-video'} controls preload="metadata">
      <source src={api.galleryMediaUrl(item.id)} type={item.mime_type ?? undefined} />
      Your browser does not support video playback.
    </video>;
  }
  return <img
    className={owner ? 'owner-media-preview' : undefined}
    src={api.galleryMediaUrl(item.id)}
    alt={item.caption}
    loading="lazy"
  />;
}

function Login({ onLogin, onBack, initialOwnerMode }: { onLogin: (user: User, token: string) => void; onBack: () => void; initialOwnerMode: boolean }) {
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [register, setRegister] = useState(false);
  const [ownerMode, setOwnerMode] = useState(initialOwnerMode);
  const [registerRole, setRegisterRole] = useState<'student' | 'teacher'>('student');
  const [notice, setNotice] = useState<Notice>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryRole, setRecoveryRole] = useState<'student' | 'teacher'>('student');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryConfirm, setRecoveryConfirm] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setNotice(null);
    try {
      if (register) {
        const result = registerRole === 'student'
          ? await api.registerStudent(identifier, email, password)
          : await api.registerTeacher(identifier, email, password);
        setNotice({ type: 'success', text: result.message }); setRegister(false);
      } else {
        const result = await api.login(identifier, password);
        localStorage.setItem('token', result.token); onLogin(result.user, result.token);
      }
    } catch (error) { setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Something went wrong.' }); }
  };
  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault(); setNotice(null);
    if (recoveryPassword !== recoveryConfirm) {
      setNotice({ type: 'error', text: 'The new passwords do not match.' });
      return;
    }
    try {
      const result = await api.resetOwnPassword(recoveryRole, identifier, recoveryEmail, recoveryPassword);
      setNotice({ type: 'success', text: result.message });
      setRecoveryMode(false);
      setPassword('');
      setRecoveryPassword('');
      setRecoveryConfirm('');
    } catch (error) { setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to reset the password.' }); }
  };
  return <main className="auth-shell">
    <section className="auth-card">
      <img className="brand-mark" src="/school-logo.jpg" alt="D Purple Pearls Hall logo" />
      <p className="eyebrow">D-PURPLE PEARLS HALL</p>
      <h1>{recoveryMode ? 'Reset your password' : register ? `${registerRole === 'student' ? 'Student' : 'Teacher'} registration` : ownerMode ? 'Owner login' : 'Welcome back'}</h1>
      <p className="muted">{recoveryMode ? 'Enter your school ID and the email address on your account to set a new password.' : register ? `Your ${registerRole === 'student' ? 'admission number' : 'teacher ID'} must be on the owner's active whitelist. Your registered name comes from the school record.` : ownerMode ? 'Sign in to manage whitelists, accounts, and activity.' : 'Students use their admission number and teachers use their teacher ID to sign in.'}</p>
      {notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}
      {recoveryMode ? <form onSubmit={resetPassword}>
        <div className="role-toggle"><button type="button" className={recoveryRole === 'student' ? 'selected' : ''} onClick={() => setRecoveryRole('student')}>Student</button><button type="button" className={recoveryRole === 'teacher' ? 'selected' : ''} onClick={() => setRecoveryRole('teacher')}>Teacher</button></div>
        <Field label={recoveryRole === 'student' ? 'Admission number' : 'Teacher ID'} value={identifier} onChange={setIdentifier} />
        <Field label="Registered email address" type="email" value={recoveryEmail} onChange={setRecoveryEmail} />
        <Field label="New password" type="password" value={recoveryPassword} onChange={setRecoveryPassword} placeholder="At least 8 characters" />
        <Field label="Confirm new password" type="password" value={recoveryConfirm} onChange={setRecoveryConfirm} placeholder="Enter the new password again" />
        <button className="primary" type="submit">Change password</button>
        <button type="button" className="link-button secondary-link" onClick={() => { setRecoveryMode(false); setNotice(null); }}>Back to sign in</button>
      </form> : <>
        <form onSubmit={submit}>
          {register && <><div className="role-toggle"><button type="button" className={registerRole === 'student' ? 'selected' : ''} onClick={() => setRegisterRole('student')}>Student</button><button type="button" className={registerRole === 'teacher' ? 'selected' : ''} onClick={() => setRegisterRole('teacher')}>Teacher</button></div><Field label={registerRole === 'student' ? 'Admission number' : 'Teacher ID'} value={identifier} onChange={setIdentifier} /><Field label="Gmail address" type="email" value={email} onChange={setEmail} placeholder="you@gmail.com" /></>}
          {!register && <Field label={ownerMode ? 'Owner name' : 'Admission number or Teacher ID'} type="text" value={identifier} onChange={setIdentifier} placeholder={ownerMode ? 'Umm Raaidah' : 'Enter your school ID'} />}
          <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="At least 8 characters" />
          <button className="primary" type="submit">{register ? `Create ${registerRole} account` : 'Sign in'}</button>
        </form>
        {!register && !ownerMode && <button className="link-button secondary-link" onClick={() => { setRecoveryMode(true); setRecoveryRole('student'); setIdentifier(''); setNotice(null); }}>Forgot your password?</button>}
        <button className="link-button" onClick={() => { setRegister(!register); setOwnerMode(false); setNotice(null); }}>{register ? 'Already registered? Sign in' : 'Student or teacher: create account'}</button>
        {!register && <button className="link-button secondary-link" onClick={() => { setOwnerMode(!ownerMode); setNotice(null); }}>{ownerMode ? 'Back to student/teacher login' : 'Owner login'}</button>}
        {!register && <button className="link-button secondary-link" onClick={onBack}>Back to school news</button>}
      </>}
    </section>
  </main>;
}

function NewsHome({ onLogin }: { onLogin: (ownerMode: boolean) => void }) {
  const [home, setHome] = useState<PublicHome | null>(null);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState<SchoolSitePage>('home');
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactNotice, setContactNotice] = useState<Notice>(null);
  const [sending, setSending] = useState(false);
  useEffect(() => { api.publicHome().then(setHome).catch((e) => setError(e instanceof Error ? e.message : 'Unable to load school website content.')); }, []);
  const dateValue = (value: string | null | undefined) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : 'Not announced';
  const announcedDates = home?.calendar ? [
    ['Vacation begins', home.calendar.vacation_date],
    ['Results released', home.calendar.results_release_date],
    ['School resumes', home.calendar.resumption_date]
  ].filter((item): item is [string, string] => Boolean(item[1])) : [];
  const page = home?.pages.find((item) => item.page_key === activeSection);
  const switchSection = (section: SchoolSitePage) => {
    setActiveSection(section);
    setContactNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const submitContact = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setContactNotice(null);
    try {
      const result = await api.sendInquiry(contact);
      setContactNotice({ type: 'success', text: result.message });
      setContact({ name: '', email: '', subject: '', message: '' });
    } catch (submitError) {
      setContactNotice({ type: 'error', text: submitError instanceof Error ? submitError.message : 'Unable to send your message.' });
    } finally {
      setSending(false);
    }
  };
  return <main className="news-page">
    <header className="news-header"><button className="news-brand" onClick={() => switchSection('home')}><img className="small-brand" src="/school-logo.jpg" alt="D Purple Pearls Hall logo" /><strong>D-PURPLE PEARLS HALL</strong></button><nav><InstallAppButton /><button className="owner-entry" onClick={() => onLogin(true)}>Owner login</button><button className="portal-entry" onClick={() => onLogin(false)}>Portal Login <span>Students & staff</span></button></nav></header>
    <nav className="public-nav" aria-label="School website">
      {publicSections.map((item) => <button key={item.key} className={activeSection === item.key ? 'active' : ''} onClick={() => switchSection(item.key)}>{item.label}</button>)}
    </nav>
    {error && <p className="notice error public-error">{error}</p>}
    {page ? <section className={`public-hero public-hero-${activeSection}`}>
      <img src="/school-logo.jpg" alt="" />
      <p className="eyebrow">D-PURPLE PEARLS HALL</p>
      <h1>{page.title}</h1>
      {page.intro.trim() && <p>{page.intro}</p>}
      {activeSection === 'home' && <div className="home-actions">
        <button className="primary public-cta" onClick={() => switchSection('admissions')}>Apply</button>
        <button className="secondary public-cta" onClick={() => onLogin(false)}>Portal Login</button>
        <button className="secondary public-cta" onClick={() => switchSection('contact')}>Contact</button>
      </div>}
    </section> : null}
    {activeSection === 'calendar' && announcedDates.length > 0 && <section className="calendar-strip public-calendar">
      {announcedDates.map(([label, value]) => <div key={label}><span>{label}</span><strong>{dateValue(value)}</strong></div>)}
    </section>}
    {page && <section className="public-content">
      {page.body.trim() && page.body.split(/\n\s*\n/).map((paragraph, index) => <p key={`${page.page_key}-${index}`}>{paragraph}</p>)}
      {page.body.includes('https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a') && <p><a href="https://schoolscompass.com.ng/d-purple-pearls-hall-05b0a" target="_blank" rel="noreferrer">View the SchoolsCompass profile used as a source</a></p>}
      {activeSection === 'about' && !page.body.trim() && <>
        <p>For confirmed information about the school's history, mission, and leadership, please contact the school.</p>
        <button className="secondary" onClick={() => switchSection('contact')}>Contact the school</button>
      </>}
      {activeSection === 'academics' && !page.body.trim() && <>
        <p>Classes include Nursery 1–2, Primary 1–6, JSS 1–3, and SS 1–3.</p>
        <h2>Islamic education</h2>
        <p>Qur'an memorisation, Tajweed, Arabic, Islamic Studies, Aqeedah, Fiqh, Seerah, and character development.</p>
      </>}
      {activeSection === 'calendar' && !page.body.trim() && (home?.news.length ?? 0) === 0 && announcedDates.length === 0 &&
        <p>There are no school announcements or confirmed calendar dates to display.</p>}
      {activeSection === 'gallery' && <div className="gallery-grid">
        {home?.gallery.length ? home.gallery.map((item) => <figure className="gallery-card" key={item.id}>
          <GalleryPreview item={item} />
          <figcaption>{item.caption}</figcaption>
        </figure>) : <p className="muted">School photos and videos will appear here when the school adds them.</p>}
      </div>}
      {activeSection === 'admissions' && <>
        <p>For current admission requirements, application dates, and fees, send an enquiry to the school.</p>
        <button className="primary public-cta" onClick={() => switchSection('contact')}>Contact admissions</button>
      </>}
      {activeSection === 'academics' && <div className="public-action-card"><h2>Student academic records</h2><p>Personal results and student records are protected in the secure school portal.</p><button className="secondary" onClick={() => onLogin(false)}>Open secure student portal</button></div>}
      {activeSection === 'contact' && <form className="contact-form" onSubmit={submitContact}>
        <h2>Send a message to the school</h2>
        {contactNotice && <div className={`notice ${contactNotice.type}`}>{contactNotice.text}</div>}
        <Field label="Your name" value={contact.name} onChange={(value) => setContact({ ...contact, name: value })} />
        <Field label="Email address" type="email" value={contact.email} onChange={(value) => setContact({ ...contact, email: value })} />
        <Field label="Subject" value={contact.subject} onChange={(value) => setContact({ ...contact, subject: value })} />
        <label><span>Message</span><textarea required minLength={10} maxLength={5000} rows={6} value={contact.message} onChange={(event) => setContact({ ...contact, message: event.target.value })} /></label>
        <button className="primary" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
      </form>}
    </section>}
    {(activeSection === 'home' || activeSection === 'calendar') && (home?.news.length ?? 0) > 0 && <section className="public-announcements">
      <div className="section-title"><p className="eyebrow">WHAT'S HAPPENING</p><h2>School announcements</h2></div>
      <div className="news-grid">{home?.news.map((item) => <article className="news-card" key={item.id}><time>{date(item.created_at)}</time><h2>{item.heading}</h2><p>{item.body}</p></article>)}</div>
    </section>}
    {activeSection === 'home' && <section className="home-gallery">
      <div className="section-title"><p className="eyebrow">SCHOOL PHOTOS & VIDEOS</p><h2>Gallery</h2></div>
      {home?.gallery.length ? <div className="gallery-grid">
        {home.gallery.slice(0, 3).map((item) => <figure className="gallery-card" key={item.id}>
          <GalleryPreview item={item} />
          <figcaption>{item.caption}</figcaption>
        </figure>)}
      </div> : <p className="gallery-empty">School photos and videos will appear here when the school adds them.</p>}
      <button className="secondary gallery-link" onClick={() => switchSection('gallery')}>View Gallery</button>
    </section>}
    <footer className="public-footer">
      <img src="/school-logo.jpg" alt="D Purple Pearls Hall logo" />
      <p>D-Purple Pearls Hall</p>
      <div className="footer-actions"><button onClick={() => switchSection('contact')}>Contact</button><button onClick={() => onLogin(false)}>Student & staff portal</button><button onClick={() => onLogin(true)}>Owner login</button></div>
    </footer>
  </main>;
}

function OwnerPanel({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<OwnerTab>('students');
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [studentForm, setStudentForm] = useState({ id: '', name: '', currentClass: 'Nursery 1' });
  const [teacherForm, setTeacherForm] = useState({ id: '', name: '' });
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [selectedStudent, setSelectedStudent] = useState<StudentResultDetails | null>(null);
  const [pdfPreview, setPdfPreview] = useState<{ title: string; filename: string; url: string } | null>(null);
  const [news, setNews] = useState<NewsPost[]>([]);
  const [newsForm, setNewsForm] = useState({ heading: '', body: '' });
  const [calendar, setCalendar] = useState<SchoolCalendar>({ vacation_date: '', results_release_date: '', resumption_date: '' });
  const [sitePages, setSitePages] = useState<SitePage[]>([]);
  const [sitePageKey, setSitePageKey] = useState<SchoolSitePage>('home');
  const [sitePageForm, setSitePageForm] = useState({ title: '', intro: '', body: '' });
  const [inquiries, setInquiries] = useState<SchoolInquiry[]>([]);
  const [academicSourceUrl, setAcademicSourceUrl] = useState('');
  const [gallery, setGallery] = useState<GalleryMedia[]>([]);
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [galleryCaption, setGalleryCaption] = useState('');
  const [galleryVideoCaption, setGalleryVideoCaption] = useState('');
  const [galleryVideoUrl, setGalleryVideoUrl] = useState('');
  const [editingPhoto, setEditingPhoto] = useState<string | null>(null);
  const [editingCaption, setEditingCaption] = useState('');
  const [savingGalleryItem, setSavingGalleryItem] = useState(false);
  const load = async () => {
    try {
      if (tab === 'students') setStudents((await api.students()).students);
      if (tab === 'teachers') setTeachers((await api.teachers()).teachers);
      if (tab === 'activity') setActivity((await api.activity()).activity);
      if (tab === 'news') setNews((await api.news()).news);
      if (tab === 'gallery') setGallery((await api.gallery()).gallery);
      if (tab === 'website') setSitePages((await api.sitePages()).pages);
      if (tab === 'inquiries') setInquiries((await api.inquiries()).inquiries);
      if (tab === 'data') setAcademicSourceUrl((await api.academicSource()).url ?? '');
      if (tab === 'calendar') {
        const savedCalendar = (await api.calendar()).calendar;
        setCalendar({
          vacation_date: savedCalendar.vacation_date?.slice(0, 10) ?? '',
          results_release_date: savedCalendar.results_release_date?.slice(0, 10) ?? '',
          resumption_date: savedCalendar.resumption_date?.slice(0, 10) ?? ''
        });
      }
    } catch (error) { setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to load data.' }); }
  };
  useEffect(() => { void load(); }, [tab]);
  useEffect(() => {
    const page = sitePages.find((item) => item.page_key === sitePageKey);
    if (page) setSitePageForm({ title: page.title, intro: page.intro, body: page.body });
  }, [sitePages, sitePageKey]);
  useEffect(() => {
    return () => {
      if (pdfPreview) URL.revokeObjectURL(pdfPreview.url);
    };
  }, [pdfPreview]);
  const saveStudent = async (e: React.FormEvent) => { e.preventDefault(); try { await api.addStudent(studentForm.id, studentForm.name, studentForm.currentClass); setStudentForm({ id: '', name: '', currentClass: 'Nursery 1' }); setNotice({ type: 'success', text: 'Student added to the whitelist.' }); load(); } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to save.' }); } };
  const saveTeacher = async (e: React.FormEvent) => { e.preventDefault(); try { await api.addTeacher(teacherForm.id, teacherForm.name); setTeacherForm({ id: '', name: '' }); setNotice({ type: 'success', text: 'Teacher added to the whitelist.' }); load(); } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to save.' }); } };
  const remove = async (kind: 'student' | 'teacher', id: string) => { if (!confirm('Mark this account inactive and remove its login?')) return; try { kind === 'student' ? await api.deleteStudent(id) : await api.deleteTeacher(id); load(); } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to delete.' }); } };
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.next !== passwordForm.confirm) { setNotice({ type: 'error', text: 'The new passwords do not match.' }); return; }
    try {
      const result = await api.changeOwnerPassword(passwordForm.current, passwordForm.next);
      setPasswordForm({ current: '', next: '', confirm: '' });
      setNotice({ type: 'success', text: result.message });
    } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to change password.' }); }
  };
  const previewExport = async (dataset: 'students' | 'teachers' | 'results' | 'activity' | 'backup') => {
    try {
      const blob = await api.ownerExport(dataset);
      const titles = {
        students: 'Student list',
        teachers: 'Teacher list',
        results: 'Student results',
        activity: 'Activity log',
        backup: 'School data backup'
      };
      setPdfPreview({
        title: titles[dataset],
        filename: dataset === 'backup' ? 'school-portal-backup.pdf' : `${dataset}.pdf`,
        url: URL.createObjectURL(blob)
      });
    } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to download the data.' }); }
  };
  const postNews = async (e: React.FormEvent) => { e.preventDefault(); try { const result = await api.addNews(newsForm.heading, newsForm.body); setNews([result.news, ...news]); setNewsForm({ heading: '', body: '' }); setNotice({ type: 'success', text: 'News posted and visible on the school home page.' }); } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to post news.' }); } };
  const removeNews = async (id: string) => { try { await api.deleteNews(id); setNews(news.filter((item) => item.id !== id)); } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to remove news.' }); } };
  const addGalleryMedia = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!galleryFile) { setNotice({ type: 'error', text: 'Choose a photo or video to upload.' }); return; }
    const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(galleryFile.type);
    const isVideo = ['video/mp4', 'video/webm'].includes(galleryFile.type);
    const maxBytes = isImage ? 1_000_000 : 8_000_000;
    if ((!isImage && !isVideo) || galleryFile.size > maxBytes) {
      setNotice({ type: 'error', text: 'Choose a JPEG, PNG, or WebP photo up to 1 MB, or an MP4/WebM video up to 8 MB.' });
      return;
    }
    setSavingGalleryItem(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Unable to read the selected media.'));
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read the selected media.'));
        reader.readAsDataURL(galleryFile);
      });
      const imageData = dataUrl.slice(dataUrl.indexOf(',') + 1);
      const result = await api.addGalleryMedia(galleryCaption, galleryFile.type, imageData);
      setGallery((previous) => [result.media, ...previous]);
      setGalleryCaption('');
      setGalleryFile(null);
      form.reset();
      setNotice({ type: 'success', text: `${isImage ? 'Photo' : 'Video'} added to the public gallery.` });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to add this media.' });
    } finally { setSavingGalleryItem(false); }
  };
  const addGalleryVideoLink = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setSavingGalleryItem(true);
    try {
      const result = await api.addGalleryVideoLink(galleryVideoCaption, galleryVideoUrl);
      setGallery((previous) => [result.media, ...previous]);
      setGalleryVideoCaption('');
      setGalleryVideoUrl('');
      form.reset();
      setNotice({ type: 'success', text: 'Video link added to the public gallery.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to add this video link.' });
    } finally { setSavingGalleryItem(false); }
  };
  const saveGalleryCaption = async (media: GalleryMedia) => {
    try {
      const result = await api.updateGalleryMedia(media.id, editingCaption);
      setGallery((previous) => previous.map((item) => item.id === media.id ? result.media : item));
      setEditingPhoto(null);
      setNotice({ type: 'success', text: 'Gallery caption updated.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to update the gallery caption.' });
    }
  };
  const removeGalleryPhoto = async (id: string) => {
    if (!confirm('Remove this item from the public gallery?')) return;
    try {
      await api.deleteGalleryMedia(id);
      setGallery((previous) => previous.filter((item) => item.id !== id));
      setNotice({ type: 'success', text: 'Gallery item removed.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to remove this gallery item.' });
    }
  };
  const saveCalendar = async (e: React.FormEvent) => { e.preventDefault(); try { const result = await api.saveCalendar(calendar); setCalendar(result.calendar); setNotice({ type: 'success', text: 'School dates saved and published on the home page.' }); } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to save school dates.' }); } };
  const saveSitePage = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const { page } = await api.saveSitePage(sitePageKey, sitePageForm);
      setSitePages((previous) => previous.map((item) => item.page_key === page.page_key ? page : item));
      setNotice({ type: 'success', text: `${page.title} has been published on the public website.` });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to save this school website page.' });
    }
  };
  const saveSourceUrl = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await api.saveAcademicSource(academicSourceUrl.trim() || null);
      setAcademicSourceUrl(result.url ?? '');
      setNotice({ type: 'success', text: result.url ? 'Academic source document link saved privately.' : 'Academic source document link removed.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to save the academic source link.' });
    }
  };
  const removeInquiry = async (id: string) => {
    try {
      await api.deleteInquiry(id);
      setInquiries((previous) => previous.filter((item) => item.id !== id));
      setNotice({ type: 'success', text: 'Contact message removed.' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to remove the contact message.' });
    }
  };
  if (selectedStudent) {
    return <PortalLayout title="Student record" onLogout={onLogout}>
      <button className="secondary back-button" onClick={() => setSelectedStudent(null)}>Back to students</button>
      <OwnerStudentResults details={selectedStudent} />
      {pdfPreview && <PdfPreview preview={pdfPreview} onClose={() => setPdfPreview(null)} />}
    </PortalLayout>;
  }
  return <PortalLayout title="Owner console" onLogout={onLogout}>
    <nav className="tabs">{ownerTabs.map((item) => <button className={tab === item.key ? 'active' : ''} onClick={() => setTab(item.key)} key={item.key}>{item.label}</button>)}</nav>
    {notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}
    {tab === 'students' && <><section className="panel"><h2>Add student to whitelist</h2><form className="student-add-form" onSubmit={saveStudent}><Field label="Admission number" value={studentForm.id} onChange={(v) => setStudentForm({ ...studentForm, id: v })} /><Field label="Full name" value={studentForm.name} onChange={(v) => setStudentForm({ ...studentForm, name: v })} /><label><span>Class</span><select value={studentForm.currentClass} onChange={(e) => setStudentForm({ ...studentForm, currentClass: e.target.value })}>{schoolClasses.map((item) => <option key={item}>{item}</option>)}</select></label><button className="primary">Add to whitelist</button></form></section><section className="panel class-register"><h2>Student whitelist and class register</h2><p className="muted">Select an admission number to open its score history, including inactive students.</p>{schoolClasses.map((className) => { const group = students.filter((student) => student.current_class === className); return group.length ? <div key={className}><h3>{className}</h3><table className="result-table"><thead><tr><th>Admission number</th><th>Student name</th><th>Login status</th><th>Action</th></tr></thead><tbody>{group.map((student) => <tr key={student.id}><td><button className="text-link" onClick={async () => { try { setSelectedStudent(await api.studentResults(student.id)); } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to load student results.' }); } }}>{student.admission_number}</button></td><td>{student.name}</td><td><span className={student.active ? 'status active-status' : 'status'}>{student.active ? 'Active' : 'Inactive'}</span></td><td>{student.active && <button className="danger" onClick={() => remove('student', student.id)}>Deactivate</button>}</td></tr>)}</tbody></table></div> : null; })}{students.length === 0 && <p className="muted">No students have been added yet.</p>}</section></>}
    {tab === 'teachers' && <section className="panel-grid"><div className="panel"><h2>Add teacher</h2><form onSubmit={saveTeacher}><Field label="Teacher ID" value={teacherForm.id} onChange={(v) => setTeacherForm({ ...teacherForm, id: v })} /><Field label="Full name" value={teacherForm.name} onChange={(v) => setTeacherForm({ ...teacherForm, name: v })} /><button className="primary">Add to whitelist</button></form></div><List title="Allowed teachers" empty="No teachers yet." rows={teachers.map((t) => ({ id: t.id, primary: t.teacher_id, secondary: t.name, active: t.active }))} onDelete={(id) => remove('teacher', id)} /></section>}
    {tab === 'activity' && <section className="panel"><h2>Recent sign-ins, results & gallery changes</h2><button className="secondary refresh" onClick={load}>Refresh</button>{activity.length === 0 ? <p className="muted">No activity recorded yet.</p> : <div className="activity-list">{activity.map((item) => <div className="activity" key={item.id}><span className={`event-dot ${item.event === 'login' ? 'login' : 'upload'}`} /><div><strong>{activityTitle(item.event)}</strong><p>{item.display_name ?? item.username ?? 'Deleted account'} · {item.role ?? 'unknown'}{item.event === 'result_uploaded' && ` · ${String(item.metadata.studentAdmissionNumber ?? '')} · ${String(item.metadata.className ?? '')} · ${String(item.metadata.term ?? '')}`}{item.event.startsWith('gallery_media_') && item.metadata.mediaType ? ` · ${String(item.metadata.mediaType)}` : ''}</p></div><time>{date(item.created_at)}</time></div>)}</div>}</section>}
    {tab === 'news' && <section className="panel-grid"><div className="panel"><h2>Post a school announcement</h2><p className="muted">New posts become visible on the public school home page immediately.</p><form onSubmit={postNews}><Field label="Heading" value={newsForm.heading} onChange={(v) => setNewsForm({ ...newsForm, heading: v })} /><label><span>Announcement</span><textarea required rows={8} maxLength={10000} value={newsForm.body} onChange={(e) => setNewsForm({ ...newsForm, body: e.target.value })} /></label><button className="primary">Post news</button></form></div><section className="panel"><h2>Published news</h2>{news.length ? news.map((item) => <article className="owner-news-item" key={item.id}><time>{date(item.created_at)}</time><h3>{item.heading}</h3><p>{item.body}</p><button className="danger" onClick={() => removeNews(item.id)}>Remove</button></article>) : <p className="muted">No news has been posted.</p>}</section></section>}
    {tab === 'calendar' && <section className="panel narrow"><h2>School calendar dates</h2><p className="muted">Set or update dates shown on the school home page. Dates are optional until confirmed.</p><form onSubmit={saveCalendar}><DateField label="Vacation begins" value={calendar.vacation_date ?? ''} onChange={(value) => setCalendar({ ...calendar, vacation_date: value || null })} /><DateField label="Results released" value={calendar.results_release_date ?? ''} onChange={(value) => setCalendar({ ...calendar, results_release_date: value || null })} /><DateField label="School resumes" value={calendar.resumption_date ?? ''} onChange={(value) => setCalendar({ ...calendar, resumption_date: value || null })} /><button className="primary">Save calendar</button></form><p className="muted">Class advancement runs automatically on the first portal request from September onward, once per year: Nursery 1–2, Primary 1–6, JSS 1–3, then SS 1–3. Graduated students keep their records.</p></section>}
    {tab === 'gallery' && <section className="panel-grid">
      <section className="panel">
        <h2>Add a photo or short video</h2>
        <p className="muted">Photos and videos appear on the public home page and Gallery. Upload only media the school has permission to publish.</p>
        <form onSubmit={addGalleryMedia}>
          <label><span>Photo or video caption</span><input required minLength={2} maxLength={120} value={galleryCaption} onChange={(event) => setGalleryCaption(event.target.value)} /></label>
          <label><span>Media file (JPEG, PNG, or WebP up to 1 MB; MP4 or WebM up to 8 MB)</span><input required type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={(event) => setGalleryFile(event.target.files?.[0] ?? null)} /></label>
          <button className="primary" disabled={savingGalleryItem}>{savingGalleryItem ? 'Uploading…' : 'Add media'}</button>
        </form>
        <h2>Add a hosted video</h2>
        <p className="muted">For longer videos, use a public YouTube or Vimeo link instead of uploading a large file.</p>
        <form onSubmit={addGalleryVideoLink}>
          <label><span>Video caption</span><input required minLength={2} maxLength={120} value={galleryVideoCaption} onChange={(event) => setGalleryVideoCaption(event.target.value)} /></label>
          <label><span>YouTube or Vimeo URL</span><input required type="url" maxLength={2048} placeholder="https://youtu.be/… or https://vimeo.com/…" value={galleryVideoUrl} onChange={(event) => setGalleryVideoUrl(event.target.value)} /></label>
          <button className="primary" disabled={savingGalleryItem}>{savingGalleryItem ? 'Adding…' : 'Add video link'}</button>
        </form>
      </section>
      <section className="panel">
        <h2>Edit gallery items</h2>
        {gallery.length ? <div className="owner-gallery-grid">{gallery.map((item) => <article className="owner-gallery-card" key={item.id}>
          <GalleryPreview item={item} owner />
          {editingPhoto === item.id ? <form onSubmit={(event) => { event.preventDefault(); void saveGalleryCaption(item); }}>
            <label><span>Caption</span><input required minLength={2} maxLength={120} value={editingCaption} onChange={(event) => setEditingCaption(event.target.value)} /></label>
            <div className="gallery-card-actions"><button className="secondary" type="submit">Save name</button><button className="secondary" type="button" onClick={() => setEditingPhoto(null)}>Cancel</button></div>
          </form> : <><strong>{item.caption}</strong><div className="gallery-card-actions"><button className="secondary" onClick={() => { setEditingPhoto(item.id); setEditingCaption(item.caption); }}>Edit caption</button><button className="danger" onClick={() => void removeGalleryPhoto(item.id)}>Remove</button></div></>}
        </article>)}</div> : <p className="muted">No photos or videos have been added to the gallery.</p>}
      </section>
    </section>}
    {tab === 'website' && <section className="panel website-editor">
      <h2>Edit public school website</h2>
      <p className="muted">Changes publish immediately to the selected public page. Only add school details that have been confirmed.</p>
      <label><span>Page to edit</span><select value={sitePageKey} onChange={(event) => setSitePageKey(event.target.value as SchoolSitePage)}>{editableWebsiteSections.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
      <form onSubmit={saveSitePage}>
        <Field label="Page title" value={sitePageForm.title} onChange={(value) => setSitePageForm({ ...sitePageForm, title: value })} />
        <label><span>Introduction</span><textarea required maxLength={500} rows={3} value={sitePageForm.intro} onChange={(event) => setSitePageForm({ ...sitePageForm, intro: event.target.value })} /></label>
        <label><span>Page content</span><textarea maxLength={12000} rows={12} value={sitePageForm.body} onChange={(event) => setSitePageForm({ ...sitePageForm, body: event.target.value })} placeholder="Separate paragraphs with a blank line." /></label>
        <button className="primary">Publish page</button>
      </form>
    </section>}
    {tab === 'inquiries' && <section className="panel">
      <h2>Contact inbox</h2>
      <button className="secondary refresh" onClick={() => void load()}>Refresh</button>
      {inquiries.length === 0 ? <p className="muted">No contact messages yet.</p> : <div className="inquiry-list">{inquiries.map((item) => <article className="inquiry-card" key={item.id}>
        <div className="inquiry-heading"><div><h3>{item.subject}</h3><p><strong>{item.name}</strong> · <a href={`mailto:${encodeURIComponent(item.email)}`}>{item.email}</a></p></div><time>{date(item.created_at)}</time></div>
        <p className="inquiry-message">{item.message}</p>
        <button className="danger" onClick={() => void removeInquiry(item.id)}>Delete message</button>
      </article>)}</div>}
    </section>}
    {tab === 'password' && <section className="panel narrow"><h2>Change owner password</h2><p className="muted">You will need your current password. Use at least 8 characters.</p><form onSubmit={changePassword}><Field label="Current password" type="password" value={passwordForm.current} onChange={(v) => setPasswordForm({ ...passwordForm, current: v })} /><Field label="New password" type="password" value={passwordForm.next} onChange={(v) => setPasswordForm({ ...passwordForm, next: v })} /><Field label="Confirm new password" type="password" value={passwordForm.confirm} onChange={(v) => setPasswordForm({ ...passwordForm, confirm: v })} /><button className="primary">Change password</button></form></section>}
    {tab === 'data' && <><section className="panel records-source">
      <h2>Academic source document</h2>
      <p className="muted">Student results remain stored in this portal's secure database. Save an optional HTTPS link to the school’s source or backup document for the owner’s reference; it is not shown publicly.</p>
      <form onSubmit={saveSourceUrl}>
        <label><span>Source document URL</span><input type="url" inputMode="url" placeholder="https://…" value={academicSourceUrl} onChange={(event) => setAcademicSourceUrl(event.target.value)} /></label>
        <div className="source-actions"><button className="primary">Save source link</button><button type="button" className="secondary" onClick={() => setAcademicSourceUrl('')}>Clear field</button>{academicSourceUrl && <a href={academicSourceUrl} target="_blank" rel="noreferrer">Open source document</a>}</div>
      </form>
    </section><section className="panel"><h2>School data exports & backups</h2><p className="muted">Preview and download student, teacher, result, and activity reports as PDFs, or a complete PDF data backup. Backups include school records, scores, news, calendar, and activity, but intentionally exclude passwords and login credentials. Store downloaded files securely.</p><div className="export-grid"><button className="secondary" onClick={() => void previewExport('students')}>View student list (PDF)</button><button className="secondary" onClick={() => void previewExport('teachers')}>View teacher list (PDF)</button><button className="secondary" onClick={() => void previewExport('results')}>View results (PDF)</button><button className="secondary" onClick={() => void previewExport('activity')}>View activity log (PDF)</button><button className="primary" onClick={() => void previewExport('backup')}>View data backup (PDF)</button></div></section></>}
    {pdfPreview && <PdfPreview preview={pdfPreview} onClose={() => setPdfPreview(null)} />}
  </PortalLayout>;
}

function PdfPreview({ preview, onClose }: { preview: { title: string; filename: string; url: string }; onClose: () => void }) {
  const download = () => {
    const link = document.createElement('a');
    link.href = preview.url;
    link.download = preview.filename;
    document.body.append(link);
    link.click();
    link.remove();
  };
  return <div className="pdf-preview-backdrop" role="presentation" onClick={onClose}>
    <section className="pdf-preview" role="dialog" aria-modal="true" aria-label={`${preview.title} PDF preview`} onClick={(event) => event.stopPropagation()}>
      <header><strong>{preview.title}</strong><div><button className="primary" onClick={download}>Download PDF</button><button className="secondary" onClick={onClose}>Close</button></div></header>
      <iframe title={`${preview.title} PDF`} src={preview.url} />
    </section>
  </div>;
}

function List({ title, empty, rows, onDelete, onPrimaryClick }: { title: string; empty: string; rows: { id: string; primary: string; secondary: string; active: boolean }[]; onDelete: (id: string) => void; onPrimaryClick?: (id: string) => void }) {
  return <div className="panel"><h2>{title}</h2>{rows.length === 0 ? <p className="muted">{empty}</p> : <div className="record-list">{rows.map((row) => <div className="record" key={row.id}><div>{onPrimaryClick ? <button className="text-link" onClick={() => onPrimaryClick(row.id)}>{row.primary}</button> : <strong>{row.primary}</strong>}<span>{row.secondary}</span></div><span className={row.active ? 'status active-status' : 'status'}>{row.active ? 'Active' : 'Inactive'}</span>{row.active && <button className="danger" onClick={() => onDelete(row.id)}>Delete</button>}</div>)}</div>}</div>;
}

function PrintableReportCard({ studentName, schoolId, term, results, summary }: { studentName: string; schoolId: string; term: string; results: Result[]; summary?: TermSummary }) {
  const classes = [...new Set(results.map((result) => result.class_name))].join(', ');
  const average = summary?.average ?? (results.length ? results.reduce((total, result) => total + Number(result.score), 0) / results.length : null);
  return <section className="printable-report">
    <div className="report-heading"><img src="/school-logo.jpg" alt="" /><div><p>D-PURPLE PEARLS HALL</p><h1>Term Report Card</h1></div></div>
    <div className="report-meta"><p><strong>Student:</strong> {studentName}</p><p><strong>School ID:</strong> {schoolId}</p><p><strong>Class:</strong> {classes || 'Not recorded'}</p><p><strong>Term:</strong> {term}</p><p><strong>Printed:</strong> {new Date().toLocaleDateString()}</p></div>
    <table className="result-table"><thead><tr><th>Subject</th><th>Score / 100</th><th>Letter grade</th></tr></thead><tbody>{results.map((result) => <tr key={result.id}><td>{result.subject}</td><td>{Number(result.score)}</td><td>{letterGrade(Number(result.score))}</td></tr>)}</tbody></table>
    <div className="report-summary"><p><strong>Term average:</strong> {average === null ? 'Not available' : `${Number(average).toFixed(2)} / 100`}</p><p><strong>Class rank:</strong> {summary ? `#${summary.rank} of ${summary.totalStudents} in ${summary.className}` : 'Not available'}</p></div>
    <p className="report-motto">Leading our young pearls to excellence.</p>
  </section>;
}

function OwnerStudentResults({ details }: { details: StudentResultDetails }) {
  const [term, setTerm] = useState(details.summaries[0]?.term ?? 'Term 1');
  const availableClasses = [...new Set(details.summaries.filter((item) => item.term === term).map((item) => item.className))];
  const [className, setClassName] = useState(availableClasses[0] ?? '');
  const summary = details.summaries.find((item) => item.term === term && item.className === className);
  const rankings = details.rankings.filter((item) => item.term === term && item.class_name === className);
  const results = details.results.filter((item) => item.term === term && item.class_name === className);
  return <section className="panel owner-results"><h2>{details.student.admission_number} · {details.student.name}</h2><p className="muted">Scores and class ranking for the selected term and class.</p><div className="filter-row"><label><span>View term</span><select value={term} onChange={(e) => { const nextTerm = e.target.value; setTerm(nextTerm); setClassName(details.summaries.find((item) => item.term === nextTerm)?.className ?? ''); }}><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label><label><span>View class</span><select value={className} onChange={(e) => setClassName(e.target.value)}>{availableClasses.map((item) => <option key={item}>{item}</option>)}</select></label></div>{summary && <div className="summary-grid"><div className="summary-card"><span>{summary.term} · {summary.className} average</span><strong>{Number(summary.average).toFixed(2)}<small>/100</small></strong><p>Ranked <b>#{summary.rank}</b> of {summary.totalStudents} students in {summary.className}</p></div></div>}{results.length > 0 && <><button type="button" className="secondary print-button" onClick={() => window.print()}>Print term report card</button><PrintableReportCard studentName={details.student.name} schoolId={details.student.admission_number} term={term} results={results} summary={summary} /></>}<h3>Student scores</h3>{results.length === 0 ? <p className="muted">No scores for this term and class.</p> : <div className="result-table-wrap"><table className="result-table"><thead><tr><th>Class</th><th>Subject</th><th>Score</th><th>Letter grade</th></tr></thead><tbody>{results.map((result) => <tr key={result.id}><td>{result.class_name}</td><td>{result.subject}</td><td>{Number(result.score)}</td><td>{letterGrade(Number(result.score))}</td></tr>)}</tbody></table></div>}<h3>{className} rankings for {term}</h3>{rankings.length === 0 ? <p className="muted">No rankings are available for this class and term.</p> : <div className="result-table-wrap"><table className="result-table"><thead><tr><th>Rank</th><th>Admission number</th><th>Student</th><th>Average / 100</th></tr></thead><tbody>{rankings.map((ranking) => <tr className={ranking.student_id === details.student.id ? 'highlight-row' : ''} key={`${ranking.term}-${ranking.class_name}-${ranking.student_id}`}><td>#{ranking.rank}</td><td>{ranking.admission_number}</td><td>{ranking.name}</td><td>{Number(ranking.average).toFixed(2)}</td></tr>)}</tbody></table></div>}</section>;
}

function TeacherPanel({ onLogout }: { onLogout: () => void }) {
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [className, setClassName] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [rows, setRows] = useState(() => Array.from({ length: 20 }, () => ({ subject: '', score: '' })));
  const [notice, setNotice] = useState<Notice>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const filled = rows.filter((row) => row.subject.trim() || row.score !== '');
    if (!filled.length) { setNotice({ type: 'error', text: 'Enter at least one subject and score.' }); return; }
    if (filled.some((row) => !row.subject.trim() || row.score === '' || Number(row.score) < 0 || Number(row.score) > 100)) {
      setNotice({ type: 'error', text: 'Each used row needs a subject and a score from 0 to 100.' }); return;
    }
    try {
      for (const row of filled) await api.uploadResult({ studentAdmissionNumber: admissionNumber, className, term, subject: row.subject, score: Number(row.score) });
      setNotice({ type: 'success', text: `${filled.length} result${filled.length === 1 ? '' : 's'} uploaded successfully.` });
      setRows(Array.from({ length: 20 }, () => ({ subject: '', score: '' })));
    } catch (e) { setNotice({ type: 'error', text: e instanceof Error ? e.message : 'Unable to upload results.' }); }
  };
  return <PortalLayout title="Teacher workspace" onLogout={onLogout}><section className="panel"><h2>Upload student results</h2><p className="muted">Only active whitelisted students can receive results.</p>{notice && <div className={`notice ${notice.type}`}>{notice.text}</div>}<form onSubmit={submit}><Field label="Student admission number" value={admissionNumber} onChange={setAdmissionNumber} /><label><span>Current class</span><select required value={className} onChange={(e) => setClassName(e.target.value)}><option value="" disabled>Select a class</option>{schoolClasses.filter((item) => item !== 'Graduated').map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label><span>School term</span><select value={term} onChange={(e) => setTerm(e.target.value)}><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label><div className="result-table-wrap"><table className="result-table"><thead><tr><th>Subject</th><th>Grade in number</th><th>Letter grade</th></tr></thead><tbody>{rows.map((row, index) => <tr key={index}><td><input aria-label={`Subject ${index + 1}`} value={row.subject} onChange={(e) => setRows(rows.map((item, i) => i === index ? { ...item, subject: e.target.value } : item))} /></td><td><input aria-label={`Score ${index + 1}`} type="number" min="0" max="100" value={row.score} onChange={(e) => setRows(rows.map((item, i) => i === index ? { ...item, score: e.target.value } : item))} /></td><td>{row.score === '' ? '-' : letterGrade(Number(row.score))}</td></tr>)}</tbody></table></div><button className="primary">Upload results</button></form></section></PortalLayout>;
}

function StudentPanel({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [results, setResults] = useState<Result[]>([]);
  const [summaries, setSummaries] = useState<TermSummary[]>([]);
  const [term, setTerm] = useState('all');
  const [className, setClassName] = useState('all');
  const [notice, setNotice] = useState<Notice>(null);
  useEffect(() => { api.myResults().then((response) => { setResults(response.results); setSummaries(response.summaries); }).catch((error) => setNotice({ type: 'error', text: error instanceof Error ? error.message : 'Unable to load results.' })); }, []);
  const filteredTermResults = term === 'all' ? results : results.filter((result) => result.term === term);
  const availableClasses = [...new Set(filteredTermResults.map((result) => result.class_name))];
  const visibleResults = filteredTermResults.filter((result) => className === 'all' || result.class_name === className);
  const visibleSummaries = summaries.filter((summary) =>
    (term === 'all' || summary.term === term) &&
    (className === 'all' || summary.className === className)
  );
  const visibleSummary = summaries.find((summary) => summary.term === term && summary.className === className);
  return <PortalLayout title="Student workspace" onLogout={onLogout}><section className="panel"><h2>Your term performance</h2>{notice && <div className="notice error">{notice.text}</div>}<div className="summary-grid">{visibleSummaries.map((summary) => <div className="summary-card" key={`${summary.term}-${summary.className}`}><span>{summary.term} · {summary.className}</span><strong>{Number(summary.average).toFixed(2)}<small>/100</small></strong><p>Ranked <b>#{summary.rank}</b> of {summary.totalStudents} students in {summary.className}</p></div>)}</div><div className="filter-row"><label><span>View term</span><select value={term} onChange={(e) => { setTerm(e.target.value); setClassName('all'); }}><option value="all">All terms</option><option>Term 1</option><option>Term 2</option><option>Term 3</option><option>Unassigned</option></select></label><label><span>View class</span><select value={className} onChange={(e) => setClassName(e.target.value)}><option value="all">All classes</option>{availableClasses.map((item) => <option key={item}>{item}</option>)}</select></label></div>{term !== 'all' && className !== 'all' && visibleResults.length > 0 && <><button type="button" className="secondary print-button" onClick={() => window.print()}>Print term report card</button><PrintableReportCard studentName={user.displayName} schoolId={user.email} term={term} results={visibleResults} summary={visibleSummary} /></>}{visibleResults.length === 0 ? <p className="muted">No results have been uploaded for this term and class.</p> : <div className="result-table-wrap"><table className="result-table"><thead><tr><th>Term</th><th>Class</th><th>Subject</th><th>Grade in number</th><th>Letter grade</th></tr></thead><tbody>{visibleResults.map((result) => <tr key={result.id}><td>{result.term}</td><td>{result.class_name}</td><td>{result.subject}</td><td>{Number(result.score)}</td><td>{letterGrade(Number(result.score))}</td></tr>)}</tbody></table></div>}</section></PortalLayout>;
}

function letterGrade(score: number) {
  if (score >= 75) return 'A1';
  if (score >= 70) return 'B2';
  if (score >= 65) return 'B3';
  if (score >= 60) return 'C4';
  if (score >= 55) return 'C5';
  if (score >= 50) return 'C6';
  if (score >= 45) return 'D7';
  if (score >= 40) return 'E8';
  return 'F9';
}

function PortalLayout({ title, onLogout, children }: { title: string; onLogout: () => void; children: React.ReactNode }) {
  return <div className="portal"><header><div><img className="small-brand" src="/school-logo.jpg" alt="D Purple Pearls Hall logo" /><strong>{title}</strong></div><div className="portal-actions"><InstallAppButton /><button className="secondary" onClick={onLogout}>Sign out</button></div></header><main className="content">{children}</main></div>;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [ownerMode, setOwnerMode] = useState(false);
  useEffect(() => {
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
        console.error('Unable to register the school portal service worker.', error);
      });
    }
  }, []);
  if (!user && !showLogin) return <NewsHome onLogin={(isOwner) => { setOwnerMode(isOwner); setShowLogin(true); }} />;
  if (!user) return <Login key={String(ownerMode)} initialOwnerMode={ownerMode} onBack={() => setShowLogin(false)} onLogin={(nextUser, token) => { localStorage.setItem('token', token); setUser(nextUser); }} />;
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  if (user.role === 'owner') return <OwnerPanel onLogout={logout} />;
  if (user.role === 'teacher') return <TeacherPanel onLogout={logout} />;
  return <StudentPanel user={user} onLogout={logout} />;
}
