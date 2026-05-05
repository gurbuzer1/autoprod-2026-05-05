'use strict';

const parser        = require('@babel/parser');
const { getDb }     = require('../db/client');
const { fetchRepoTree, fetchFileContent } = require('./github');

const JS_TS_EXTS = /\.(js|jsx|ts|tsx)$/;
const TEST_FILE  = /\.(test|spec)\.(js|jsx|ts|tsx)$/;
const MAX_FILES  = 200;
const TIMEOUT_MS = 60_000;

/**
 * Walk an AST and collect function names (FunctionDeclaration, ArrowFunctionExpression,
 * FunctionExpression that are assigned to a variable or object key).
 */
function extractFunctionNames(ast) {
  const names = new Set();

  function walk(node) {
    if (!node || typeof node !== 'object') return;

    if (node.type === 'FunctionDeclaration' && node.id && node.id.name) {
      names.add(node.id.name);
    }

    // const foo = () => {} or const foo = function() {}
    if (
      node.type === 'VariableDeclarator' &&
      node.id && node.id.name &&
      node.init &&
      (node.init.type === 'ArrowFunctionExpression' ||
       node.init.type === 'FunctionExpression')
    ) {
      names.add(node.id.name);
    }

    // { foo: function() {} } or { foo: () => {} }
    if (
      node.type === 'ObjectProperty' &&
      node.key &&
      (node.value.type === 'ArrowFunctionExpression' ||
       node.value.type === 'FunctionExpression')
    ) {
      const key = node.key.name || node.key.value;
      if (key) names.add(String(key));
    }

    // class methods
    if (node.type === 'ClassMethod' && node.key && node.key.name) {
      names.add(node.key.name);
    }

    for (const key of Object.keys(node)) {
      if (key === 'type') continue;
      const child = node[key];
      if (Array.isArray(child)) child.forEach(walk);
      else if (child && typeof child === 'object' && child.type) walk(child);
    }
  }

  walk(ast.program);
  return names;
}

function parseFile(content) {
  return parser.parse(content, {
    sourceType: 'unambiguous',
    plugins: ['typescript', 'jsx', 'decorators-legacy', 'classProperties'],
    errorRecovery: true,
  });
}

/**
 * Core analysis logic — exported for reuse.
 * @param {object} repo        - repo row from DB
 * @param {number} analysisId  - analysis row id
 * @param {string|null} token  - GitHub access token
 */
async function runAnalysis(repo, analysisId, token) {
  const db = getDb();

  const setStatus = (status, extra = {}) => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const resolved = { ...extra };
    // Replace sentinel string with actual timestamp
    if (resolved.finished_at === "datetime('now')") resolved.finished_at = now;
    const fields = Object.keys(resolved).map(k => `${k} = ?`).join(', ');
    const vals   = Object.values(resolved);
    if (fields) {
      db.prepare(
        `UPDATE analyses SET status = ?, ${fields} WHERE id = ?`
      ).run(status, ...vals, analysisId);
    } else {
      db.prepare('UPDATE analyses SET status = ? WHERE id = ?').run(status, analysisId);
    }
  };

  const analysisPromise = (async () => {
    setStatus('running');

    // 1. Fetch repo file tree
    let tree;
    try {
      tree = await fetchRepoTree(repo.owner, repo.name, token, repo.default_branch);
    } catch (err) {
      setStatus('error', { error_msg: `Failed to fetch repo tree: ${err.message}`, finished_at: "datetime('now')" }); // sentinel resolved inside setStatus
      throw err;
    }

    // 2. Split into source files and test files
    const sourceFiles = tree
      .filter(f => JS_TS_EXTS.test(f.path) && !TEST_FILE.test(f.path))
      .slice(0, MAX_FILES);

    const testFiles = tree.filter(f => TEST_FILE.test(f.path));

    // 3. Fetch all test file contents for naive string matching
    const testContents = await Promise.all(
      testFiles.map(f =>
        fetchFileContent(repo.owner, repo.name, f.path, token).catch(() => '')
      )
    );
    const testCorpus = testContents.join('\n');

    // 4. Analyse each source file
    const heatmap = [];
    let totalFunctions = 0;
    let testedFunctions = 0;

    for (const file of sourceFiles) {
      let content = '';
      try {
        content = await fetchFileContent(repo.owner, repo.name, file.path, token);
      } catch (_) {
        heatmap.push({ path: file.path, functions: 0, tested: 0, coverage_pct: 0, error: 'fetch_failed' });
        continue;
      }

      let funcNames = new Set();
      try {
        const ast = parseFile(content);
        funcNames = extractFunctionNames(ast);
      } catch (_) {
        heatmap.push({ path: file.path, functions: 0, tested: 0, coverage_pct: 0, error: 'parse_failed' });
        continue;
      }

      const total  = funcNames.size;
      const tested = [...funcNames].filter(n => testCorpus.includes(n)).length;

      totalFunctions  += total;
      testedFunctions += tested;

      heatmap.push({
        path: file.path,
        functions: total,
        tested,
        coverage_pct: total > 0 ? Math.round((tested / total) * 100 * 10) / 10 : null,
      });
    }

    const coveragePct = totalFunctions > 0
      ? Math.round((testedFunctions / totalFunctions) * 100 * 10) / 10
      : 0;

    // Count files that have at least one tested function
    const filesWithTests = heatmap.filter(f => f.tested > 0).length;

    db.prepare(
      `UPDATE analyses SET
         status       = 'done',
         total_files  = ?,
         tested_files = ?,
         coverage_pct = ?,
         heatmap_json = ?,
         finished_at  = datetime('now')
       WHERE id = ?`
    ).run(
      sourceFiles.length,
      filesWithTests,
      coveragePct,
      JSON.stringify(heatmap),
      analysisId
    );
  })();

  // Race against 60-second timeout
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Analysis timed out after 60s')), TIMEOUT_MS)
  );

  try {
    await Promise.race([analysisPromise, timeoutPromise]);
  } catch (err) {
    setStatus('error', { error_msg: err.message, finished_at: "datetime('now')" }); // sentinel resolved inside setStatus
    throw err;
  }
}

module.exports = { runAnalysis };
