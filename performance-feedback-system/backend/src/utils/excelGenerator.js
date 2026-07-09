/**
 * Excel report generator (ExcelJS).
 * One workbook, one sheet per data category, so HR can filter/sort in
 * Excel itself rather than reading a wall of text.
 */
const ExcelJS = require('exceljs');

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
const HEADER_FONT = { bold: true, color: { argb: 'FFFFFFFF' } };

function styleHeaderRow(row) {
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: 'middle' };
  });
}

function formatDate(d) {
  if (!d) return 'N/A';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

/**
 * @param {object} report - output of exportService.compileEmployeeReport
 * @returns {ExcelJS.Workbook}
 */
function buildEmployeeWorkbook(report) {
  const { employee, manager, skills, certifications, notes, feedback, includesNotes } = report;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Performance Feedback System';
  workbook.created = new Date();

  // --- Profile sheet ---
  const profileSheet = workbook.addWorksheet('Profile');
  profileSheet.columns = [
    { header: 'Field', key: 'field', width: 22 },
    { header: 'Value', key: 'value', width: 50 },
  ];
  styleHeaderRow(profileSheet.getRow(1));
  profileSheet.addRows([
    { field: 'Full Name', value: `${employee.first_name} ${employee.last_name}` },
    { field: 'Employee Code', value: employee.employee_code },
    { field: 'Email', value: employee.email },
    { field: 'Role', value: employee.role },
    { field: 'Job Title', value: employee.job_title || 'N/A' },
    { field: 'Department', value: employee.department || 'N/A' },
    { field: 'Date of Joining', value: formatDate(employee.date_of_joining) },
    { field: 'Manager', value: manager ? `${manager.first_name} ${manager.last_name}` : 'N/A' },
    { field: 'Status', value: employee.is_active ? 'Active' : 'Deactivated' },
  ]);

  // --- Skills sheet ---
  const skillsSheet = workbook.addWorksheet('Skills');
  skillsSheet.columns = [
    { header: 'Category', key: 'category', width: 15 },
    { header: 'Skill', key: 'skill', width: 30 },
    { header: 'Proficiency', key: 'proficiency', width: 15 },
    { header: 'Years Experience', key: 'years', width: 18 },
    { header: 'Notes', key: 'notes', width: 40 },
  ];
  styleHeaderRow(skillsSheet.getRow(1));
  skills.forEach((s) =>
    skillsSheet.addRow({
      category: s.category,
      skill: s.skill_name,
      proficiency: s.proficiency,
      years: s.years_experience,
      notes: s.notes || '',
    })
  );

  // --- Certifications sheet ---
  const certSheet = workbook.addWorksheet('Certifications');
  certSheet.columns = [
    { header: 'Name', key: 'name', width: 35 },
    { header: 'Issuing Organization', key: 'org', width: 25 },
    { header: 'Issue Date', key: 'issueDate', width: 18 },
    { header: 'Expiry Date', key: 'expiryDate', width: 18 },
    { header: 'Credential ID', key: 'credentialId', width: 20 },
  ];
  styleHeaderRow(certSheet.getRow(1));
  certifications.forEach((c) =>
    certSheet.addRow({
      name: c.name,
      org: c.issuing_organization || 'N/A',
      issueDate: formatDate(c.issue_date),
      expiryDate: c.expiry_date ? formatDate(c.expiry_date) : 'N/A',
      credentialId: c.credential_id || 'N/A',
    })
  );

  // --- Feedback sheet ---
  const feedbackSheet = workbook.addWorksheet('Feedback History');
  feedbackSheet.columns = [
    { header: 'Cycle', key: 'cycle', width: 20 },
    { header: 'Type', key: 'type', width: 12 },
    { header: 'Reviewer', key: 'reviewer', width: 22 },
    { header: 'Rating', key: 'rating', width: 10 },
    { header: 'Strengths', key: 'strengths', width: 35 },
    { header: 'Areas for Improvement', key: 'improvement', width: 35 },
    { header: 'Comments', key: 'comments', width: 35 },
  ];
  styleHeaderRow(feedbackSheet.getRow(1));
  feedback.forEach((f) =>
    feedbackSheet.addRow({
      cycle: f.cycle_name,
      type: f.type,
      reviewer: f.reviewer_name,
      rating: f.rating || 'N/A',
      strengths: f.strengths || '',
      improvement: f.improvement_areas || '',
      comments: f.comments || '',
    })
  );

  // --- 1:1 Notes sheet (Admin/HR export only) ---
  if (includesNotes) {
    const notesSheet = workbook.addWorksheet('1-on-1 Notes (Internal)');
    notesSheet.columns = [
      { header: 'Meeting Date', key: 'date', width: 18 },
      { header: 'Title', key: 'title', width: 25 },
      { header: 'Logged By', key: 'loggedBy', width: 22 },
      { header: 'Notes', key: 'notes', width: 50 },
      { header: 'Attachment', key: 'attachment', width: 25 },
    ];
    styleHeaderRow(notesSheet.getRow(1));
    notes.forEach((n) =>
      notesSheet.addRow({
        date: formatDate(n.meeting_date),
        title: n.title || '',
        loggedBy: `${n.uploaded_by_first_name || ''} ${n.uploaded_by_last_name || ''}`.trim(),
        notes: n.note_text || '',
        attachment: n.file_original_name || '',
      })
    );
  }

  return workbook;
}

module.exports = { buildEmployeeWorkbook };
