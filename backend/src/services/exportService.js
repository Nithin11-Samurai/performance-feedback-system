/**
 * Export service.
 * Compiles a single employee's full profile — role, DOJ, skills,
 * certifications, 1:1 notes, and feedback history — into one place for
 * PDF/Excel generation.
 *
 * Access: Admin/HR or the employee's direct manager only (per requirements).
 * The 1:1 notes section is INCLUDED only for Admin/HR — a manager's export
 * never contains notes, matching the same rule enforced everywhere else in
 * the app. Peer feedback reviewer identity is anonymized for managers,
 * same as the in-app feedback view.
 */
const userModel = require('../models/userModel');
const skillModel = require('../models/skillModel');
const certificationModel = require('../models/certificationModel');
const noteModel = require('../models/noteModel');
const feedbackModel = require('../models/feedbackModel');
const AppError = require('../utils/AppError');
const { ROLES, FEEDBACK_TYPE } = require('../config/constants');

function assertCanExport(requesterUser, targetUser) {
  const isAdmin = requesterUser.role === ROLES.ADMIN;
  const isDirectManager = targetUser.manager_id === requesterUser.id;
  if (!isAdmin && !isDirectManager) {
    throw AppError.forbidden('Only HR/Admin or this employee\'s direct manager can export their report');
  }
  return { isAdmin };
}

function anonymizeIfPeer(entry, isAdmin) {
  if (isAdmin || entry.type !== FEEDBACK_TYPE.PEER) {
    return { ...entry, reviewer_name: `${entry.reviewer_first_name} ${entry.reviewer_last_name}` };
  }
  return { ...entry, reviewer_name: 'Anonymous peer' };
}

async function compileEmployeeReport(requesterUser, targetUserId) {
  const target = await userModel.findById(targetUserId);
  if (!target) throw AppError.notFound('Employee not found');

  const { isAdmin } = assertCanExport(requesterUser, target);

  const manager = target.manager_id ? await userModel.findById(target.manager_id) : null;

  const [skills, certifications, feedbackHistory] = await Promise.all([
    skillModel.listByUser(targetUserId),
    certificationModel.listByUser(targetUserId),
    feedbackModel.listAllForSubject(targetUserId), // submitted-only, all cycles
  ]);

  // 1:1 notes are Admin/HR-only, full stop — never compiled for a manager's export.
  const notes = isAdmin ? await noteModel.listByEmployee(targetUserId) : [];

  const feedback = feedbackHistory.map((f) => anonymizeIfPeer(f, isAdmin));

  return {
    employee: target,
    manager,
    skills,
    certifications,
    notes,
    feedback,
    includesNotes: isAdmin,
    generatedAt: new Date(),
  };
}

module.exports = { compileEmployeeReport };
