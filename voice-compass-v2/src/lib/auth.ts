// Accounts are kept in this browser only. A salted, slow hash of the PIN is stored, never the PIN.
type Account = { salt: string; hash: string; fails: number; lockedUntil: number };
const KEY = 'eduvoice:accounts';
const read = (): Record<string, Account> => JSON.parse(localStorage.getItem(KEY) ?? '{}');

async function hashPin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 200000 }, key, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}

/** Both return an error message, or an empty string on success. */
export async function register(name: string, pin: string) {
  const id = name.trim().toLowerCase();
  const accounts = read();
  if (!/^[a-z0-9]{3,20}$/.test(id)) return 'Username needs 3 to 20 letters or numbers.';
  if (Object.prototype.hasOwnProperty.call(accounts, id)) return 'That username is taken.';
  if (!/^\d{6}$/.test(pin)) return 'PIN must be exactly 6 digits.';
  if (/^(\d)\1{5}$/.test(pin) || '01234567890'.includes(pin) || '09876543210'.includes(pin)) return 'That PIN is too easy to guess.';
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16))).join('-');
  accounts[id] = { salt, hash: await hashPin(pin, salt), fails: 0, lockedUntil: 0 };
  localStorage.setItem(KEY, JSON.stringify(accounts));
  return '';
}

export async function login(name: string, pin: string) {
  const id = name.trim().toLowerCase();
  const accounts = read();
  const account = Object.prototype.hasOwnProperty.call(accounts, id) ? accounts[id] : undefined;
  const invalid = 'Invalid username or PIN.';
  if (!account) return invalid;
  if (Date.now() < account.lockedUntil) return 'Too many wrong tries. Wait five minutes.';
  const ok = (await hashPin(pin, account.salt)) === account.hash;
  account.fails = ok ? 0 : account.fails + 1;
  if (account.fails >= 5) { account.fails = 0; account.lockedUntil = Date.now() + 300000; }
  localStorage.setItem(KEY, JSON.stringify(accounts));
  return ok ? '' : invalid;
}
