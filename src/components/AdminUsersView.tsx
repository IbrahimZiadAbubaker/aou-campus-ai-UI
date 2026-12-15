/**
 * AOU AI Campus Assistant — file purpose
 * Admin user directory: search/filter profiles, create Auth accounts,
 * change application roles and disable/enable accounts.
 */

import React, { useEffect, useState } from 'react';
import { Lang } from '../data/aouData';
import { AdminUser, createUserAccount, loadAdminUsers, updateAdminUser } from '../lib/portalData';
import { TopActions } from './TopActions';

interface AdminUsersViewProps {
  lang: Lang;
  isDark: boolean;
  onBackToOverview: () => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSignOut: () => void | Promise<void>;
  onOpenMobileMenu: () => void;
}

/**
 * Admin user directory and account controls.
 * Reads profiles through RPC; privileged writes are delegated to Edge Functions.
 */
export const AdminUsersView: React.FC<AdminUsersViewProps> = ({
  lang,
  isDark,
  onBackToOverview,
  onToggleTheme,
  onToggleLang,
  onSignOut,
  onOpenMobileMenu,
}) => {
  const isRtl = lang === 'ar';
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'staff' | 'admin'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'no_login'>('all');
  const [programFilter, setProgramFilter] = useState('all');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createTarget, setCreateTarget] = useState<AdminUser | null>(null);
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createConfirm, setCreateConfirm] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [roleDrafts, setRoleDrafts] = useState<Record<string, 'student' | 'staff' | 'admin'>>({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const roles =
      roleFilter === 'student'
        ? ['student']
        : roleFilter === 'staff'
        ? ['faculty', 'advisor', 'staff']
        : roleFilter === 'admin'
        ? ['admin']
        : null;

    loadAdminUsers(appliedSearch, roles, statusFilter)
      .then((rows) => {
        if (!cancelled) setUsers(rows);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load users.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appliedSearch, roleFilter, statusFilter, refreshKey]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(search.trim());
  };

  const visibleUsers =
    programFilter === 'all'
      ? users
      : users.filter((user) => user.programCode === programFilter);

  const openCreate = (user: AdminUser) => {
    setCreateTarget(user);
    setCreateEmail(user.email);
    setCreatePassword('');
    setCreateConfirm('');
    setCreateError(null);
    setNotice(null);
  };

  const closeCreate = () => {
    if (creating) return;
    setCreateTarget(null);
    setCreateError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTarget) return;

    if (createPassword.length < 8) {
      setCreateError(isRtl ? 'كلمة المرور يجب ألا تقل عن 8 أحرف.' : 'Password must be at least 8 characters.');
      return;
    }
    if (createPassword !== createConfirm) {
      setCreateError(isRtl ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      await createUserAccount(createTarget.profileId, createEmail.trim().toLowerCase(), createPassword);
      setCreateTarget(null);
      setNotice(
        isRtl
          ? `تم إنشاء حساب الدخول لـ ${createTarget.fullNameEn}.`
          : `Login account created for ${createTarget.fullNameEn}.`
      );
      setRefreshKey((key) => key + 1);
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Could not create the account.');
    } finally {
      setCreating(false);
    }
  };

  const normalizedRole = (user: AdminUser): 'student' | 'staff' | 'admin' =>
    user.roles.includes('admin')
      ? 'admin'
      : user.roles.some((role) => ['staff', 'faculty', 'advisor'].includes(role))
      ? 'staff'
      : 'student';

  // Role and account-status changes call the guarded admin-update-user Edge Function.
  const handleRoleChange = async (
    user: AdminUser,
    nextRole: 'student' | 'staff' | 'admin'
  ) => {
    const currentRole = normalizedRole(user);
    setRoleDrafts((prev) => ({ ...prev, [user.profileId]: nextRole }));
    if (nextRole === currentRole) return;

    if (
      !window.confirm(
        isRtl
          ? `تغيير دور ${user.fullNameEn} إلى ${nextRole}؟`
          : `Change ${user.fullNameEn}'s role to ${nextRole}?`
      )
    ) {
      setRoleDrafts((prev) => ({ ...prev, [user.profileId]: currentRole }));
      return;
    }

    setActionBusy(user.profileId);
    setActionError(null);
    try {
      await updateAdminUser(user.profileId, 'set_role', nextRole);
      setNotice(
        isRtl
          ? `تم تحديث دور ${user.fullNameEn}.`
          : `Role updated for ${user.fullNameEn}.`
      );
      setRefreshKey((key) => key + 1);
    } catch (err: unknown) {
      setRoleDrafts((prev) => ({ ...prev, [user.profileId]: currentRole }));
      setActionError(err instanceof Error ? err.message : 'Could not update the role.');
    } finally {
      setActionBusy(null);
    }
  };

  // Disable/enable is server-side: it updates Auth and profiles through the Edge Function.
  const handleToggleActive = async (user: AdminUser) => {
    const nextAction = user.isActive ? 'disable' : 'enable';
    if (
      !window.confirm(
        isRtl
          ? `${nextAction === 'disable' ? 'إيقاف' : 'تفعيل'} حساب ${user.fullNameEn}؟`
          : `${nextAction === 'disable' ? 'Disable' : 'Enable'} ${user.fullNameEn}'s account?`
      )
    ) {
      return;
    }

    setActionBusy(user.profileId);
    setActionError(null);
    try {
      await updateAdminUser(user.profileId, nextAction);
      setNotice(
        isRtl
          ? `تم ${nextAction === 'disable' ? 'إيقاف' : 'تفعيل'} ${user.fullNameEn}.`
          : `${nextAction === 'disable' ? 'Disabled' : 'Enabled'} ${user.fullNameEn}.`
      );
      setRefreshKey((key) => key + 1);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Could not update the account.');
    } finally {
      setActionBusy(null);
    }
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto bg-light-surface dark:bg-dark-surface corner-mint-tint">
      <header className="sticky top-0 z-20 w-full bg-light-surface dark:bg-dark-surface border-b border-light-outline dark:border-dark-outline">
        <div className="px-page-mobile md:px-gutter-xl h-14 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs min-w-0">
            <button
              type="button"
              onClick={onBackToOverview}
              aria-label={isRtl ? 'العودة إلى لوحة الإدارة' : 'Back to admin overview'}
              title={isRtl ? 'العودة إلى لوحة الإدارة' : 'Back to admin overview'}
              className="inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">
                {isRtl ? 'arrow_forward' : 'arrow_back'}
              </span>
            </button>
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={onOpenMobileMenu}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface dark:text-dark-on-surface flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {isRtl ? 'دليل المستخدمين' : 'User directory'}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <TopActions
              lang={lang}
              isDark={isDark}
              onToggleTheme={onToggleTheme}
              onToggleLang={onToggleLang}
              onSignOut={onSignOut}
            />
          </div>
        </div>
      </header>

      <main className="w-full max-w-[1120px] mx-auto px-page-mobile md:px-gutter-xl py-gutter-xl md:py-gutter-2xl flex flex-col gap-gutter-lg">
        <section className="flex flex-col gap-gutter-xs">
          <p className="font-label text-label-sm uppercase tracking-wider text-light-primary dark:text-dark-primary">
            {isRtl ? 'الإدارة' : 'Administration'}
          </p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            {isRtl ? 'المستخدمون' : 'Users'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-2xl">
            {isRtl
              ? 'إدارة حسابات الطلاب والموظفين: البحث، الدور، حالة الحساب وإنشاء حساب دخول.'
              : 'Manage student and staff accounts: search, role, account status and login creation.'}
          </p>
        </section>

        <form onSubmit={submitSearch} className="flex flex-col sm:flex-row gap-gutter-sm">
          <label className="flex-1">
            <span className="sr-only">{isRtl ? 'بحث' : 'Search'}</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? 'ابحث بالاسم أو البريد أو الرقم الجامعي' : 'Search by name, email, student or staff number'}
              className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary/20 dark:focus:ring-dark-primary/20 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="min-h-[44px] px-gutter-xl rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
          >
            {isRtl ? 'بحث' : 'Search'}
          </button>
        </form>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
              aria-label={isRtl ? 'تصفية حسب الدور' : 'Filter by role'}
              className="min-h-[40px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="all">{isRtl ? 'كل الأدوار' : 'All roles'}</option>
              <option value="student">{isRtl ? 'الطلاب' : 'Students'}</option>
              <option value="staff">{isRtl ? 'الموظفون' : 'Staff'}</option>
              <option value="admin">{isRtl ? 'المديرون' : 'Admins'}</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              aria-label={isRtl ? 'تصفية حسب الحالة' : 'Filter by status'}
              className="min-h-[40px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="all">{isRtl ? 'كل الحالات' : 'All statuses'}</option>
              <option value="active">{isRtl ? 'نشط' : 'Active'}</option>
              <option value="inactive">{isRtl ? 'موقوف' : 'Inactive'}</option>
              <option value="no_login">{isRtl ? 'بدون حساب دخول' : 'No login account'}</option>
            </select>
            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              aria-label={isRtl ? 'تصفية حسب البرنامج' : 'Filter by programme'}
              className="min-h-[40px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="all">{isRtl ? 'كل البرامج' : 'All programmes'}</option>
              <option value="BBA">BSc Business Administration</option>
              <option value="BIT">BSc Information Technology</option>
              <option value="BAEL">BA English Language</option>
              <option value="MSC">MSc Computing</option>
            </select>
            {(roleFilter !== 'all' || statusFilter !== 'all' || programFilter !== 'all' || appliedSearch) && (
              <button
                type="button"
                onClick={() => {
                  setRoleFilter('all');
                  setStatusFilter('all');
                  setProgramFilter('all');
                  setSearch('');
                  setAppliedSearch('');
                }}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                {isRtl ? 'مسح الفلاتر' : 'Clear filters'}
              </button>
            )}
          </div>
          <p className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
            {isRtl
              ? `${visibleUsers.length} مستخدم`
              : `${visibleUsers.length} users`}
          </p>
        </div>

        {error && (
          <p className="font-label text-label-sm text-error">
            {error}
          </p>
        )}

        {notice && (
          <p className="font-label text-label-sm text-light-accent dark:text-dark-accent" role="status">
            {notice}
          </p>
        )}

        {actionError && (
          <p className="font-label text-label-sm text-error" role="alert">
            {actionError}
          </p>
        )}

        {loading ? (
          <div className="p-gutter-xl text-center font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {isRtl ? 'جارٍ تحميل المستخدمين…' : 'Loading users…'}
          </div>
        ) : visibleUsers.length === 0 ? (
          <div className="p-gutter-xl text-center font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted border border-dashed border-light-outline dark:border-dark-outline rounded-lg">
            {isRtl ? 'لا يوجد مستخدمون مطابقون.' : 'No matching users.'}
          </div>
        ) : (
          <ul className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            {visibleUsers.map((user) => {
              const name = isRtl ? user.fullNameAr || user.fullNameEn : user.fullNameEn;
              const role = user.roles[0] ?? '—';
              const affiliation = user.programName || user.departmentName || '—';
              const identifier = user.studentNo || user.staffNo || '';
              const initials = name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0])
                .join('')
                .toUpperCase();
              const statusLabel = !user.authLinked
                ? isRtl ? 'بدون دخول' : 'No login'
                : user.isActive
                ? isRtl ? 'نشط' : 'Active'
                : isRtl ? 'موقوف' : 'Inactive';
              const statusClass = !user.authLinked
                ? 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-muted dark:text-dark-on-surface-muted'
                : user.isActive
                ? 'bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft'
                : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-muted dark:text-dark-on-surface-muted';
              return (
                <li
                  key={user.profileId}
                  className="bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
                >
                  <div className="flex items-start gap-gutter-md min-w-0">
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-accent-soft dark:bg-dark-accent-soft text-light-on-accent-soft dark:text-dark-on-accent-soft font-label text-label-lg flex-shrink-0">
                      {initials || '?'}
                    </span>
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface break-words">
                        {name}
                      </p>
                      <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted break-all">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-muted dark:text-dark-on-surface-muted font-label text-label-sm capitalize">
                      {role}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-label-sm ${statusClass}`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                        {isRtl ? 'البرنامج / القسم' : 'Programme / Department'}
                      </span>
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface break-words">
                        {affiliation}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-gutter-md">
                      <div className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {isRtl ? 'الرقم الجامعي' : 'Student / Staff ID'}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {identifier || '—'}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {isRtl ? 'آخر دخول' : 'Last login'}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {user.lastLoginAt
                            ? new Date(user.lastLoginAt).toLocaleDateString(isRtl ? 'ar-KW' : 'en-GB')
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!user.authLinked ? (
                    <button
                      type="button"
                      onClick={() => openCreate(user)}
                      className="mt-auto inline-flex items-center justify-center gap-gutter-sm min-h-[40px] px-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-90 transition-opacity"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
                      {isRtl ? 'إنشاء حساب دخول' : 'Create login'}
                    </button>
                  ) : (
                    <div className="mt-auto flex flex-col gap-gutter-sm border-t border-light-outline dark:border-dark-outline pt-gutter-md">
                      <div className="flex items-center gap-gutter-sm">
                        <label className="flex items-center gap-gutter-sm font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                          {isRtl ? 'الدور' : 'Role'}
                          <select
                            value={roleDrafts[user.profileId] ?? normalizedRole(user)}
                            disabled={actionBusy === user.profileId}
                            onChange={(e) =>
                              void handleRoleChange(
                                user,
                                e.target.value as 'student' | 'staff' | 'admin'
                              )
                            }
                            className="min-h-[36px] px-gutter-sm rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-label text-label-sm text-light-on-surface dark:text-dark-on-surface disabled:opacity-50"
                          >
                            <option value="student">{isRtl ? 'طالب' : 'Student'}</option>
                            <option value="staff">{isRtl ? 'موظف' : 'Staff'}</option>
                            <option value="admin">{isRtl ? 'مدير' : 'Admin'}</option>
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(user)}
                          disabled={actionBusy === user.profileId}
                          className={`ms-auto inline-flex items-center justify-center min-h-[36px] px-gutter-md rounded font-label text-label-sm border transition-colors disabled:opacity-50 ${
                            user.isActive
                              ? 'border-error/40 text-error hover:bg-error/10'
                              : 'border-light-accent dark:border-dark-accent text-light-accent dark:text-dark-accent hover:bg-light-accent-soft dark:hover:bg-dark-accent-soft'
                          }`}
                        >
                          {user.isActive
                            ? isRtl ? 'إيقاف الحساب' : 'Disable account'
                            : isRtl ? 'تفعيل الحساب' : 'Enable account'}
                        </button>
                      </div>
                      <span className="inline-flex items-center gap-gutter-sm font-label text-label-sm text-light-accent dark:text-dark-accent">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">verified_user</span>
                        {isRtl ? 'حساب دخول مرتبط' : 'Login account linked'}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {createTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-page-mobile bg-black/50">
          <form
            onSubmit={handleCreate}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-title"
            className="w-full max-w-[460px] bg-light-surface dark:bg-dark-surface-elevated border border-light-outline dark:border-dark-outline rounded-lg p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h2 id="create-user-title" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isRtl ? 'إنشاء حساب دخول' : 'Create login account'}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1">
                  {createTarget.fullNameEn}
                </p>
              </div>
              <button
                type="button"
                onClick={closeCreate}
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'البريد الإلكتروني' : 'Email'}
              </span>
              <input
                type="email"
                required
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
                className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/20"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'كلمة المرور' : 'Password'}
              </span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/20"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {isRtl ? 'تأكيد كلمة المرور' : 'Confirm password'}
              </span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={createConfirm}
                onChange={(e) => setCreateConfirm(e.target.value)}
                className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/20"
              />
            </label>

            {createError && <p className="font-label text-label-sm text-error">{createError}</p>}

            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={closeCreate}
                disabled={creating}
                className="min-h-[40px] px-gutter-lg rounded border border-light-outline dark:border-dark-outline font-label text-label-sm disabled:opacity-50"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={creating}
                className="min-h-[40px] px-gutter-lg rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm disabled:opacity-50"
              >
                {creating
                  ? isRtl ? 'جارٍ الإنشاء…' : 'Creating…'
                  : isRtl ? 'إنشاء الحساب' : 'Create account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};




