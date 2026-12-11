import { randomBytes, scryptSync } from 'node:crypto';
import { stdin, stdout } from 'node:process';

if (!stdin.isTTY) {
  throw new Error(
    'Run this command in an interactive terminal so the password is not echoed or piped.',
  );
}

function prompt(label, secret = false) {
  return new Promise((resolve) => {
    stdout.write(label);
    if (secret) stdin.setRawMode(true);
    let value = '';
    const onData = (chunk) => {
      for (const char of String(chunk)) {
        if (char === '\u0003') {
          stdin.setRawMode(false);
          stdin.pause();
          process.exit(130);
        }
        if (char === '\r' || char === '\n') {
          stdin.off('data', onData);
          if (secret) stdin.setRawMode(false);
          stdout.write('\n');
          stdin.pause();
          resolve(value);
          return;
        } else if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
        else if (char >= ' ') value += char;
      }
    };
    stdin.on('data', onData);
    stdin.resume();
  });
}

const email = (await prompt('Owner email: ')).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
const password = await prompt('Admin password (14+ characters): ', true);
if (password.length < 14 || password.length > 128) throw new Error('Use 14 to 128 characters.');
const salt = randomBytes(16).toString('hex');
const hash = scryptSync(password, salt, 64).toString('hex');
const base32 = (bytes) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0');
  return bits
    .match(/.{1,5}/g)
    .map((chunk) => alphabet[parseInt(chunk.padEnd(5, '0'), 2)])
    .join('');
};
const totpSecret = base32(randomBytes(20));
stdout.write('\nAdd these server-only variables to your deployment secret store:\n');
stdout.write(
  `ADMIN_EMAIL=${email}\nADMIN_PASSWORD_HASH=${hash}\nADMIN_PASSWORD_SALT=${salt}\nADMIN_TOTP_SECRET=${totpSecret}\n`,
);
stdout.write(`\nAdd this authenticator secret to your TOTP app: ${totpSecret}\n`);
