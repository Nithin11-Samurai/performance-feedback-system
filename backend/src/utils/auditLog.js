/**
 * Audit log helper.
 * HR systems typically need a trail of who changed what (role changes,
 * deactivations, manager reassignments, etc). Callers should fire-and-forget
 * this — a logging failure should never block the actual operation, so
 * errors are swallowed here and just logged.
 */
const { query } = require('../config/db');
const logger = require('./logger');

/**
 * @param {string} actorId - id of the user performing the action
 * @param {string} action - short action code, e.g. 'DEACTIVATE_USER', 'CHANGE_ROLE'
 * @param {string} entityType - e.g. 'user', 'certification'
 * @param {string} entityId - id of the affected record
 * @param {object} metadata - any extra context (old/new values, etc)
 */
async function record(actorId, action, entityType, entityId, metadata = {}) {
  try {
    await query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [actorId, action, entityType, entityId, JSON.stringify(metadata)]
    );
  } catch (err) {
    logger.error('Failed to write audit log', { action, entityType, entityId, error: err.message });
  }
}

module.exports = { record };
