'use strict';

const { Octokit } = require('@octokit/rest');

function makeOctokit(token) {
  return new Octokit({ auth: token || process.env.GITHUB_TOKEN || undefined });
}

/**
 * Returns a flat array of file objects: { path, type, sha, url }
 * Uses the git trees API (recursive) for efficiency.
 */
async function fetchRepoTree(owner, repo, token, branch = 'main') {
  const octokit = makeOctokit(token);

  // Get the latest commit SHA on the branch
  const { data: branchData } = await octokit.repos.getBranch({ owner, repo, branch });
  const treeSha = branchData.commit.commit.tree.sha;

  const { data: treeData } = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: treeSha,
    recursive: '1',
  });

  return treeData.tree.filter(item => item.type === 'blob');
}

/**
 * Fetches raw file content (decoded from base64).
 */
async function fetchFileContent(owner, repo, filePath, token) {
  const octokit = makeOctokit(token);

  const { data } = await octokit.repos.getContent({ owner, repo, path: filePath });

  if (data.encoding === 'base64') {
    return Buffer.from(data.content, 'base64').toString('utf8');
  }
  // Fallback for large files — use download_url
  if (data.download_url) {
    const res = await fetch(data.download_url);
    if (!res.ok) throw new Error(`Failed to download ${filePath}: ${res.status}`);
    return res.text();
  }

  throw new Error(`Cannot decode content for ${filePath}`);
}

module.exports = { fetchRepoTree, fetchFileContent };
