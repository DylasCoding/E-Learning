const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const sensitive =
  /(?:-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{80,}|AIza[0-9A-Za-z_-]{35})/;
for (const path of files) {
  const forbidden =
    /(^|\/)(?:\.env(?:\..*)?|\.local\/.*|.*\.(?:p12|jks|key|pem))$/.test(path) &&
    !path.endsWith('.example');
  if (forbidden || sensitive.test(readFileSync(path, 'utf8'))) {
    console.error('Potential credential in', path);
    process.exitCode = 1;
  }
}
