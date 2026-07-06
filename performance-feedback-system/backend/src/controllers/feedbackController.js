const asyncHandler = require('../utils/asyncHandler');
const feedbackService = require('../services/feedbackService');

// POST /api/feedback/self/:cycleId
const submitSelfReview = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.submitSelfReview(req.user, req.params.cycleId, req.body);
  res.json({ success: true, message: 'Self-review draft saved', data: { feedback } });
});

// POST /api/feedback/manager/:cycleId/:subjectId
const submitManagerReview = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.submitManagerReview(req.user, req.params.cycleId, req.params.subjectId, req.body);
  res.json({ success: true, message: 'Manager feedback draft saved', data: { feedback } });
});

// POST /api/feedback/peer/:cycleId/:subjectId
const submitPeerReview = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.submitPeerReview(req.user, req.params.cycleId, req.params.subjectId, req.body);
  res.json({ success: true, message: 'Peer feedback draft saved', data: { feedback } });
});

// PATCH /api/feedback/:feedbackId/submit  (locks the draft)
const submitFeedback = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.submitFeedback(req.user, req.params.feedbackId);
  res.json({ success: true, message: 'Feedback submitted successfully', data: { feedback } });
});

// GET /api/feedback/subject/:subjectId/:cycleId
const listFeedbackForSubject = asyncHandler(async (req, res) => {
  const feedback = await feedbackService.listFeedbackForSubject(req.user, req.params.subjectId, req.params.cycleId);
  res.json({ success: true, data: { feedback } });
});

module.exports = {
  submitSelfReview,
  submitManagerReview,
  submitPeerReview,
  submitFeedback,
  listFeedbackForSubject,
};
