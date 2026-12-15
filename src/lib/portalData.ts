/**
 * AOU AI Campus Assistant — file purpose
 * Portal data access. Student/staff dashboards use one RPC call to reduce
 * round trips; admin user actions go through guarded Edge Functions.
 */

import { supabase } from './supabase';

export interface AdminUser {  profileId: string;
  fullNameEn: string;
  fullNameAr: string;
  email: string;
  roles: string[];
  isActive: boolean;
  authLinked: boolean;
  lastLoginAt: string | null;
  studentNo: string | null;
  programCode: string | null;
  programName: string | null;
  staffNo: string | null;
  staffType: string | null;
  departmentName: string | null;
}

export interface AdminDashboard {
  kpis: {
    openQuestions: number;
    newQuestions: number;
    inReview: number;
    publishedArticles: number;
    pendingEmbeddings: number;
    students: number;
    staff: number;
    documents: number;
    chunks: number;
    failedDocuments: number;
  };
  trend: Array<{ date: string; received: number; published: number }>;
  attention: { oldOpen: number; pendingEmbeddings: number; failedDocuments: number };
  policy: PublicPolicy;
  recentQuestions: Array<{
    id: string;
    question: string;
    portal: string;
    status: string;
    createdAt: string;
  }>;
  recentArticles: Array<{
    id: string;
    title: string;
    category: string;
    isPublished: boolean;
    createdAt: string;
  }>;
  recentAudit: Array<{
    action: string;
    createdAt: string;
    actor: string;
    target: string;
  }>;
}

export interface StudentDashboard {
  fullNameEn: string;
  fullNameAr: string;
  studentNo: string;
  programCode: string;
  programName: string;
  programNameAr: string;
  gpa: number;
  earnedCredits: number;
  totalCredits: number;
  balance: number;
  holdsCount: number;
  nextClass: string;
}

export interface StaffSection {
  id: string;
  courseCode: string;
  courseTitle: string;
  sectionNo: string;
  enrolledCount: number;
  capacity: number;
  roomCode: string | null;
}

export interface StaffScheduleRow {
  courseCode: string;
  courseTitle: string;
  sectionNo: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  roomCode: string | null;
  buildingName: string | null;
}

export interface StaffDashboard {
  sections: StaffSection[];
  studentCount: number;
  adviseeCount: number;
  facultyName: string;
  schedule: StaffScheduleRow[];
}

const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/**
 * Formats a Postgres time value as HH:MM for the dashboard.
 */
function clock(value: string | null | undefined) {
  return value ? value.slice(0, 5) : '';
}

// One RPC replaces separate profile, balance, programme, holds and next-class calls.
/**
 * Loads the student dashboard through one RPC.
 * Why: one round trip is faster and more reliable than separate profile,
 * balance, programme, holds and next-class requests.
 */
export async function loadStudentDashboard(lang: 'en' | 'ar'): Promise<StudentDashboard> {
  const { data, error } = await supabase.rpc('get_student_dashboard');

  if (error) throw new Error(error.message);
  if (!data) throw new Error('No student record is linked to this account.');

  const payload = data as {
    full_name_en?: string;
    full_name_ar?: string;
    student_no?: string;
    program_code?: string;
    program_name?: string;
    program_name_ar?: string;
    total_credits?: number;
    gpa?: number;
    earned_credits?: number;
    balance?: number;
    holds_count?: number;
    next_class?: Record<string, unknown> | null;
  };

  const nextClass = payload.next_class;
  const dayNames = lang === 'ar' ? DAYS_AR : DAYS_EN;
  const nextClassTitle =
    lang === 'ar'
      ? String(nextClass?.course_title_ar ?? nextClass?.course_title ?? '')
      : String(nextClass?.course_title ?? '');
  const nextClassLabel = nextClass
    ? `${String(nextClass.course_code ?? '')}${
        nextClassTitle ? ` · ${nextClassTitle}` : ''
      } · ${dayNames[Number(nextClass.day_of_week ?? 0)] ?? ''} ${clock(
        String(nextClass.start_time ?? '')
      )} · ${String(nextClass.room_code ?? '')}`
    : lang === 'ar'
    ? 'لا توجد محاضرة قادمة'
    : 'No upcoming class';

  return {
    fullNameEn: String(payload.full_name_en ?? ''),
    fullNameAr: String(payload.full_name_ar ?? ''),
    studentNo: String(payload.student_no ?? ''),
    programCode: String(payload.program_code ?? ''),
    programName: String(payload.program_name ?? ''),
    programNameAr: String(payload.program_name_ar ?? ''),
    gpa: Number(payload.gpa ?? 0),
    earnedCredits: Number(payload.earned_credits ?? 0),
    totalCredits: Number(payload.total_credits ?? 132),
    balance: Number(payload.balance ?? 0),
    holdsCount: Number(payload.holds_count ?? 0),
    nextClass: nextClassLabel,
  };
}

// Staff dashboard is also one RPC; the server filters to the current term.
/**
 * Loads the staff dashboard through one current-term RPC.
 */
export async function loadStaffDashboard(): Promise<StaffDashboard> {
  const { data, error } = await supabase.rpc('get_staff_dashboard');

  if (error) throw new Error(error.message);
  if (!data) throw new Error('No staff dashboard data is available.');

  const payload = data as {
    sections?: Array<Record<string, unknown>>;
    student_count?: number;
    advisee_count?: number;
    faculty_name?: string;
    schedule?: Array<Record<string, unknown>>;
  };

  const sections = (payload.sections ?? []).map((section) => ({
    id: String(section.id ?? ''),
    courseCode: String(section.course_code ?? ''),
    courseTitle: String(section.course_title_en ?? ''),
    sectionNo: String(section.section_no ?? ''),
    enrolledCount: Number(section.enrolled_count ?? 0),
    capacity: Number(section.capacity ?? 0),
    roomCode: section.room_code ? String(section.room_code) : null,
  }));

  const schedule = (payload.schedule ?? []).map((row) => ({
    courseCode: String(row.course_code ?? ''),
    courseTitle: String(row.course_title ?? ''),
    sectionNo: String(row.section_no ?? ''),
    dayOfWeek: Number(row.day_of_week ?? 0),
    startTime: String(row.start_time ?? ''),
    endTime: String(row.end_time ?? ''),
    roomCode: row.room_code ? String(row.room_code) : null,
    buildingName: row.building_name ? String(row.building_name) : null,
  }));

  return {
    sections,
    studentCount: Number(payload.student_count ?? 0),
    adviseeCount: Number(payload.advisee_count ?? 0),
    facultyName: String(payload.faculty_name ?? ''),
    schedule,
  };
}

// Admin directory is admin-only through the get_admin_users RPC and its permissions.
/**
 * Loads the admin user directory through the admin-only RPC.
 */
export async function loadAdminUsers(
  search = '',
  roles: string[] | null = null,
  status: 'all' | 'active' | 'inactive' | 'no_login' = 'all'
): Promise<AdminUser[]> {
  const { data, error } = await supabase.rpc('get_admin_users', {
    p_search: search.trim() || null,
    p_limit: 1000,
    p_roles: roles,
    p_status: status === 'all' ? null : status,
  });

  if (error) throw new Error(error.message);
  if (!Array.isArray(data)) return [];

  return data.map((row: Record<string, unknown>) => ({
    profileId: String(row.profile_id ?? ''),
    fullNameEn: String(row.full_name_en ?? ''),
    fullNameAr: String(row.full_name_ar ?? ''),
    email: String(row.email ?? ''),
    roles: Array.isArray(row.roles) ? row.roles.map(String) : [],
    isActive: Boolean(row.is_active),
    authLinked: Boolean(row.auth_linked),
    lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
    studentNo: row.student_no ? String(row.student_no) : null,
    programCode: row.program_code ? String(row.program_code) : null,
    programName: row.program_name ? String(row.program_name) : null,
    staffNo: row.staff_no ? String(row.staff_no) : null,
    staffType: row.staff_type ? String(row.staff_type) : null,
    departmentName: row.department_name ? String(row.department_name) : null,
  }));
}

/**
 * Creates an Auth account through the server-side Edge Function.
 * Why: the browser cannot safely call the Supabase Auth admin API.
 */
export async function createUserAccount(
  profileId: string,
  email: string,
  password: string
): Promise<void> {
  const { data, error } = await supabase.functions.invoke('admin-create-user', {
    body: { profile_id: profileId, email, password },
  });

  if (error) {
    const payload = data as { error?: string } | null;
    throw new Error(payload?.error || error.message || 'Could not create the user.');
  }

  const payload = data as { error?: string } | null;
  if (payload?.error) throw new Error(payload.error);
}

export type AdminUserAction = 'disable' | 'enable' | 'set_role';

// These actions invoke an Edge Function; the browser never holds the service-role key.
/**
 * Requests an admin role/status change through the guarded Edge Function.
 * Why: disabling or changing a role is a privileged operation with audit logging.
 */
export async function updateAdminUser(
  profileId: string,
  action: AdminUserAction,
  role?: 'student' | 'staff' | 'admin'
): Promise<void> {
  const { data, error } = await supabase.functions.invoke('admin-update-user', {
    body: { profile_id: profileId, action, ...(role ? { role } : {}) },
  });

  if (error) {
    const payload = data as { error?: string } | null;
    throw new Error(payload?.error || error.message || 'Could not update the user.');
  }

  const payload = data as { error?: string } | null;
  if (payload?.error) throw new Error(payload.error);
}

/** Loads the public-session limit in seconds; falls back to 3 minutes. */
export async function loadPublicSessionSeconds(): Promise<number> {
  const { data, error } = await supabase.rpc('get_public_session_seconds');
  if (error || data == null) return 180;
  const seconds = Number(data);
  return Number.isFinite(seconds) && seconds >= 30 ? seconds : 180;
}

/** Admin-only: saves the public-session limit in seconds and returns the stored value. */
export async function savePublicSessionSeconds(seconds: number): Promise<number> {
  const { data, error } = await supabase.rpc('set_public_session_seconds', {
    p_seconds: Math.round(seconds),
  });
  if (error) throw new Error(error.message);
  return Number(data ?? seconds);
}

export interface PublicPolicy {
  sessionSeconds: number;
  newSessionLimit: number;
  studentsEnabled: boolean;
  staffEnabled: boolean;
}

export const DEFAULT_PUBLIC_POLICY: PublicPolicy = {
  sessionSeconds: 180,
  newSessionLimit: 3,
  studentsEnabled: true,
  staffEnabled: true,
};

/** Loads the complete public chat policy; falls back to 3 minutes and 3 restarts. */
export async function loadPublicPolicy(): Promise<PublicPolicy> {
  const { data, error } = await supabase.rpc('get_public_policy');
  if (error || !data) return DEFAULT_PUBLIC_POLICY;
  const payload = data as Record<string, unknown>;
  const seconds = Number(payload.session_seconds ?? 180);
  const limit = Number(payload.new_session_limit ?? 3);
  return {
    sessionSeconds: Number.isFinite(seconds) && seconds >= 30 ? seconds : 180,
    newSessionLimit: Number.isFinite(limit) && limit >= 0 ? Math.min(20, limit) : 3,
    studentsEnabled: payload.students_enabled !== false,
    staffEnabled: payload.staff_enabled !== false,
  };
}

/** Admin-only: saves the full public chat policy and returns the stored values. */
export async function savePublicPolicy(policy: PublicPolicy): Promise<PublicPolicy> {
  const { data, error } = await supabase.rpc('set_public_policy', {
    p_session_seconds: Math.round(policy.sessionSeconds),
    p_new_session_limit: Math.round(policy.newSessionLimit),
    p_students_enabled: policy.studentsEnabled,
    p_staff_enabled: policy.staffEnabled,
  });
  if (error) throw new Error(error.message);
  const payload = (data ?? {}) as Record<string, unknown>;
  return {
    sessionSeconds: Number(payload.session_seconds ?? policy.sessionSeconds),
    newSessionLimit: Number(payload.new_session_limit ?? policy.newSessionLimit),
    studentsEnabled: payload.students_enabled !== false,
    staffEnabled: payload.staff_enabled !== false,
  };
}

/** Loads the admin-selected default theme; users without a saved preference use it. */
export async function loadDefaultTheme(): Promise<'light' | 'dark'> {
  const { data, error } = await supabase.rpc('get_default_theme');
  if (error) return 'dark';
  return String(data).toLowerCase() === 'light' ? 'light' : 'dark';
}

/** Admin-only: saves the default theme used by new sessions. */
export async function saveDefaultTheme(theme: 'light' | 'dark'): Promise<'light' | 'dark'> {
  const { data, error } = await supabase.rpc('set_default_theme', { p_theme: theme });
  if (error) throw new Error(error.message);
  return String(data).toLowerCase() === 'light' ? 'light' : 'dark';
}

/** Loads the single-call admin dashboard payload (counts, trend, attention, audit). */
export async function loadAdminDashboard(): Promise<AdminDashboard> {
  const { data, error } = await supabase.rpc('get_admin_dashboard');
  if (error) throw new Error(error.message);
  const p = (data ?? {}) as Record<string, any>;
  const k = (p.kpis ?? {}) as Record<string, unknown>;
  const a = (p.attention ?? {}) as Record<string, unknown>;
  const policyRaw = (p.policy ?? {}) as Record<string, unknown>;
  return {
    kpis: {
      openQuestions: Number(k.open_questions ?? 0),
      newQuestions: Number(k.new_questions ?? 0),
      inReview: Number(k.in_review ?? 0),
      publishedArticles: Number(k.published_articles ?? 0),
      pendingEmbeddings: Number(k.pending_embeddings ?? 0),
      students: Number(k.students ?? 0),
      staff: Number(k.staff ?? 0),
      documents: Number(k.documents ?? 0),
      chunks: Number(k.chunks ?? 0),
      failedDocuments: Number(k.failed_documents ?? 0),
    },
    trend: (Array.isArray(p.trend) ? p.trend : []).map((row: Record<string, unknown>) => ({
      date: String(row.date ?? ''),
      received: Number(row.received ?? 0),
      published: Number(row.published ?? 0),
    })),
    attention: {
      oldOpen: Number(a.old_open ?? 0),
      pendingEmbeddings: Number(a.pending_embeddings ?? 0),
      failedDocuments: Number(a.failed_documents ?? 0),
    },
    policy: {
      sessionSeconds: Number(policyRaw.session_seconds ?? 180),
      newSessionLimit: Number(policyRaw.new_session_limit ?? 3),
      studentsEnabled: policyRaw.students_enabled !== false,
      staffEnabled: policyRaw.staff_enabled !== false,
    },
    recentQuestions: (Array.isArray(p.recent_questions) ? p.recent_questions : []).map(
      (row: Record<string, unknown>) => ({
        id: String(row.id ?? ''),
        question: String(row.question ?? ''),
        portal: String(row.portal ?? ''),
        status: String(row.status ?? ''),
        createdAt: String(row.created_at ?? ''),
      })
    ),
    recentArticles: (Array.isArray(p.recent_articles) ? p.recent_articles : []).map(
      (row: Record<string, unknown>) => ({
        id: String(row.id ?? ''),
        title: String(row.title ?? ''),
        category: String(row.category ?? ''),
        isPublished: Boolean(row.is_published),
        createdAt: String(row.created_at ?? ''),
      })
    ),
    recentAudit: (Array.isArray(p.recent_audit) ? p.recent_audit : []).map(
      (row: Record<string, unknown>) => ({
        action: String(row.action ?? ''),
        createdAt: String(row.created_at ?? ''),
        actor: String(row.actor ?? 'System'),
        target: String(row.target ?? 'Unknown'),
      })
    ),
  };
}

export { DAYS_AR, DAYS_EN, clock };
