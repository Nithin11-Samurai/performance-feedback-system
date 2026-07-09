import { api } from './api';

// --- Review cycles ---
export async function listCycles(status) {
  const { data } = await api.get('/review-cycles', { params: status ? { status } : {} });
  return data.data.cycles;
}

export async function getCycle(cycleId) {
  const { data } = await api.get(`/review-cycles/${cycleId}`);
  return data.data.cycle;
}

export async function createCycle(payload) {
  const { data } = await api.post('/review-cycles', payload);
  return data.data.cycle;
}

export async function updateCycle(cycleId, payload) {
  const { data } = await api.patch(`/review-cycles/${cycleId}`, payload);
  return data.data.cycle;
}

export async function deleteCycle(cycleId) {
  await api.delete(`/review-cycles/${cycleId}`);
}

export async function assignPeerReviewer(cycleId, subjectId, reviewerId) {
  const { data } = await api.post(`/review-cycles/${cycleId}/peer-assignments`, { subjectId, reviewerId });
  return data.data.assignment;
}

export async function listAssignmentsForCycle(cycleId) {
  const { data } = await api.get(`/review-cycles/${cycleId}/peer-assignments`);
  return data.data.assignments;
}

export async function listMyAssignments(cycleId) {
  const { data } = await api.get(`/review-cycles/${cycleId}/my-assignments`);
  return data.data.assignments;
}

export async function removeAssignment(assignmentId) {
  await api.delete(`/review-cycles/peer-assignments/${assignmentId}`);
}

export async function getCompletionSummary(cycleId) {
  const { data } = await api.get(`/review-cycles/${cycleId}/completion-summary`);
  return data.data.summary;
}

// --- Feedback ---
export async function submitSelfReview(cycleId, payload) {
  const { data } = await api.post(`/feedback/self/${cycleId}`, payload);
  return data.data.feedback;
}

export async function submitManagerReview(cycleId, subjectId, payload) {
  const { data } = await api.post(`/feedback/manager/${cycleId}/${subjectId}`, payload);
  return data.data.feedback;
}

export async function submitPeerReview(cycleId, subjectId, payload) {
  const { data } = await api.post(`/feedback/peer/${cycleId}/${subjectId}`, payload);
  return data.data.feedback;
}

export async function lockFeedback(feedbackId) {
  const { data } = await api.patch(`/feedback/${feedbackId}/submit`);
  return data.data.feedback;
}

export async function listFeedbackForSubject(subjectId, cycleId) {
  const { data } = await api.get(`/feedback/subject/${subjectId}/${cycleId}`);
  return data.data.feedback;
}
