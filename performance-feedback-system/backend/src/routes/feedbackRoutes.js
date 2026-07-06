const express = require('express');
const router = express.Router();

const feedbackController = require('../controllers/feedbackController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  cycleIdParamValidator,
  subjectParamValidator,
  selfFeedbackValidator,
  ratedFeedbackValidator,
  feedbackIdParamValidator,
} = require('../validators/feedbackValidators');

router.use(authenticate);

router.post('/self/:cycleId', selfFeedbackValidator, validate, feedbackController.submitSelfReview);
router.post('/manager/:cycleId/:subjectId', ratedFeedbackValidator, validate, feedbackController.submitManagerReview);
router.post('/peer/:cycleId/:subjectId', ratedFeedbackValidator, validate, feedbackController.submitPeerReview);

router.patch('/:feedbackId/submit', feedbackIdParamValidator, validate, feedbackController.submitFeedback);

router.get(
  '/subject/:subjectId/:cycleId',
  [...subjectParamValidator],
  validate,
  feedbackController.listFeedbackForSubject
);

module.exports = router;
