/**
 * Auth service — business logic, separate from the controller so it can be
 * reused (e.g. by the seed script or admin "create user" flow) and unit
 * tested without spinning up Express.
 */
const userModel = require('../models/userModel');
const refreshTokenModel = require('../models/refreshTokenModel');
const { hashPassword, comparePassword } = require('../utils/password');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');
const config = require('../config/env');

// Converts a JWT "expiresIn" style string (e.g. '7d', '8h') into a Date.
function expiryToDate(expiresIn) {
  const match = /^(\d+)([smhd])$/.exec(expiresIn);
  if (!match) return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // fallback: 7 days
  const value = parseInt(match[1], 10);
  const unitMs = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2]];
  return new Date(Date.now() + value * unitMs);
}

async function issueTokenPair(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await refreshTokenModel.store(user.id, refreshToken, expiryToDate(config.jwt.refreshExpiresIn));
  return { accessToken, refreshToken };
}

/**
 * Register a new user. In production this should typically only be
 * callable by Admin/HR (enforced at the route level) — see authRoutes.js.
 */
async function register(payload) {
  const existingEmail = await userModel.findByEmail(payload.email);
  if (existingEmail) {
    throw AppError.conflict('An account with this email already exists');
  }
  const existingCode = await userModel.findByEmployeeCode(payload.employeeCode);
  if (existingCode) {
    throw AppError.conflict('This employee code is already in use');
  }

  const passwordHash = await hashPassword(payload.password);

  const user = await userModel.create({
    employeeCode: payload.employeeCode,
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    passwordHash,
    role: payload.role,
    jobTitle: payload.jobTitle,
    department: payload.department,
    managerId: payload.managerId,
    dateOfJoining: payload.dateOfJoining,
  });

  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
}

async function login(email, password) {
  const userWithPassword = await userModel.findByEmail(email);
  if (!userWithPassword) {
    throw AppError.unauthorized('Invalid email or password');
  }
  if (!userWithPassword.is_active) {
    throw AppError.forbidden('This account has been deactivated. Contact HR.');
  }

  const isMatch = await comparePassword(password, userWithPassword.password_hash);
  if (!isMatch) {
    throw AppError.unauthorized('Invalid email or password');
  }

  // Strip password hash before returning/using downstream.
  const { password_hash, ...user } = userWithPassword;
  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
}

async function refresh(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw AppError.unauthorized('Invalid or expired refresh token');
  }

  const valid = await refreshTokenModel.isValid(payload.sub, refreshToken);
  if (!valid) {
    throw AppError.unauthorized('Refresh token has been revoked or is invalid');
  }

  const user = await userModel.findById(payload.sub);
  if (!user || !user.is_active) {
    throw AppError.unauthorized('Account not found or deactivated');
  }

  // Rotate: revoke the old refresh token and issue a brand new pair.
  await refreshTokenModel.revoke(payload.sub, refreshToken);
  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
}

async function logout(userId, refreshToken) {
  if (refreshToken) {
    await refreshTokenModel.revoke(userId, refreshToken);
  } else {
    await refreshTokenModel.revokeAllForUser(userId);
  }
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = await userModel.findByIdWithPassword(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }
  const isMatch = await comparePassword(currentPassword, user.password_hash);
  if (!isMatch) {
    throw AppError.badRequest('Current password is incorrect');
  }
  const newHash = await hashPassword(newPassword);
  await userModel.updatePassword(userId, newHash);
  // Force re-login everywhere after a password change.
  await refreshTokenModel.revokeAllForUser(userId);
}

module.exports = { register, login, refresh, logout, changePassword };
