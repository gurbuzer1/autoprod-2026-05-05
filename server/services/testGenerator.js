'use strict';

const AnthropicPkg = require('@anthropic-ai/sdk');
const Anthropic = AnthropicPkg.default || AnthropicPkg;

let client;
function getClient() {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

/**
 * Calls Claude to generate a Vitest test file for the given source file.
 * @param {string} fileContent - raw source code
 * @param {string} filePath    - relative path (used in prompt context)
 * @returns {Promise<string>}  - generated test code
 */
async function generateTests(fileContent, filePath) {
  const prompt =
    'Generate a complete Vitest test file for this JavaScript/TypeScript file. ' +
    'Include imports, describe blocks, and test cases for all exported functions. ' +
    'Return only the test code, no explanation.\n\n' +
    `File: ${filePath}\n\n` +
    fileContent;

  const anthropic = getClient();

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  });

  const block = message.content.find(b => b.type === 'text');
  if (!block) throw new Error('Claude returned no text content');
  return block.text;
}

module.exports = { generateTests };
