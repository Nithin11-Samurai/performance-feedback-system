const asyncHandler = require('../utils/asyncHandler');
const exportService = require('../services/exportService');
const { generateEmployeePdf } = require('../utils/pdfGenerator');
const { buildEmployeeWorkbook } = require('../utils/excelGenerator');

function safeFilenamePart(employee) {
  return `${employee.first_name}_${employee.last_name}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// GET /api/exports/employee/:userId/pdf
const exportEmployeePdf = asyncHandler(async (req, res) => {
  const report = await exportService.compileEmployeeReport(req.user, req.params.userId);

  const filename = `${safeFilenamePart(report.employee)}_Performance_Report.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  generateEmployeePdf(res, report);
});

// GET /api/exports/employee/:userId/excel
const exportEmployeeExcel = asyncHandler(async (req, res) => {
  const report = await exportService.compileEmployeeReport(req.user, req.params.userId);
  const workbook = buildEmployeeWorkbook(report);

  const filename = `${safeFilenamePart(report.employee)}_Performance_Report.xlsx`;
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  await workbook.xlsx.write(res);
  res.end();
});

module.exports = { exportEmployeePdf, exportEmployeeExcel };
