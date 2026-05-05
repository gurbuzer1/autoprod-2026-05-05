'use strict';

/**
 * Send a message to a Slack incoming webhook URL.
 */
async function sendSlackAlert(webhookUrl, message) {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: message }),
  });
  if (!res.ok) {
    throw new Error(`Slack webhook returned ${res.status}: ${await res.text()}`);
  }
}

/**
 * Placeholder email alert — logs to console.
 * Replace with nodemailer / SendGrid / Resend integration as needed.
 */
async function sendEmailAlert(email, message) {
  // TODO: integrate a real email provider (nodemailer, Resend, SendGrid, etc.)
  console.log(`[email placeholder] To: ${email}\n${message}`);
}

module.exports = { sendSlackAlert, sendEmailAlert };
