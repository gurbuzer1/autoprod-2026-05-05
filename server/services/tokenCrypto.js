'use strict';

const crypto = require('crypto');

function generateWebhookSecret() {
  return crypto.randomBytes(32).toString('hex');
}

module.exports = { generateWebhookSecret };
