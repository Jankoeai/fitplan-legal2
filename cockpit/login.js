// Anmeldung am Admin-Cockpit: E-Mail und Passwort wie in der App, danach Code aus der Authenticator-App. Ob ein Konto hinein darf, entscheidet
// allein die Datenbank (admin_cockpit in fitness-planning, supabase/migrations/20261228220000_admin_cockpit.sql).
// Der Schlüssel unten ist der öffentliche der App und gibt keine Daten frei.
// In einem fremden Rahmen startet die Seite nicht. Die Anmeldung endet, wenn der Tab geschlossen wird.
if (window.top === window.self) {
// Reste der früheren Anmeldung, die im Browser gespeichert blieb
localStorage.removeItem('ironmiles-cockpit');
const sb = supabase.createClient('https://hfnzwxhqnhpothrzcjwv.supabase.co', 'sb_publishable_zHRzlXAJHWIrt8KkHDDoQw_YmzUCWi3', { auth: { detectSessionInUrl: false, storageKey: 'ironmiles-cockpit', storage: sessionStorage } });
const box = document.getElementById('login');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NET = 'Das hat nicht geklappt. Prüfe deine Verbindung und versuche es noch einmal.';

/** Ein Schritt der Anmeldung: Überschrift, Text, ein Feld. `send` gibt eine Fehlermeldung zurück oder nichts. */
function step({ title, text, extra = '', before = '', label, input, button, send, back }) {
  document.body.classList.add('out');
  box.innerHTML = `<h1>${title}</h1><p>${text}</p>${extra}<form novalidate>${before}<label for="f">${label}</label><input id="f" ${input} required><p class="err" role="alert" hidden></p><button class="b p">${button}</button></form>${back ? `<button class="t">${back.label}</button>` : ''}`;
  const form = box.querySelector('form'), err = box.querySelector('.err'), btn = form.querySelector('button'), field = box.querySelector('#f');
  box.querySelector('input').focus();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const v = field.type === 'password' ? field.value : field.value.trim();
    if (!v) return field.focus();
    btn.disabled = true;
    err.hidden = true;
    const msg = await send(v).catch(() => NET);
    btn.disabled = false;
    if (msg) {
      err.textContent = msg;
      err.hidden = false;
      field.select();
    }
  };
  if (back) box.querySelector('.t').onclick = back.go;
}
const CODE = 'inputmode="numeric" autocomplete="one-time-code" maxlength="10"';
const digits = (v) => v.replace(/\D/g, '');

function askLogin() {
  step({
    title: 'Admin-Cockpit', text: 'Melde dich mit deinem IronMiles-Konto an.',
    before: '<label for="mail">E-Mail-Adresse</label><input id="mail" type="email" autocomplete="username" required>',
    label: 'Passwort', input: 'type="password" autocomplete="current-password"', button: 'Weiter',
    send: async (password) => {
      const email = box.querySelector('#mail').value.trim();
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error?.status === 429) return 'Zu viele Versuche. Warte eine Minute.';
      if (error) return error.status >= 400 && error.status < 500 ? 'E-Mail-Adresse oder Passwort stimmt nicht.' : NET;
      await next();
    },
  });
}
async function askApp() {
  const { data, error } = await sb.auth.mfa.listFactors();
  if (error) throw error;
  const known = data.totp[0];
  let factorId = known?.id, extra = '', text = 'Öffne deine Authenticator-App und gib den Code für IronMiles ein.';
  if (!known) {
    // Abgebrochene Einrichtungen wegräumen, sonst lehnt der Server die neue ab
    for (const f of data.all) if (f.status === 'unverified') await sb.auth.mfa.unenroll({ factorId: f.id });
    const r = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Admin-Cockpit', issuer: 'IronMiles' });
    if (r.error) throw r.error;
    factorId = r.data.id;
    text = 'Scanne das Bild einmalig mit einer Authenticator-App, zum Beispiel mit „Passwörter“ auf dem iPhone.';
    extra = `<img src="${esc(r.data.totp.qr_code)}" alt="QR-Code zum Einrichten"><p>Oder diesen Schlüssel eintippen:<br><code>${esc(r.data.totp.secret)}</code></p><p><a href="${esc(r.data.totp.uri)}">Auf diesem Gerät einrichten</a></p>`;
  }
  step({
    title: known ? 'Zweiter Faktor' : 'Zweiten Faktor einrichten', text, extra, label: 'Sechsstelliger Code', input: CODE, button: 'Anmelden', back: { label: 'Abmelden', go: logout },
    send: async (code) => {
      const r = await sb.auth.mfa.challengeAndVerify({ factorId, code: digits(code) });
      if (r.error) return 'Der Code stimmt nicht. Nimm den nächsten, der in der App erscheint.';
      await next();
    },
  });
}
function stop(text) {
  document.body.classList.add('out');
  box.innerHTML = `<h1>Admin-Cockpit</h1><p>${text}</p><button class="b p" id="again">Noch einmal versuchen</button><button class="t" id="off">Abmelden</button>`;
  box.querySelector('#again').onclick = start;
  box.querySelector('#off').onclick = logout;
}
async function logout() {
  await sb.auth.signOut({ scope: 'local' });
  // Neu laden, damit keine Zahlen im Speicher der Seite bleiben
  location.replace(location.pathname);
}

/** Zahlen holen und zeigen. Fehlt der zweite Faktor, fragt die Seite danach. */
async function load() {
  const { data, error } = await sb.rpc('admin_cockpit');
  if (error) {
    if (error.message === 'mfa_required') return askApp();
    if (error.message === 'not_admin') return stop('Dieses Konto hat keinen Zugang.');
    throw error;
  }
  // Planung, in der App gezählte Limits, Coach und Vorschläge; fehlt ein Teil, bleibt der Rest trotzdem sichtbar
  const [training, coach, hints, acc] = await Promise.all(['admin_training', 'admin_coach', 'admin_hints', 'admin_accounts'].map((f) => sb.rpc(f).then((r) => r.data, () => null)));
  document.body.classList.remove('out');
  box.innerHTML = '';
  window.cockpitShow({ ...data, ...training, ...hints, acc, ai: { ...data.ai, ...coach } });
}
async function next() {
  const { data } = await sb.auth.getSession();
  if (!data.session) return askLogin();
  await load();
}
const start = () => next().catch(() => stop('Die Zahlen ließen sich nicht laden.'));

const act = async (name, args) => {
  const { error } = await sb.rpc(name, args);
  if (error) alert('Das hat nicht geklappt. Versuche es noch einmal.');
  await load().catch(() => {});
};
window.cockpitAccount = (p_key) => sb.rpc('admin_account', { p_key }).then((r) => r.data);
window.cockpitAct = (p_key, p_action) => act('admin_alarm', { p_key, p_action });
window.cockpitHint = (p_key, p_state) => act('admin_hint', { p_key, p_state });
document.getElementById('logout').onclick = logout;
// Bleibt die Seite offen, holt sie beim Zurückkommen neue Zahlen, höchstens alle fünf Minuten
let seen = Date.now();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || document.body.classList.contains('out') || Date.now() - seen < 300_000) return;
  seen = Date.now();
  load().catch(() => {});
});
start();
}
