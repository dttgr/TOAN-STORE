const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const checks = [
  {
    file: 'src/lib/auth/auth.ts',
    patterns: ['AUTH_TOKEN', 'REFRESH_TOKEN', 'generateAccessToken', 'generateRefreshToken'],
  },
  {
    file: 'src/app/api/auth/login/route.ts',
    patterns: ['httpOnly: true', "sameSite: 'strict'", 'secure: isSecureCookie()'],
  },
  {
    file: 'src/app/api/auth/refresh/route.ts',
    patterns: ['REFRESH_TOKEN', 'generateAccessToken'],
  },
  {
    file: 'src/middleware.ts',
    patterns: ['toan_auth_session', 'toan_admin_session', 'Content-Security-Policy'],
  },
];

const failures = [];

for (const check of checks) {
  const filePath = path.join(root, check.file);
  if (!fs.existsSync(filePath)) {
    failures.push(`${check.file}: missing file`);
    continue;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  for (const pattern of check.patterns) {
    if (!content.includes(pattern)) {
      failures.push(`${check.file}: missing "${pattern}"`);
    }
  }
}

if (failures.length > 0) {
  console.error('Session verification failed:');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log('Session verification passed.');
