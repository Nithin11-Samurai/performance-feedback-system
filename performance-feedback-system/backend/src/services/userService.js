/**
 * User service.
 * Houses the "who can see/edit whom" logic so it isn't duplicated across
 * controllers. Three actor types matter throughout this app:
 *   - the user themself
 *   - their direct manager
 *   - Admin/HR (can see and manage everyone)
 */
const userModel = require('../models/userModel');
const AppError = require('../utils/AppError');
const auditLog = require('../utils/auditLog');
const { ROLES } = require('../config/constants');

/**
 * Can `requester` view `target`'s profile?
 * Rule: self, Admin/HR, or the target's direct manager.
 */
function canViewProfile(requester, target) {
  if (requester.id === target.id) return true;
  if (requester.role === ROLES.ADMIN) return true;
  if (target.manager_id && target.manager_id === requester.id) return true;
  return false;
}

async function getProfile(requesterUser, targetUserId) {
  const target = await userModel.findById(targetUserId);
  if (!target) {
    throw AppError.notFound('User not found');
  }
  if (!canViewProfile(requesterUser, target)) {
    throw AppError.forbidden('You do not have permission to view this profile');
  }
  return target;
}

async function listUsers(requesterUser, filters) {
  // Managers browsing the directory only ever see their own direct reports
  // (plus themselves), never the whole company. Admin/HR sees everyone.
  if (requesterUser.role === ROLES.MANAGER) {
    return userModel.getDirectReports(requesterUser.id);
  }
  if (requesterUser.role === ROLES.ADMIN) {
    return userModel.listAll(filters);
  }
  // Plain employees don't get a directory listing at all.
  throw AppError.forbidden('You do not have permission to list users');
}

async function getDirectReports(requesterUser, managerId) {
  // Admin can inspect any manager's reports; a manager can only see their own.
  if (requesterUser.role !== ROLES.ADMIN && requesterUser.id !== managerId) {
    throw AppError.forbidden('You can only view your own direct reports');
  }
  return userModel.getDirectReports(managerId);
}

/**
 * Update a user's profile.
 * - Admin/HR may update any allowed field on any user.
 * - A non-admin may only update their OWN avatar_url — every other field
 *   is silently ignored rather than erroring, so a self-service "update my
 *   photo" call doesn't need special-cased request bodies from the frontend.
 */
async function updateUser(requesterUser, targetUserId, updates) {
  const target = await userModel.findById(targetUserId);
  if (!target) {
    throw AppError.notFound('User not found');
  }

  const isSelf = requesterUser.id === targetUserId;
  const isAdmin = requesterUser.role === ROLES.ADMIN;

  if (!isSelf && !isAdmin) {
    throw AppError.forbidden('You do not have permission to update this profile');
  }

  let fieldsToApply = {};

  if (isAdmin) {
    if (updates.firstName !== undefined) fieldsToApply.first_name = updates.firstName;
    if (updates.lastName !== undefined) fieldsToApply.last_name = updates.lastName;
    if (updates.jobTitle !== undefined) fieldsToApply.job_title = updates.jobTitle;
    if (updates.department !== undefined) fieldsToApply.department = updates.department;
    if (updates.managerId !== undefined) {
      if (updates.managerId === targetUserId) {
        throw AppError.badRequest('A user cannot be their own manager');
      }
      fieldsToApply.manager_id = updates.managerId;
    }
    if (updates.dateOfJoining !== undefined) fieldsToApply.date_of_joining = updates.dateOfJoining;
    if (updates.role !== undefined) fieldsToApply.role = updates.role;
    if (updates.isActive !== undefined) fieldsToApply.is_active = updates.isActive;
    if (updates.avatarUrl !== undefined) fieldsToApply.avatar_url = updates.avatarUrl;
  } else {
    // Self-service: only the avatar can be changed without HR involvement.
    if (updates.avatarUrl !== undefined) fieldsToApply.avatar_url = updates.avatarUrl;
  }

  if (Object.keys(fieldsToApply).length === 0) {
    throw AppError.badRequest('No permitted fields provided to update');
  }

  const updated = await userModel.updateProfile(targetUserId, fieldsToApply);

  if (isAdmin && !isSelf) {
    await auditLog.record(requesterUser.id, 'UPDATE_USER_PROFILE', 'user', targetUserId, {
      changedFields: Object.keys(fieldsToApply),
    });
  }

  return updated;
}

async function setActiveStatus(requesterUser, targetUserId, isActive) {
  if (requesterUser.id === targetUserId) {
    throw AppError.badRequest('You cannot activate/deactivate your own account');
  }
  const target = await userModel.findById(targetUserId);
  if (!target) {
    throw AppError.notFound('User not found');
  }
  const updated = await userModel.updateProfile(targetUserId, { is_active: isActive });
  await auditLog.record(requesterUser.id, isActive ? 'REACTIVATE_USER' : 'DEACTIVATE_USER', 'user', targetUserId, {});
  return updated;
}

async function listDepartments() {
  const { query } = require('../config/db');
  const result = await query(
    `SELECT DISTINCT department FROM users WHERE department IS NOT NULL ORDER BY department`
  );
  return result.rows.map((r) => r.department);
}

module.exports = {
  canViewProfile,
  getProfile,
  listUsers,
  getDirectReports,
  updateUser,
  setActiveStatus,
  listDepartments,
};
