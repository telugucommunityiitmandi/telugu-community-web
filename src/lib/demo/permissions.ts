import type { PermissionAction, PermissionResource, Viewer } from '@/lib/types';

const publicActions = new Set<PermissionAction>([
  'view_public',
  'view_events',
  'view_teams',
  'view_results',
  'view_alumni',
  'anonymous_complaint',
  'alumni_opt_in',
  'external_registration',
]);

const studentActions = new Set<PermissionAction>([
  'register',
  'withdraw_own',
  'volunteer',
  'join_community',
  'confidential_complaint',
]);

const adminActions = new Set<PermissionAction>([
  'manage_festivals',
  'manage_events',
  'manage_registration_windows',
  'manage_event_status',
  'view_registrations',
  'verify_payments',
  'door_checkin',
  'export_csv',
  'manage_teams',
  'draft_teams',
  'publish_teams',
  'manage_results',
  'view_volunteers',
  'manage_volunteers',
  'approve_alumni',
  'manage_complaints',
  'manage_committee',
]);

const advisorReadActions = new Set<PermissionAction>([
  'view_registrations',
  'view_complaints',
  'view_teams',
  'view_results',
  'view_volunteers',
  'view_alumni',
  'view_committee',
  'view_audit',
]);

export function can(
  viewer: Viewer,
  action: PermissionAction,
  resource?: PermissionResource,
): boolean {
  if (publicActions.has(action)) return true;
  if (action === 'view_complaints') {
    if (viewer.role === 'advisor') return true;
    return viewer.role === 'admin' && resource?.route === 'core_admins';
  }
  if (action === 'manage_complaints') {
    return viewer.role === 'admin' && resource?.route === 'core_admins';
  }
  if (action === 'view_committee' || action === 'view_audit') {
    return viewer.role === 'admin' || viewer.role === 'advisor';
  }
  if (viewer.role === 'advisor') return advisorReadActions.has(action);
  if (viewer.role === 'admin') {
    return studentActions.has(action) || adminActions.has(action);
  }
  return viewer.role === 'student' && studentActions.has(action);
}
