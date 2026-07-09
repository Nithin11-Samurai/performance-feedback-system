/**
 * One-on-one notes model — "Internal Notes".
 * Every query here is reachable ONLY through Admin/HR-gated routes
 * (enforced in noteRoutes.js + noteService.js). There is no code path
 * anywhere in the app that lets an employee or manager query this table.
 */
const { query } = require('../config/db');

async function listByEmployee(employeeId) {
  const result = await query(
    `SELECT n.*, u.first_name AS uploaded_by_first_name, u.last_name AS uploaded_by_last_name
     FROM one_on_one_notes n
     LEFT JOIN users u ON u.id = n.uploaded_by
     WHERE n.employee_id = $1
     ORDER BY n.meeting_date DESC, n.created_at DESC`,
    [employeeId]
  );
  return result.rows;
}

async function findById(id) {
  const result = await query('SELECT * FROM one_on_one_notes WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function create({ employeeId, uploadedBy, meetingDate, title, noteText, filePath, fileOriginalName }) {
  const result = await query(
    `INSERT INTO one_on_one_notes
      (employee_id, uploaded_by, meeting_date, title, note_text, file_path, file_original_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [employeeId, uploadedBy, meetingDate, title || null, noteText || null, filePath || null, fileOriginalName || null]
  );
  return result.rows[0];
}

async function update(id, fields) {
  const allowed = ['meeting_date', 'title', 'note_text', 'file_path', 'file_original_name'];
  const setClauses = [];
  const values = [];
  let idx = 1;

  for (const [key, value] of Object.entries(fields)) {
    if (allowed.includes(key)) {
      setClauses.push(`${key} = $${idx}`);
      values.push(value);
      idx += 1;
    }
  }
  if (setClauses.length === 0) return findById(id);

  values.push(id);
  const result = await query(
    `UPDATE one_on_one_notes SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

async function remove(id) {
  const result = await query('DELETE FROM one_on_one_notes WHERE id = $1 RETURNING file_path', [id]);
  return result.rows[0] || null;
}

module.exports = { listByEmployee, findById, create, update, remove };
