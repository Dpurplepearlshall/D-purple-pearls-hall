const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

export type User = { id: string; email: string; role: 'owner' | 'student' | 'teacher'; displayName: string };

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...options.headers }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? 'Request failed.');
  return body as T;
}

export const api = {
  login: (identifier: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }),
  resetOwnPassword: (role: 'student' | 'teacher', schoolId: string, email: string, newPassword: string) =>
    request<{ message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ role, schoolId, email, newPassword }) }),
  changeOwnerPassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/owner/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
  ownerExport: async (dataset: 'students' | 'teachers' | 'results' | 'activity' | 'backup') => {
    const token = localStorage.getItem('token');
    const endpoint = dataset === 'backup' ? '/owner/backup' : `/owner/exports/${dataset}`;
    const response = await fetch(`${API_URL}${endpoint}`, {
      headers: token ? { Authorization: 'Bearer ' + token } : {}
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error ?? 'Unable to download the export.');
    }
    return response.blob();
  },
  registerStudent: (admissionNumber: string, email: string, password: string) =>
    request<{ message: string }>('/auth/register/student', { method: 'POST', body: JSON.stringify({ admissionNumber, email, password }) }),
  registerTeacher: (teacherId: string, email: string, password: string) =>
    request<{ message: string }>('/auth/register/teacher', { method: 'POST', body: JSON.stringify({ teacherId, email, password }) }),
  students: () => request<{ students: Student[] }>('/owner/students'),
  addStudent: (admissionNumber: string, name: string, currentClass: string) =>
    request<{ student: Student }>('/owner/students', { method: 'POST', body: JSON.stringify({ admissionNumber, name, currentClass }) }),
  deleteStudent: (id: string) => request<{ message: string }>(`/owner/students/${id}`, { method: 'DELETE' }),
  teachers: () => request<{ teachers: Teacher[] }>('/owner/teachers'),
  addTeacher: (teacherId: string, name: string) =>
    request<{ teacher: Teacher }>('/owner/teachers', { method: 'POST', body: JSON.stringify({ teacherId, name }) }),
  deleteTeacher: (id: string) => request<{ message: string }>(`/owner/teachers/${id}`, { method: 'DELETE' }),
  activity: () => request<{ activity: Activity[] }>('/owner/activity'),
  publicHome: () => request<PublicHome>('/public/home'),
  gallery: () => request<{ gallery: GalleryMedia[] }>('/owner/gallery'),
  addGalleryMedia: (caption: string, mimeType: string, imageData: string) =>
    request<{ media: GalleryMedia }>('/owner/gallery', { method: 'POST', body: JSON.stringify({ caption, mimeType, imageData }) }),
  addGalleryVideoLink: (caption: string, videoUrl: string) =>
    request<{ media: GalleryMedia }>('/owner/gallery/video', { method: 'POST', body: JSON.stringify({ caption, videoUrl }) }),
  updateGalleryMedia: (id: string, caption: string) =>
    request<{ media: GalleryMedia }>(`/owner/gallery/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ caption }) }),
  deleteGalleryMedia: (id: string) =>
    request<{ message: string }>(`/owner/gallery/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  galleryMediaUrl: (id: string) => `${API_URL}/public/gallery/${encodeURIComponent(id)}/media`,
  sendInquiry: (data: { name: string; email: string; subject: string; message: string }) =>
    request<{ message: string }>('/public/inquiries', { method: 'POST', body: JSON.stringify(data) }),
  sitePages: () => request<{ pages: SitePage[] }>('/owner/site-pages'),
  saveSitePage: (key: string, page: Pick<SitePage, 'title' | 'intro' | 'body'>) =>
    request<{ page: SitePage }>(`/owner/site-pages/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify(page) }),
  academicSource: () => request<{ url: string | null }>('/owner/academic-source'),
  saveAcademicSource: (url: string | null) =>
    request<{ url: string | null }>('/owner/academic-source', { method: 'PUT', body: JSON.stringify({ url }) }),
  inquiries: () => request<{ inquiries: SchoolInquiry[] }>('/owner/inquiries'),
  deleteInquiry: (id: string) => request<{ message: string }>(`/owner/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  news: () => request<{ news: NewsPost[] }>('/owner/news'),
  addNews: (heading: string, body: string) =>
    request<{ news: NewsPost }>('/owner/news', { method: 'POST', body: JSON.stringify({ heading, body }) }),
  deleteNews: (id: string) => request<{ message: string }>(`/owner/news/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  calendar: () => request<{ calendar: SchoolCalendar }>('/owner/calendar'),
  saveCalendar: (calendar: SchoolCalendar) =>
    request<{ calendar: SchoolCalendar }>('/owner/calendar', { method: 'PUT', body: JSON.stringify(calendar) }),
  uploadResult: (data: { studentAdmissionNumber: string; className: string; term: string; subject: string; score: number }) =>
    request<{ result: { id: string; created_at: string } }>('/results', { method: 'POST', body: JSON.stringify(data) }),
  myResults: () => request<{ results: Result[]; summaries: TermSummary[] }>('/results/me'),
  studentResults: (id: string) => request<StudentResultDetails>(`/owner/students/${encodeURIComponent(id)}/results`)
};

export type Student = { id: string; admission_number: string; name: string; active: boolean; current_class: string; created_at: string };
export type Teacher = { id: string; teacher_id: string; name: string; active: boolean; created_at: string };
export type Activity = { id: number; event: string; metadata: Record<string, unknown>; created_at: string; username?: string; display_name?: string; role?: string };
export type Result = { id: string; term: string; class_name: string; subject: string; score: number; created_at: string };
export type TermSummary = { term: string; className: string; average: number; rank: number; totalStudents: number };
export type Ranking = { term: string; class_name: string; student_id: string; admission_number: string; name: string; average: number; rank: number };
export type StudentResultDetails = {
  student: Student;
  results: Result[];
  summaries: TermSummary[];
  rankings: Ranking[];
};
export type NewsPost = { id: string; heading: string; body: string; created_at: string };
export type SchoolCalendar = { vacation_date: string | null; results_release_date: string | null; resumption_date: string | null };
export type SchoolSitePage = 'home' | 'about' | 'academics' | 'islamic-education' | 'admissions' | 'calendar' | 'fees' | 'school-life' | 'contact' | 'gallery';
export type SitePage = { page_key: SchoolSitePage; title: string; intro: string; body: string; updated_at?: string };
export type SchoolInquiry = { id: string; name: string; email: string; subject: string; message: string; created_at: string };
export type GalleryMedia = { id: string; caption: string; mime_type: string | null; media_type: 'image' | 'video'; source_url: string | null; created_at: string };
export type PublicHome = { pages: SitePage[]; news: NewsPost[]; calendar: SchoolCalendar; gallery: GalleryMedia[] };
