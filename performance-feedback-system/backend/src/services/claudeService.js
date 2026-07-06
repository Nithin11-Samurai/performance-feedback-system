/**
 * Claude service — thin wrapper around the Anthropic SDK.
 * Kept separate from aiSummaryService so the prompt-building/data-gathering
 * logic isn't tangled with the raw API call, and so this file is the only
 * place that needs to change if we ever swap models or SDK versions.
 */
const Anthropic = require('@anthropic-ai/sdk');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

let client = null;

function getClient() {
  if (!config.claude.apiKey) {
    return null;
  }
  if (!client) {
    client = new Anthropic({ apiKey: config.claude.apiKey });
  }
  return client;
}

/**
 * Builds the prompt from structured performance data and asks Claude to
 * synthesize it into an HR-ready summary. Kept as plain text in, plain
 * text out — the caller decides how to render/store it.
 *
 * @param {object} params
 * @param {object} params.employee - { first_name, last_name, job_title, department }
 * @param {object} params.cycle - { name, start_date, end_date }
 * @param {Array}  params.feedbackEntries - full feedback rows (self/manager/peer), submitted only
 * @param {Array}  params.skills - employee's skill records
 * @param {Array}  params.certifications - employee's certification records
 */
async function generatePerformanceSummary({ employee, cycle, feedbackEntries, skills, certifications }) {
  const anthropic = getClient();
  if (!anthropic) {
    throw AppError.badRequest(
      'AI summary generation is not configured. Set ANTHROPIC_API_KEY in the backend environment to enable this feature.'
    );
  }

  const prompt = buildPrompt({ employee, cycle, feedbackEntries, skills, certifications });

  try {
    const response = await anthropic.messages.create({
      model: config.claude.model,
      max_tokens: 1200,
      system:
        'You are an HR performance-review assistant. You write concise, balanced, evidence-based summaries ' +
        'for HR and managers preparing for a performance conversation. Ground every statement in the feedback ' +
        'provided — do not invent specifics that were not mentioned. Be constructive and professional. ' +
        'Never fabricate ratings, dates, or names beyond what is given.',
      messages: [{ role: 'user', content: prompt }],
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock) {
      throw AppError.internal('Claude returned no text content');
    }
    return textBlock.text.trim();
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error('Claude API call failed', { error: err.message });
    throw AppError.internal('Failed to generate AI summary. Please try again shortly.');
  }
}

function buildPrompt({ employee, cycle, feedbackEntries, skills, certifications }) {
  const employeeName = `${employee.first_name} ${employee.last_name}`;

  const feedbackByType = { self: [], manager: [], peer: [] };
  feedbackEntries.forEach((f) => {
    if (feedbackByType[f.type]) feedbackByType[f.type].push(f);
  });

  const formatEntry = (f, includeReviewer) => {
    const lines = [];
    if (includeReviewer) lines.push(`Reviewer: ${f.reviewer_first_name} ${f.reviewer_last_name} (${f.reviewer_role})`);
    if (f.rating) lines.push(`Rating: ${f.rating}/5`);
    if (f.strengths) lines.push(`Strengths noted: ${f.strengths}`);
    if (f.improvement_areas) lines.push(`Areas for improvement noted: ${f.improvement_areas}`);
    if (f.comments) lines.push(`Comments: ${f.comments}`);
    return lines.join('\n');
  };

  const sections = [];

  sections.push(`Employee: ${employeeName}`);
  sections.push(`Role: ${employee.job_title || 'N/A'} | Department: ${employee.department || 'N/A'}`);
  sections.push(`Review cycle: ${cycle.name} (${cycle.start_date} to ${cycle.end_date})`);

  if (skills?.length) {
    sections.push(
      `\nSkills on file:\n${skills.map((s) => `- [${s.category}] ${s.skill_name}: ${s.proficiency} (${s.years_experience} yrs)`).join('\n')}`
    );
  }

  if (certifications?.length) {
    sections.push(
      `\nCertifications on file:\n${certifications.map((c) => `- ${c.name} (${c.issuing_organization || 'N/A'}${c.issue_date ? ', issued ' + c.issue_date : ''})`).join('\n')}`
    );
  }

  if (feedbackByType.self.length) {
    sections.push(`\n--- Self-review ---\n${feedbackByType.self.map((f) => formatEntry(f, false)).join('\n\n')}`);
  }
  if (feedbackByType.manager.length) {
    sections.push(`\n--- Manager feedback ---\n${feedbackByType.manager.map((f) => formatEntry(f, true)).join('\n\n')}`);
  }
  if (feedbackByType.peer.length) {
    sections.push(
      `\n--- Peer feedback (${feedbackByType.peer.length} reviewer(s)) ---\n${feedbackByType.peer
        .map((f) => formatEntry(f, false))
        .join('\n\n')}`
    );
  }

  sections.push(
    '\n\nBased ONLY on the information above, write a performance summary for HR with these sections:\n' +
      '1. Overall Assessment (2-3 sentences)\n' +
      '2. Key Strengths (bullet points, cite whether self/manager/peer noted it)\n' +
      '3. Areas for Growth (bullet points)\n' +
      '4. Notable Patterns or Discrepancies (e.g. self-rating vs manager/peer rating gaps, consistent themes)\n' +
      'Keep it under 350 words. Do not include any information not present above.'
  );

  return sections.join('\n');
}

module.exports = { generatePerformanceSummary };
