// After `npm run make`: puts an "Albion Ledger" desktop shortcut (fire icon) pointing at Albion Ledger.exe.
// Windows only; silently skipped elsewhere or if anything fails (never breaks the build).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

if (process.platform !== 'win32' || process.env.CI) process.exit(0);
const dir = path.join(__dirname, '..');
const exe = path.join(dir, 'Albion Ledger.exe');
const ico = path.join(dir, 'build', 'shortcut.ico');
if (!fs.existsSync(exe)) process.exit(0);

// Keep a copy of the icon next to the exe so the shortcut still works if build/ is cleaned.
const keptIco = path.join(dir, 'build', 'Albion Ledger Shortcut.ico');
try { if (fs.existsSync(ico)) fs.copyFileSync(ico, keptIco); } catch {}
const iconPath = fs.existsSync(keptIco) ? keptIco : exe;

const q = (s) => s.replace(/'/g, "''");
const ps = [
  "$d=[Environment]::GetFolderPath('Desktop')",
  "$s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'Albion Ledger.lnk'))",
  `$s.TargetPath='${q(exe)}'`,
  `$s.WorkingDirectory='${q(dir)}'`,
  `$s.IconLocation='${q(iconPath)},0'`,
  '$s.Save()'
].join('; ');

try {
  execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], { stdio: 'ignore' });
  console.log('Desktop shortcut created: Albion Ledger');
} catch {
  console.log('Could not create desktop shortcut (skipped).');
}
