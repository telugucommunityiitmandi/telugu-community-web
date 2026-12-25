import type { AuditEntry, Complaint, Viewer } from '@/lib/types';
import { getDemoSnapshot } from '@/lib/demo/store';
import { can } from '@/lib/demo/permissions';

export function listComplaintsFor(viewer: Viewer): Complaint[] {
  if (viewer.role !== 'admin' && viewer.role !== 'advisor') return [];
  return getDemoSnapshot().complaints.filter((complaint) =>
    can(viewer, 'view_complaints', { route: complaint.route }),
  );
}

export function countUnreadComplaintsFor(viewer: Viewer): number {
  return listComplaintsFor(viewer).filter(
    (complaint) => complaint.status === 'new' && complaint.readAt === null,
  ).length;
}

export function listAuditFor(viewer: Viewer): AuditEntry[] {
  return can(viewer, 'view_audit') ? getDemoSnapshot().audit : [];
}
