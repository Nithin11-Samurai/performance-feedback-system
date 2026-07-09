const express = require('express');
const router = express.Router();

const reviewCycleController = require('../controllers/reviewCycleController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  cycleIdParamValidator,
  createCycleValidator,
  updateCycleValidator,
  listCyclesValidator,
  assignPeerValidator,
} = require('../validators/reviewCycleValidators');
const { ROLES } = require('../config/constants');

router.use(authenticate);

// Everyone can see the list/detail of cycles (they need to know what's
// active to submit feedback) — only Admin can create/modify/delete.
router.get('/', listCyclesValidator, validate, reviewCycleController.listCycles);
router.get('/:cycleId', cycleIdParamValidator, validate, reviewCycleController.getCycle);

router.post('/', authorize(ROLES.ADMIN), createCycleValidator, validate, reviewCycleController.createCycle);
router.patch('/:cycleId', authorize(ROLES.ADMIN), updateCycleValidator, validate, reviewCycleController.updateCycle);
router.delete('/:cycleId', authorize(ROLES.ADMIN), cycleIdParamValidator, validate, reviewCycleController.deleteCycle);

// Peer assignments (admin-managed)
router.post(
  '/:cycleId/peer-assignments',
  authorize(ROLES.ADMIN),
  assignPeerValidator,
  validate,
  reviewCycleController.assignPeerReviewer
);
router.get(
  '/:cycleId/peer-assignments',
  authorize(ROLES.ADMIN),
  cycleIdParamValidator,
  validate,
  reviewCycleController.listAssignmentsForCycle
);
router.delete(
  '/peer-assignments/:assignmentId',
  authorize(ROLES.ADMIN),
  reviewCycleController.removeAssignment
);

// Any authenticated user can see who THEY have been assigned to review.
router.get('/:cycleId/my-assignments', cycleIdParamValidator, validate, reviewCycleController.listMyAssignments);

// Admin dashboard: completion tracking for a cycle.
router.get(
  '/:cycleId/completion-summary',
  authorize(ROLES.ADMIN),
  cycleIdParamValidator,
  validate,
  reviewCycleController.getCompletionSummary
);

module.exports = router;
