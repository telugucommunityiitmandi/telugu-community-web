import type { ActionContext, AuditEntryDraft, DemoState } from '@/lib/types';
import { updateDemoState } from '@/lib/demo/store';

function actorFor(ctx: ActionContext) {
  if (ctx.viewer.role === 'guest' || !ctx.viewer.id) {
    throw new Error('A signed-in admin or advisor is required to create audit entries.');
  }
  return { id: ctx.viewer.id, name: ctx.viewer.name, role: ctx.viewer.role };
}

export function commit(
  ctx: ActionContext,
  mutator: (state: DemoState) => DemoState,
  auditEntries: readonly AuditEntryDraft[],
): DemoState {
  const actor = auditEntries.length > 0 ? actorFor(ctx) : null;
  return updateDemoState((state) => {
    const updated = mutator(state);
    if (!actor) return updated;
    const entries = auditEntries.map((entry, index) => ({
      ...entry,
      id: `demo-audit-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
      at: ctx.now,
      actor,
      oldValue: entry.oldValue?.slice(0, 200) ?? null,
      newValue: entry.newValue?.slice(0, 200) ?? null,
    }));
    return { ...updated, audit: [...updated.audit, ...entries] };
  });
}
