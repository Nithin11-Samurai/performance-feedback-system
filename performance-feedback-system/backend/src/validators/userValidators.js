/**
 * express-validator chains for user/profile management routes.
 */
const { body, query, param } = require('express-validator');
const { ALL_ROLES } = require('../config/constants');

const listUsersValidator = [
  query('role').optional().isIn(ALL_ROLES).withMessage(`role must be one of: ${ALL_ROLES.join(', ')}`),
  query('department').optional().trim(),
  query('search').optional().trim(),
  query('limit').optional().isInt({ min: 1, max: 200 }).withMessage('limit must be between 1 and 200'),
  query('offset').optional().isInt({ min: 0 }).withMessage('offset must be a non-negative integer'),
];

const userIdParamValidator = [param('userId').isUUID().withMessage('userId must be a valid UUID')];

// Full profile update — fields here are only accepted from Admin/HR (enforced
// in the controller); a plain employee hitting this route can only ever
// change avatar_url, regardless of what they send (see userController.js).
const updateUserValidator = [
  ...userIdParamValidator,
  body('firstName').optional().trim().notEmpty().withMessage('firstName cannot be empty'),
  body('lastName').optional().trim().notEmpty().withMessage('lastName cannot be empty'),
  body('jobTitle').optional({ nullable: true }).trim(),
  body('department').optional({ nullable: true }).trim(),
  body('managerId').optional({ nullable: true }).isUUID().withMessage('managerId must be a valid UUID'),
  body('dateOfJoining').optional({ nullable: true }).isISO8601().withMessage('dateOfJoining must be a valid date'),
  body('role').optional().isIn(ALL_ROLES).withMessage(`role must be one of: ${ALL_ROLES.join(', ')}`),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
  body('avatarUrl').optional({ nullable: true }).isURL().withMessage('avatarUrl must be a valid URL'),
];

module.exports = { listUsersValidator, userIdParamValidator, updateUserValidator };
