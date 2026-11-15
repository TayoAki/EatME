// Calls the local API as the demo account, for states the screenshots need (AI allowed, GLP-1 mode, calm mode).
//
//   EMAIL=… PASSWORD=… node store/screenshots/tools/api.cjs PATCH /api/me '{"aiConsent":true,"aiConsentVersion":2}'
//   EMAIL=… PASSWORD=… node store/screenshots/tools/api.cjs PATCH /api/me '{"preferences":{"calmMode":true}}'
//   EMAIL=… PASSWORD=… node store/screenshots/tools/api.cjs PUT /api/glp1 \
//     '{"settings":{"medication":"semaglutide_injection","schedule":"weekly","doseWeekday":1},"medicine":{"form":"pen"}}'
//
// Prints the status and the start of the answer. The password is the demo account's own, never committed.
const BASE = process.env.BASE ?? 'http://localhost:8081';
const EMAIL = process.env.EMAIL;
const PASSWORD = process.env.PASSWORD;

(async () => {
  const [method, url, body] = process.argv.slice(2);
  if (!EMAIL || !PASSWORD || !method || !url) throw new Error('Usage: EMAIL=… PASSWORD=… node api.cjs <METHOD> <path> [json]');
  const signIn = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!signIn.ok) throw new Error(`Sign-in failed (${signIn.status})`);
  const cookie = signIn.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const res = await fetch(`${BASE}${url}`, { method, headers: { 'content-type': 'application/json', cookie, origin: BASE }, body });
  console.log(method, url, res.status, (await res.text()).slice(0, 300));
  if (!res.ok) process.exit(1);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
