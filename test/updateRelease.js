const fs = require('fs');
const path = require('path');
const os = require('os');
const { expect } = require('chai');

const updateRelease = require('../utils/updateRelease.js');

describe('updateRelease', function () {
  let originalCwd;
  let tmpDir;

  // A tag that would execute code if ever interpolated into script text.
  const maliciousTag = 'v9.9-eth"); require("child_process"); (';

  beforeEach(function () {
    originalCwd = process.cwd();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'updaterelease-test-'));
    fs.writeFileSync(
      path.join(tmpDir, 'output.json'),
      JSON.stringify({ 'Contract Address': '0xabc', 'Chain ID': '1' })
    );
    process.chdir(tmpDir);
  });

  afterEach(function () {
    process.chdir(originalCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('passes the release tag as data, never as script source', async function () {
    const calls = { getByTag: [], updateRelease: [] };
    const github = {
      rest: {
        repos: {
          getReleaseByTag: async (args) => {
            calls.getByTag.push(args);
            return { data: { id: 12345 } };
          },
          updateRelease: async (args) => {
            calls.updateRelease.push(args);
          }
        }
      }
    };
    const context = {
      eventName: 'release',
      ref: `refs/tags/${maliciousTag}`,
      sha: 'deadbeef',
      repo: { owner: 'bitgo', repo: 'eth-multisig-v4' }
    };

    await updateRelease({ github, context });

    expect(calls.getByTag).to.have.lengthOf(1);
    expect(calls.getByTag[0].tag).to.equal(maliciousTag);
    expect(calls.updateRelease).to.have.lengthOf(1);
    expect(calls.updateRelease[0].release_id).to.equal(12345);
    expect(calls.updateRelease[0].body).to.equal(
      'Contract Address: 0xabc<br>Chain ID: 1'
    );
  });

  it('leaves the release untouched when output.json is missing', async function () {
    fs.rmSync(path.join(tmpDir, 'output.json'));
    const calls = { getByTag: [], updateRelease: [] };
    const github = {
      rest: {
        repos: {
          getReleaseByTag: async (args) => {
            calls.getByTag.push(args);
            return { data: { id: 12345 } };
          },
          updateRelease: async (args) => {
            calls.updateRelease.push(args);
          }
        }
      }
    };
    const context = {
      eventName: 'release',
      ref: `refs/tags/${maliciousTag}`,
      sha: 'deadbeef',
      repo: { owner: 'bitgo', repo: 'eth-multisig-v4' }
    };

    await updateRelease({ github, context });

    expect(calls.getByTag).to.have.lengthOf(0);
    expect(calls.updateRelease).to.have.lengthOf(0);
  });
});
