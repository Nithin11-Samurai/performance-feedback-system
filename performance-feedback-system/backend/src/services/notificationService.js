/**
 * Notification service.
 * Fan-out helper used by other feature services (skills, certifications,
 * notes) to alert Admin/HR of new activity — both in-app and via email,
 * per the requirement that HR should not have to manually check for updates.
 */
const notificationModel = require('../models/notificationModel');
const userModel = require('../models/userModel');
const emailService = require('./emailService');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');
const { query } = require('../config/db');

async function getAllAdmins() {
  const result = await query(`SELECT id, email, first_name, last_name FROM users WHERE role = $1 AND is_active = TRUE`, [
    ROLES.ADMIN,
  ]);
  return result.rows;
}

/**
 * Create an in-app notification for a single user and (best-effort) email them.
 */
async function notifyUser({ userId, type, title, message, link, email, recipientName }) {
  const notification = await notificationModel.create({ userId, type, title, message, link });

  if (email) {
    const greeting = recipientName ? `Hi ${recipientName},` : 'Hi,';
    emailService
      .sendMail(
        email,
        title,
        `<p>${greeting}</p><p>${message}</p>${link ? `<p><a href="${link}">View in Performance Feedback System</a></p>` : ''}`
      )
      .catch((err) => logger.error('Notification email failed', { error: err.message }));
  }

  return notification;
}

/**
 * Notify every active Admin/HR user — used for skill updates, certification
 * uploads, and anything else HR should be alerted to without having to poll.
 */
async function notifyAdmins({ type, title, message, link }) {
  const admins = await getAllAdmins();
  await Promise.all(
    admins.map((admin) =>
      notifyUser({
        userId: admin.id,
        type,
        title,
        message,
        link,
        email: admin.email,
        recipientName: admin.first_name,
      })
    )
  );
}

module.exports = { notifyUser, notifyAdmins, getAllAdmins };
