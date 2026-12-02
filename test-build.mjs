// Only build temporary fixtures. Never execute the PowerShell assets.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const source = readFileSync(join(root, 'nScript.ps1'));
const bundle = readFileSync(join(root, 'winget-portable.zip'));
const fixture = mkdtempSync(join(tmpdir(), 'nscript-build-test-'));
const build = () => spawnSync(process.execPath, [join(root, 'build.mjs')], { cwd: fixture, encoding: 'utf8' });
try {
  writeFileSync(join(fixture, 'nScript.ps1'), source);
  writeFileSync(join(fixture, 'winget-portable.zip'), bundle);
  mkdirSync(join(fixture, 'public'));
  writeFileSync(join(fixture, 'public', 'retired.cmd'), 'stale build fixture');
  const valid = build();
  assert.equal(valid.status, 0, valid.stderr);
  assert.deepEqual(readdirSync(join(fixture, 'public')).sort(), ['force.ps1', 'install.ps1', 'nScript.ps1', 'winget-portable.zip']);
  const output = readFileSync(join(fixture, 'public', 'nScript.ps1'));

  const changed = Buffer.from(bundle);
  changed[0] ^= 1;
  for (const invalid of [changed, bundle.subarray(1)]) {
    writeFileSync(join(fixture, 'winget-portable.zip'), invalid);
    const result = build();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /WinGet bundle differs from the pinned artifact/);
    assert.deepEqual(readFileSync(join(fixture, 'public', 'nScript.ps1')), output);
  }
  writeFileSync(join(fixture, 'winget-portable.zip'), bundle);
  writeFileSync(join(fixture, 'nScript.ps1'), 'unexpected source fixture');
  const invalidSource = build();
  assert.notEqual(invalidSource.status, 0);
  assert.match(invalidSource.stderr, /Unexpected nScript.ps1 parameter declaration/);
  assert.deepEqual(readFileSync(join(fixture, 'public', 'nScript.ps1')), output);
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
console.log('Passed: build fixtures reject changed bundles and retain output on invalid input');
