import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const source = readFileSync('nScript.ps1', 'utf8').replace(/^\uFEFF/, '');
const param = 'param([switch]$Force, [switch]$InstallApps)';
if (source.split(param).length !== 2) throw new Error('Unexpected nScript.ps1 parameter declaration');
const bundle = readFileSync('winget-portable.zip');
if (bundle.length !== 16311484 || createHash('sha256').update(bundle).digest('hex') !== '88536696deaa13ea7441df74a62dd782f8cac75e46a23407b63b7ce8d39989cc') {
  throw new Error('WinGet bundle differs from the pinned artifact');
}
rmSync('public', { recursive: true, force: true });
mkdirSync('public', { recursive: true });
writeFileSync('public/nScript.ps1', source);
writeFileSync('public/force.ps1', source.replace(param, 'param([switch]$Force = $true, [switch]$InstallApps)'));
writeFileSync('public/install.ps1', source.replace(param, 'param([switch]$Force, [switch]$InstallApps = $true)'));
writeFileSync('public/winget-portable.zip', bundle);
