const { body, param } = require('express-validator');

const employeeIdParamValidator = [param('employeeId').isUUID().withMessage('employeeId must be a valid UUID')];

const noteIdParamValidator = [param('noteId').isUUID().withMessage('noteId must be a valid UUID')];

const createNoteValidator = [
  ...employeeIdParamValidator,
  body('meetingDate').isISO8601().withMessage('meetingDate is required and must be a valid date'),
  body('title').optional({ nullable: true }).trim().isLength({ max: 200 }),
  body('noteText').optional({ nullable: true }).trim().isLength({ max: 10000 }),
];

const updateNoteValidator = [
  ...noteIdParamValidator,
  body('meetingDate').optional().isISO8601().withMessage('meetingDate must be a valid date'),
  body('title').optional({ nullable: true }).trim().isLength({ max: 200 }),
  body('noteText').optional({ nullable: true }).trim().isLength({ max: 10000 }),
];

module.exports = { employeeIdParamValidator, noteIdParamValidator, createNoteValidator, updateNoteValidator };
