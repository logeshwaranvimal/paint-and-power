import { AuditLog } from '../models/index.js';

export async function logAudit({ req, actor, action, entityType, entityId = '', details = {} }) {
  try {
    const user = actor || req?.user;
    if (!user) return;
    await AuditLog.create({
      actorId: user._id,
      actorEmail: user.email,
      action,
      entityType,
      entityId: String(entityId || ''),
      details,
      ipAddress: req?.ip || '',
    });
  } catch (err) {
    console.warn('Audit log write failed:', err.message);
  }
}
