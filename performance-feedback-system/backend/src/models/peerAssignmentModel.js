/**
 * Peer review assignment model — who has been nominated to give 360°
 * feedback on whom, for a given cycle. Created by Admin/HR.
 */
const { query } = require('../config/db');

async function create({ reviewCycleId, subjectId, reviewerId, assignedBy }) {
  const result = await query(
    `INSERT INTO peer_review_assignments (review_cycle_id, subject_id, reviewer_id, assigned_by)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [reviewCycleId, subjectId, reviewerId, assignedBy]
  );
  return result.rows[0];
}

async function listForCycle(reviewCycleId) {
  const result = await query(
    `SELECT a.*,
            s.first_name AS subject_first_name, s.last_name AS subject_last_name,
            r.first_name AS reviewer_first_name, r.last_name AS reviewer_last_name
     FROM peer_review_assignments a
     JOIN users s ON s.id = a.subject_id
     JOIN users r ON r.id = a.reviewer_id
     WHERE a.review_cycle_id = $1
     ORDER BY s.first_name, r.first_name`,
    [reviewCycleId]
  );
  return result.rows;
}

// Who has `reviewerId` been assigned to review, in this cycle?
async function listAssignmentsForReviewer(reviewCycleId, reviewerId) {
  const result = await query(
    `SELECT a.*, s.first_name AS subject_first_name, s.last_name AS subject_last_name, s.job_title AS subject_job_title
     FROM peer_review_assignments a
     JOIN users s ON s.id = a.subject_id
     WHERE a.review_cycle_id = $1 AND a.reviewer_id = $2
     ORDER BY s.first_name`,
    [reviewCycleId, reviewerId]
  );
  return result.rows;
}

async function exists(reviewCycleId, subjectId, reviewerId) {
  const result = await query(
    `SELECT id FROM peer_review_assignments WHERE review_cycle_id = $1 AND subject_id = $2 AND reviewer_id = $3`,
    [reviewCycleId, subjectId, reviewerId]
  );
  return result.rows.length > 0;
}

async function remove(id) {
  const result = await query('DELETE FROM peer_review_assignments WHERE id = $1 RETURNING id', [id]);
  return result.rows.length > 0;
}

module.exports = { create, listForCycle, listAssignmentsForReviewer, exists, remove };
