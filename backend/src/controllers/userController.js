/**
 * User controller — thin HTTP layer over userService.
 */
const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/userService');

// GET /api/users?role=&department=&search=&limit=&offset=
const listUsers = asyncHandler(async (req, res) => {
  const { role, department, search, limit, offset } = req.query;
  const users = await userService.listUsers(req.user, {
    role,
    department,
    search,
    limit: limit ? parseInt(limit, 10) : undefined,
    offset: offset ? parseInt(offset, 10) : undefined,
  });
  res.json({ success: true, data: { users, count: users.length } });
});

// GET /api/users/meta/departments
const listDepartments = asyncHandler(async (req, res) => {
  const departments = await userService.listDepartments();
  res.json({ success: true, data: { departments } });
});

// GET /api/users/me/direct-reports
const getMyDirectReports = asyncHandler(async (req, res) => {
  const reports = await userService.getDirectReports(req.user, req.user.id);
  res.json({ success: true, data: { reports, count: reports.length } });
});

// GET /api/users/:userId/direct-reports
const getDirectReportsOf = asyncHandler(async (req, res) => {
  const reports = await userService.getDirectReports(req.user, req.params.userId);
  res.json({ success: true, data: { reports, count: reports.length } });
});

// GET /api/users/:userId
const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user, req.params.userId);
  res.json({ success: true, data: { user } });
});

// PATCH /api/users/:userId
const updateUser = asyncHandler(async (req, res) => {
  const updated = await userService.updateUser(req.user, req.params.userId, req.body);
  res.json({ success: true, message: 'Profile updated successfully', data: { user: updated } });
});

// PATCH /api/users/:userId/deactivate
const deactivateUser = asyncHandler(async (req, res) => {
  const updated = await userService.setActiveStatus(req.user, req.params.userId, false);
  res.json({ success: true, message: 'User deactivated', data: { user: updated } });
});

// PATCH /api/users/:userId/reactivate
const reactivateUser = asyncHandler(async (req, res) => {
  const updated = await userService.setActiveStatus(req.user, req.params.userId, true);
  res.json({ success: true, message: 'User reactivated', data: { user: updated } });
});

module.exports = {
  listUsers,
  listDepartments,
  getMyDirectReports,
  getDirectReportsOf,
  getUser,
  updateUser,
  deactivateUser,
  reactivateUser,
};
