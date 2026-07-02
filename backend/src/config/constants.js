/**
 * Application-wide constants.
 * Keeping these in one file avoids "magic string" typos scattered across
 * controllers/validators (e.g. 'admin' vs 'Admin').
 */

const ROLES = Object.freeze({
  EMPLOYEE: 'employee',
  MANAGER: 'manager',
  ADMIN: 'admin', // Admin === HR in this system; see README for rationale
});

const ALL_ROLES = Object.values(ROLES);

// Roles permitted to view internal 1:1 notes and trigger full employee exports.
const HR_LIKE_ROLES = [ROLES.ADMIN];

const REVIEW_CYCLE_STATUS = Object.freeze({
  DRAFT: 'draft',
  ACTIVE: 'active',
  CLOSED: 'closed',
});

const FEEDBACK_TYPE = Object.freeze({
  SELF: 'self',
  MANAGER: 'manager',
  PEER: 'peer',
});

const FEEDBACK_STATUS = Object.freeze({
  PENDING: 'pending',
  SUBMITTED: 'submitted',
});

const NOTIFICATION_TYPE = Object.freeze({
  REVIEW_ASSIGNED: 'review_assigned',
  REVIEW_SUBMITTED: 'review_submitted',
  CERTIFICATION_UPLOADED: 'certification_uploaded',
  SKILL_UPDATED: 'skill_updated',
  NOTE_UPLOADED: 'note_uploaded',
  CYCLE_CLOSING_SOON: 'cycle_closing_soon',
});

const SKILL_CATEGORIES = Object.freeze({
  SALESFORCE: 'salesforce',
  CONGA: 'conga',
});

const PROFICIENCY_LEVELS = Object.freeze({
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
  EXPERT: 'expert',
});

module.exports = {
  ROLES,
  ALL_ROLES,
  HR_LIKE_ROLES,
  REVIEW_CYCLE_STATUS,
  FEEDBACK_TYPE,
  FEEDBACK_STATUS,
  NOTIFICATION_TYPE,
  SKILL_CATEGORIES,
  PROFICIENCY_LEVELS,
};
