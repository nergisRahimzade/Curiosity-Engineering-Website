// W5D1-BE: Login rate limiting (plan row "login rate limiting"). Slows down
// someone guessing passwords. SERVER ONLY.
//
// Two counters, both reset 15 minutes after their first attempt:
//   - per email: 5 attempts, so one account can't be guessed at quickly;
//   - per IP address: 50 attempts, so one computer can't try many accounts.
//     It's high on purpose: a whole campus can share one IP address.
// A successful login clears its email's counter.
//
// Limits: the counts live in this server's memory (no new package, no table).
// On Vercel, the site can run as several copies ("instances") that start and stop
// by themselves, and each one counts on its own. So the limits are approximate:
// they slow guessing down but don't stop it. Exact limits need a shared store.

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_EMAIL = 5;
const MAX_PER_IP = 50;
// Upper bound on remembered keys, so a flood of made-up emails can't fill memory.
const MAX_KEYS = 10000;

// key ("email:…" or "ip:…") → { count, resetAt }
const attempts = new Map();

// W5D5-BE: registration gets its own per-IP counter, so one computer can't create
// accounts in bulk. 30 per 15 minutes: a sign-up table on campus shares one IP.
const MAX_REGISTER_PER_IP = 30;

// The counter that applies to a registration: the IP when known, else none (so
// `npm run dev`, which sends no X-Forwarded-For, is never limited).
export function registerKeys(request) {
  const ip = clientIp(request);
  return ip ? [{ key: `register-ip:${ip}`, max: MAX_REGISTER_PER_IP }] : [];
}

// The counters that apply to this login: always the email, plus the IP when known.
export function loginKeys(request, email) {
  const keys = [{ key: `email:${email}`, max: MAX_PER_EMAIL }];
  const ip = clientIp(request);
  if (ip) keys.push({ key: `ip:${ip}`, max: MAX_PER_IP });
  return keys;
}

// Seconds until another try is allowed, or 0 when it is allowed now.
export function secondsUntilAllowed(keys, now = Date.now()) {
  let wait = 0;
  for (const { key, max } of keys) {
    const entry = live(key, now);
    if (entry && entry.count >= max) wait = Math.max(wait, Math.ceil((entry.resetAt - now) / 1000));
  }
  return wait;
}

// Count the attempt BEFORE checking the password, so many requests sent at
// once can't all slip past the limit while bcrypt is still working.
export function countAttempt(keys, now = Date.now()) {
  makeRoom(now);
  for (const { key } of keys) {
    const entry = live(key, now);
    if (entry) entry.count++;
    else attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  }
}

// After a correct password: forget this email's attempts. The IP counter only
// gets this one attempt back; clearing it would let anyone with one real
// account reset it and keep guessing other people's passwords.
export function loginSucceeded(keys, now = Date.now()) {
  for (const { key } of keys) {
    if (key.startsWith("email:")) attempts.delete(key);
    else {
      const entry = live(key, now);
      if (entry) entry.count = Math.max(0, entry.count - 1);
    }
  }
}

// The entry for a key, or null when there is none or its 15 minutes are over.
function live(key, now) {
  const entry = attempts.get(key);
  if (!entry) return null;
  if (entry.resetAt <= now) {
    attempts.delete(key);
    return null;
  }
  return entry;
}

// Drop expired entries once the map is full; if it's still full, drop the
// oldest (a Map keeps insertion order).
function makeRoom(now) {
  if (attempts.size < MAX_KEYS) return;
  for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
  for (const key of attempts.keys()) {
    if (attempts.size < MAX_KEYS) break;
    attempts.delete(key);
  }
}

// Vercel sets X-Forwarded-For itself: it replaces whatever the browser sent with
// the visitor's real address, so it can't be faked. Taking the LAST entry also
// stays right behind hosts that add to the list instead. The port handling below
// is for hosts that send "ip:port". No header (e.g. `npm run dev`) = no IP
// counter, only the email one.
function clientIp(request) {
  const last = request.headers.get("x-forwarded-for")?.split(",").pop()?.trim();
  if (!last) return null;
  const bracketed = last.match(/^\[(.+)\](?::\d+)?$/); // IPv6 with a port: [::1]:5000
  if (bracketed) return bracketed[1];
  // IPv4 with a port has exactly one colon; a bare IPv6 address has several.
  return last.split(":").length === 2 ? last.split(":")[0] : last;
}
