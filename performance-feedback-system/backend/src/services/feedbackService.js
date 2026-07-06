/**
 * Feedback service.
 *
 * Submission rules:
 *   - Self:    an employee may only write a self-review about themself.
 *   - Manager: only the subject's DIRECT manager may write manager feedback.
 *   - Peer:    only someone explicitly assigned (peer_review_assignments)
 *              may write peer feedback for that subject in that cycle.
 * All three require the cycle to be 'active' — no submissions before it
 * opens or after it closes.
 *
 * Visibility rules (see listFeedbackForSubject):
 *   - Admin sees everything, full identities.
 *   - The subject sees their own self-review and manager feedback in full,
 *     but peer feedback with the reviewer's name masked (anonymous 360).
 *   - The subject's manager sees the self-review and peer feedback
 *     (anonymized) for their report, plus their own manager feedback.
 */
const feedbackModel = require('../models/feedbackModel');
const reviewCycleModel = require('../models/reviewCycleModel');
const userModel = require('../models/userModel');
const peerAssignmentModel = require('../models/peerAssignmentModel');
const notificationService = require('./notificationService');
const AppError = require('../utils/AppError');
const { FEEDBACK_TYPE, REVIEW_CYCLE_STATUS, ROLES } = require('../config/constants');

async function assertCycleActive(cycleId) {
  const cycle = await reviewCycleModel.findById(cycleId);
  if (!cycle) throw AppError.notFound('Review cycle not found');
  if (cycle.status !== REVIEW_CYCLE_STATUS.ACTIVE) {
    throw AppError.badRequest(`This review cycle is '${cycle.status}'. Feedback can only be submitted while it is active.`);
  }
  return cycle;
}

async function saveDraft({ cycleId, subjectId, reviewerId, type, rating, strengths, improvementAreas, comments }) {
  const result = await feedbackModel.upsertDraft({
    reviewCycleId: cycleId,
    subjectId,
    reviewerId,
    type,
    rating,
    strengths,
    improvementAreas,
    comments,
  });
  if (result === null) {
    throw AppError.badRequest('This feedback has already been submitted and can no longer be edited');
  }
  return result;
}

// --- Self review ---

async function submitSelfReview(employeeUser, cycleId, payload) {
  await assertCycleActive(cycleId);
  return saveDraft({
    cycleId,
    subjectId: employeeUser.id,
    reviewerId: employeeUser.id,
    type: FEEDBACK_TYPE.SELF,
    rating: null,
    strengths: payload.strengths,
    improvementAreas: payload.improvementAreas,
    comments: payload.comments,
  });
}

// --- Manager review ---

async function submitManagerReview(managerUser, cycleId, subjectId, payload) {
  await assertCycleActive(cycleId);

  const subject = await userModel.findById(subjectId);
  if (!subject) throw AppError.notFound('Employee not found');
  if (subject.manager_id !== managerUser.id) {
    throw AppError.forbidden('You can only submit manager feedback for your own direct reports');
  }

  const feedback = await saveDraft({
    cycleId,
    subjectId,
    reviewerId: managerUser.id,
    type: FEEDBACK_TYPE.MANAGER,
    rating: payload.rating,
    strengths: payload.strengths,
    improvementAreas: payload.improvementAreas,
    comments: payload.comments,
  });

  return feedback;
}

// --- Peer (360) review ---

async function submitPeerReview(reviewerUser, cycleId, subjectId, payload) {
  await assertCycleActive(cycleId);

  if (reviewerUser.id === subjectId) {
    throw AppError.badRequest('Use the self-review endpoint to review yourself');
  }

  const isAssigned = await peerAssignmentModel.exists(cycleId, subjectId, reviewerUser.id);
  if (!isAssigned) {
    throw AppError.forbidden('You have not been assigned to give peer feedback for this employee in this cycle');
  }

  return saveDraft({
    cycleId,
    subjectId,
    reviewerId: reviewerUser.id,
    type: FEEDBACK_TYPE.PEER,
    rating: payload.rating,
    strengths: payload.strengths,
    improvementAreas: payload.improvementAreas,
    comments: payload.comments,
  });
}

// --- Submit (lock) a draft ---

async function submitFeedback(requesterUser, feedbackId) {
  const feedback = await feedbackModel.findById(feedbackId);
  if (!feedback) throw AppError.notFound('Feedback not found');
  if (feedback.reviewer_id !== requesterUser.id && requesterUser.role !== ROLES.ADMIN) {
    throw AppError.forbidden('You can only submit your own feedback');
  }

  const submitted = await feedbackModel.markSubmitted(feedbackId);
  if (!submitted) {
    throw AppError.badRequest('This feedback has already been submitted');
  }

  // Notify the subject when manager feedback lands (self/peer feedback
  // notifications are omitted here to avoid over-notifying; HR can see
  // everything from the dashboard regardless).
  if (submitted.type === FEEDBACK_TYPE.MANAGER) {
    const subject = await userModel.findById(submitted.subject_id);
    if (subject) {
      notificationService
        .notifyUser({
          userId: subject.id,
          type: 'review_submitted',
          title: 'Your manager has submitted feedback',
          message: 'New manager feedback is available for you to review.',
          link: `/reviews/${submitted.review_cycle_id}`,
          email: subject.email,
          recipientName: subject.first_name,
        })
        .catch(() => {});
    }
  }

  return submitted;
}

// --- Visibility-aware retrieval ---

function anonymizePeerEntry(entry) {
  const { reviewer_id, reviewer_first_name, reviewer_last_name, ...rest } = entry;
  return { ...rest, reviewer_name: 'Anonymous peer' };
}

async function listFeedbackForSubject(requesterUser, subjectId, cycleId) {
  const subject = await userModel.findById(subjectId);
  if (!subject) throw AppError.notFound('Employee not found');

  const isAdmin = requesterUser.role === ROLES.ADMIN;
  const isSelf = requesterUser.id === subjectId;
  const isDirectManager = subject.manager_id === requesterUser.id;

  if (!isAdmin && !isSelf && !isDirectManager) {
    throw AppError.forbidden('You do not have permission to view this feedback');
  }

  const rows = await feedbackModel.listForSubjectInCycle(subjectId, cycleId);

  // Only ever show SUBMITTED feedback to non-admins — drafts are private
  // to the reviewer until they finalize.
  const visibleRows = isAdmin ? rows : rows.filter((r) => r.status === 'submitted' || r.reviewer_id === requesterUser.id);

  if (isAdmin) {
    return visibleRows.map((r) => ({ ...r, reviewer_name: `${r.reviewer_first_name} ${r.reviewer_last_name}` }));
  }

  return visibleRows.map((r) => {
    const withName = { ...r, reviewer_name: `${r.reviewer_first_name} ${r.reviewer_last_name}` };
    if (r.type === FEEDBACK_TYPE.PEER && r.reviewer_id !== requesterUser.id) {
      return anonymizePeerEntry(withName);
    }
    return withName;
  });
}

module.exports = {
  submitSelfReview,
  submitManagerReview,
  submitPeerReview,
  submitFeedback,
  listFeedbackForSubject,
};
