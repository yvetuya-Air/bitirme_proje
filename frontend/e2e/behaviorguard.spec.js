import { execFileSync } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const api = process.env.BG_E2E_API_URL;
const account = () => ({ username: `qa_${randomUUID().slice(0, 12)}`, password: randomUUID() });
const start = page => page.getByRole('button', { name: 'Start Collection', exact: true });
const stop = page => page.getByRole('button', { name: 'Stop Collection', exact: true });
const send = page => page.getByRole('button', { name: 'Send Data', exact: true });
const sessionCode = page => page.locator('section code');
const mean = values => values.reduce((total, value) => total + value, 0) / values.length;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bg_language', 'en'));
});

async function fillCredentials(page, credentials) {
  await page.getByLabel(/Username|Nom d’utilisateur/i).fill(credentials.username);
  await page.getByLabel(/Password|Mot de passe/i).fill(credentials.password);
}

function observePost(page, path) {
  return page.waitForResponse(response =>
    new URL(response.url()).pathname === path && response.request().method() === 'POST'
  );
}

async function register(page, credentials) {
  await page.goto('/login');
  await page.getByRole('button', { name: /Create an account|Create account|Créer un compte/i }).click();
  await fillCredentials(page, credentials);
  const response = observePost(page, '/auth/register');
  await page.getByRole('button', { name: /Sign up|Register|S’inscrire/i }).click();
  expect((await response).status()).toBe(201);
  await expect(page.getByText(/Account created|Compte créé/i)).toBeVisible();
}

async function login(page, credentials, status = 200) {
  await fillCredentials(page, credentials);
  const response = observePost(page, '/auth/login');
  await page.getByRole('button', { name: /Sign in|Log in|Se connecter/i }).click();
  expect((await response).status()).toBe(status);
  if (status === 200) {
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: 'Security Dashboard' })).toBeVisible();
  }
}

function expiredToken(userId) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const past = Math.floor(Date.now() / 1000) - 3600;
  const data = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({
    sub: String(userId), typ: 'access', jti: randomUUID(), iat: past - 60, nbf: past - 60, exp: past,
  });
  return data + '.' + createHmac('sha256', process.env.BG_E2E_JWT_SECRET).update(data).digest('base64url');
}

async function browserToken(page) {
  return page.evaluate(() => sessionStorage.getItem('bg_access_token'));
}

test('browser registration, login, logout and protected routes enforce JWTs', async ({ page, request }) => {
  expect(await (await request.get(api + '/health')).json()).toEqual({ status: 'ok', database: 'connected' });
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
  expect(await browserToken(page)).toBeNull();

  const credentials = account();
  await register(page, credentials);
  await login(page, { ...credentials, password: 'wrong-password-for-test' }, 401);
  await expect(page.getByRole('alert')).toContainText(/incorrect/i);
  await login(page, credentials);
  const token = await browserToken(page);
  const auth = { Authorization: 'Bearer ' + token };
  const profile = await (await request.get(api + '/auth/me', { headers: auth })).json();
  const logout = observePost(page, '/auth/logout');
  await page.getByRole('button', { name: /Sign out|Logout|Déconnexion/i }).click();
  expect((await logout).status()).toBe(200);
  await expect(page).toHaveURL(/\/login$/);
  expect(await browserToken(page)).toBeNull();
  expect((await request.get(api + '/auth/me', { headers: auth })).status()).toBe(401);

  for (const [candidate, message] of [
    ['invalid.jwt.value', /Session invalide|Invalid session/i],
    [expiredToken(profile.id), /Session expirée|Session expired/i],
  ]) {
    await page.evaluate(value => sessionStorage.setItem('bg_access_token', value), candidate);
    const rejected = page.waitForResponse(resp => new URL(resp.url()).pathname === '/auth/me');
    await page.goto('/mouse-tracking');
    expect((await rejected).status()).toBe(401);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('alert')).toContainText(message);
    expect(await browserToken(page)).toBeNull();
  }
});

const patterns = {
  regular: { text: 'Secure tests run. Timings are real.', dwell: [28, 31, 33], flight: [25, 28, 30], motionDelay: 17 },
  fast: { text: 'Fast keys move.', dwell: [6, 7, 8], flight: [3, 4, 5], motionDelay: 4 },
  slow: { text: 'Slow keys pause.', dwell: [220, 275, 325], flight: [220, 360, 430], motionDelay: 65 },
};

function expectFiniteFields(events, fields) {
  for (const field of fields) {
    const values = events.map(event => event[field]).filter(value => value != null);
    expect(values.length, field).toBeGreaterThan(0);
    expect(values.every(Number.isFinite), field).toBe(true);
  }
}

async function keyboard(page, pattern, newSession) {
  await page.goto('/biometrics');
  const previous = await sessionCode(page).textContent();
  if (newSession) {
    await page.getByRole('button', { name: 'Nouvelle session expérimentale' }).click();
    await expect(sessionCode(page)).not.toHaveText(previous);
  }
  const sessionId = await sessionCode(page).textContent();
  await start(page).click();
  const input = page.getByRole('textbox', { name: /Texte à recopier|Text to copy/i });
  await expect(input).toBeFocused();
  for (const [index, key] of [...pattern.text].entries()) {
    await page.keyboard.down(key);
    await delay(pattern.dwell[index % pattern.dwell.length]);
    await page.keyboard.up(key);
    await delay(pattern.flight[index % pattern.flight.length]);
  }
  await expect(input).toHaveValue(pattern.text);
  await stop(page).click();
  for (const label of ['Average Dwell Time', 'Average Flight Time', 'Typing Speed', 'Typing Consistency']) {
    await expect(page.getByText(label, { exact: true }).locator('..')).toContainText(/\d/);
  }
  await expect(page.getByRole('img', { name: /dwell time|durées d’appui|durées d'appui/i })).toBeVisible();
  const transmission = observePost(page, '/security/process-telemetry');
  await send(page).click();
  const response = await transmission;
  expect(response.status()).toBe(200);
  const payload = response.request().postDataJSON();
  expect(payload.session_id).toBe(sessionId);
  expectFiniteFields(payload.keyboard_events, ['dwell_time', 'flight_time']);
  expect(Number.isFinite(payload.typing_speed_wpm)).toBe(true);
  expect(Number.isFinite(payload.typing_consistency)).toBe(true);
  expect(payload.keyboard_events.every(event => Object.keys(event).every(key =>
    ['timestamp', 'event', 'dwell_time', 'flight_time'].includes(key)
  ))).toBe(true);
  expect(JSON.stringify(payload)).not.toContain(pattern.text);
  return { sessionId, payload, result: await response.json() };
}

async function mouse(page, sessionId, pattern) {
  await page.goto('/mouse-tracking');
  await expect(sessionCode(page)).toHaveText(sessionId);
  await start(page).click();
  const area = page.getByRole('region', { name: /Zone de suivi de la souris|Mouse tracking area/i });
  await area.scrollIntoViewIfNeeded();
  const box = await area.boundingBox();
  expect(box).not.toBeNull();
  for (const [x, y] of [[.25,.25], [.38,.32], [.54,.39], [.69,.46], [.55,.30], [.70,.60], [.33,.58], [.40,.67]]) {
    await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
    await delay(pattern.motionDelay);
  }
  for (let target = 1; target <= 6; target++) {
    const button = page.getByRole('button', { name: `Cible ${target} sur 6` });
    await expect(button).toBeVisible();
    await button.hover();
    await button.click();
    await expect(page.getByText(/Cibles atteintes/)).toContainText(new RegExp(String(target)));
  }
  await expect(page.getByText(/Cibles atteintes/)).toContainText('6');
  await expect(page.getByRole('button', { name: /Cible \d sur 6/ })).toHaveCount(0);
  expect((await area.locator('polyline').getAttribute('points')).split(' ').length).toBeGreaterThan(4);
  await stop(page).click();
  for (const label of ['Mouse Speed', 'Accélération absolue moyenne', 'Changement de direction moyen', 'Intervalle moyen entre clics']) {
    await expect(page.getByText(label, { exact: true }).locator('..')).toContainText(/\d/);
  }

  const batches = [];
  const collect = response => {
    if (new URL(response.url()).pathname === '/security/process-telemetry' && response.request().method() === 'POST') {
      batches.push(response);
    }
  };
  page.on('response', collect);
  try {
    await send(page).click();
    await expect(page.locator('p[role=status]')).toContainText(/confirmés par FastAPI|confirmed by FastAPI/i);
    expect(batches.length).toBeGreaterThan(0);
    const events = batches.flatMap(response => {
      expect(response.status()).toBe(200);
      const payload = response.request().postDataJSON();
      expect(payload.session_id).toBe(sessionId);
      return payload.mouse_events;
    });
    expectFiniteFields(events, ['speed', 'acceleration', 'direction_change', 'click_interval_ms']);
    expect(events.some(event => event.speed === null)).toBe(true);
    expect(events.some(event => event.direction_change > 90)).toBe(true);
    expect(events.every(event => !('x' in event) && !('y' in event))).toBe(true);
    await expect(page.locator('main')).not.toContainText(/NaN|Infinity/);
    return { events, result: await batches.at(-1).json() };
  } finally {
    page.off('response', collect);
  }
}

function verifyDatabase({ sessions, password, phrase }) {
  const python = fileURLToPath(new URL(process.platform === 'win32' ?
    '../../backend/.venv/Scripts/python.exe' : '../../backend/.venv/bin/python', import.meta.url));
  const script = `
import json, os, sqlite3, sys
from pathlib import Path
expected = json.load(sys.stdin)
with sqlite3.connect(Path(os.environ['BG_E2E_DATABASE']).as_uri() + '?mode=ro', uri=True) as db:
    for session in expected['sessions']:
        row = db.execute('select keyboard_count, mouse_count from telemetry_sessions where id = ?', (session['id'],)).fetchone()
        assert row == (session['keys'], session['mouse'])
        samples = db.execute('select key_samples, mouse_samples from behavioral_features where session_id = ?', (session['id'],)).fetchone()
        assert all(count >= 5 for count in samples)
        saved = db.execute('select status from behavioral_analyses where session_id = ? order by id desc limit 1', (session['id'],)).fetchone()
        assert saved == (session['status'],)
    dump = '\\n'.join(db.iterdump())
    assert expected['password'] not in dump
    assert expected['phrase'] not in dump
`;
  execFileSync(python, ['-c', script], {
    input: JSON.stringify({ sessions, password, phrase }),
  });
}

test('browser keyboard and six-target mouse runs build history and explain a potential anomaly', async ({ page, request, browser }) => {
  const credentials = account();
  await register(page, credentials);
  await login(page, credentials);
  const headers = { Authorization: 'Bearer ' + await browserToken(page) };

  await page.goto('/mouse-tracking');
  await start(page).click();
  await stop(page).click();
  await expect(send(page)).toBeDisabled();

  const sessions = [];
  const outcomes = [];
  for (const [i, pattern] of [
    patterns.regular, patterns.regular, patterns.regular, patterns.regular, patterns.regular,
    patterns.regular, patterns.fast, patterns.slow,
  ].entries()) {
    const typed = await keyboard(page, pattern, i > 0);
    expect(typed.result.behavioral_status).toBe('INSUFFICIENT_DATA');
    const moved = await mouse(page, typed.sessionId, pattern);
    const expected = i < 5 ? 'LEARNING' : i === 5 ? 'CONSISTENT' : i === 7 ? 'POTENTIAL_ANOMALY' : null;
    if (expected) expect(moved.result.behavioral_status).toBe(expected);
    else expect(['CONSISTENT', 'POTENTIAL_ANOMALY']).toContain(moved.result.behavioral_status);
    expect(moved.result.baseline_sessions).toBe(i);
    expect(moved.result.confidence_score).toBeNull();
    if (i === 7) {
      expect(moved.result.unusual_features).toEqual(expect.arrayContaining(['average_dwell_ms', 'average_flight_ms']));
    }
    sessions.push({ id: typed.sessionId, keys: typed.payload.keyboard_events.length,
      mouse: moved.events.length, status: moved.result.behavioral_status });
    outcomes.push({ dwell: mean(typed.payload.keyboard_events.map(event => event.dwell_time).filter(value => value !== null)),
      flight: mean(typed.payload.keyboard_events.map(event => event.flight_time).filter(value => value !== null)),
      wpm: typed.payload.typing_speed_wpm, status: moved.result.behavioral_status });

    if (i === 0) {
      const replay = await request.post(api + '/security/process-telemetry', { headers, data: typed.payload });
      expect(await replay.json()).toEqual(typed.result);
    }
  }
  expect(new Set(sessions.map(session => session.id)).size).toBe(sessions.length);
  for (const feature of ['dwell', 'flight']) {
    expect(outcomes[7][feature]).toBeGreaterThan(outcomes[5][feature]);
    expect(outcomes[6][feature]).toBeLessThan(outcomes[5][feature]);
  }
  expect(outcomes[6].wpm).toBeGreaterThan(outcomes[7].wpm);
  await test.info().attach('observed-keyboard-results', { body: JSON.stringify(outcomes), contentType: 'application/json' });
  verifyDatabase({ sessions, password: credentials.password, phrase: patterns.regular.text });

  const dashboard = await (await request.get(api + '/dashboard/summary', { headers })).json();
  expect(dashboard).toMatchObject({ sessions: 8, analyses: 3,
    potential_anomalies: outcomes.filter(outcome => outcome.status === 'POTENTIAL_ANOMALY').length });
  await page.goto('/audit-logs');
  await expect(page.getByText('Potential behavioral deviation', { exact: true }).first()).toBeVisible();

  const secondContext = await browser.newContext();
  try {
    const second = await secondContext.newPage();
    await second.addInitScript(() => localStorage.setItem('bg_language', 'en'));
    const other = account();
    await register(second, other);
    await login(second, other);
    await second.goto('/biometrics');
    await expect(sessionCode(second)).not.toHaveText(sessions.at(-1).id);
    const secondHeaders = { Authorization: 'Bearer ' + await browserToken(second) };
    const isolation = await request.get(api + '/telemetry/sessions/' + sessions[0].id, { headers: secondHeaders });
    expect(isolation.status()).toBe(404);
    const write = await request.post(api + '/security/process-telemetry', {
      headers: secondHeaders,
      data: { session_id: sessions[0].id, keyboard_events: [{ dwell_time_ms: 100 }] },
    });
    expect(write.status()).toBe(403);
    const empty = await request.get(api + '/dashboard/summary', { headers: secondHeaders });
    expect(await empty.json()).toMatchObject({ sessions: 0 });
  } finally {
    await secondContext.close();
  }
});

test('voluntary study requires consent and erases research data without altering the account', async ({ page, request }) => {
  const credentials = account();
  await register(page, credentials);
  await login(page, credentials);
  const headers = { Authorization: 'Bearer ' + await browserToken(page) };
  await page.goto('/research');
  await expect(page.getByRole('heading', { name: 'Information et consentement' })).toBeVisible();
  const consent = page.getByRole('button', { name: 'Confirmer mon consentement' });
  await expect(consent).toBeDisabled();
  await expect(start(page)).toHaveCount(0);
  await page.getByRole('checkbox', { name: /Je souhaite participer/ }).check();
  await consent.click();
  await page.getByRole('button', { name: 'Ouvrir la prochaine session' }).click();
  await expect(page.getByText('Session 1 · Apprentissage · En cours')).toBeVisible();
  const close = page.getByRole('button', { name: 'Clore cette session' });
  await expect(close).toBeDisabled();

  await start(page).click();
  for (const key of 'Secure study') {
    await page.keyboard.down(key);
    await delay(20);
    await page.keyboard.up(key);
    await delay(20);
  }
  await stop(page).click();
  const keyResponse = observePost(page, '/research/telemetry');
  await send(page).click();
  const keyResult = await keyResponse;
  expect(keyResult.status()).toBe(200);
  const recorded = await keyResult.json();
  expect(recorded.flight_samples).toBeGreaterThanOrEqual(5);
  expect(recorded.mouse_samples).toBe(0);

  await page.getByRole('button', { name: 'Exercice souris' }).click();
  await start(page).click();
  const area = page.getByRole('region', { name: /Zone de suivi de la souris|Mouse tracking area/i });
  await area.scrollIntoViewIfNeeded();
  const box = await area.boundingBox();
  for (let part = 1; part < 10; part++) {
    await page.mouse.move(box.x + box.width * part / 10, box.y + box.height * 0.5);
    await delay(15);
  }
  for (let target = 1; target <= 6; target++) {
    const button = page.getByRole('button', { name: `Cible ${target} sur 6` });
    await button.hover();
    await button.click();
    await expect(page.getByText(/Cibles atteintes/)).toContainText(String(target));
  }
  await stop(page).click();
  const mouseResponse = observePost(page, '/research/telemetry');
  await send(page).click();
  const mouseResult = await mouseResponse;
  expect(mouseResult.status()).toBe(200);
  expect(mouseResult.request().postDataJSON().session_id).toBe(recorded.session_id);
  await expect(close).toBeEnabled();
  await close.click();
  await expect(page.getByText('Session 1 · Apprentissage · Terminée')).toBeVisible();
  const dashboard = await request.get(api + '/dashboard/summary', { headers });
  expect(await dashboard.json()).toMatchObject({ sessions: 0, analyses: 0 });

  await expect(page.getByRole('progressbar', { name: 'Progression des sessions' })).toHaveAttribute('value', '1');
  // Complete the remaining partitions with synthetic measurements through the real API.
  for (let ordinal = 2; ordinal <= 7; ordinal++) {
    const next = await request.post(api + '/research/sessions', { headers });
    const { session_id: id, split } = await next.json();
    expect(split).toBe(ordinal <= 5 ? 'train' : ordinal === 6 ? 'validation' : 'test');
    const batch = await request.post(api + '/research/telemetry', { headers, data: {
      session_id: id, batch_id: randomUUID(),
      keyboard_events: Array(5).fill({ dwell_time: 80, flight_time: 100 }),
      mouse_events: Array(5).fill({ speed: 200 }),
    } });
    expect(batch.ok()).toBe(true);
    expect((await request.post(api + `/research/sessions/${id}/complete`, { headers })).ok()).toBe(true);
  }
  await page.reload();
  await expect(page.getByRole('progressbar', { name: 'Progression des sessions' })).toHaveAttribute('value', '7');
  await expect(page.getByText('Session 7 · Test · Terminée')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ouvrir la prochaine session' })).toHaveCount(0);

  const withdraw = page.getByRole('button', { name: 'Supprimer ma participation' });
  await expect(withdraw).toBeDisabled();
  await page.getByRole('checkbox', { name: /Je confirme la suppression/ }).check();
  await withdraw.click();
  await expect(page.getByRole('heading', { name: 'Information et consentement' })).toBeVisible();
  const research = await request.get(api + '/research/participation', { headers });
  expect(await research.json()).toMatchObject({ participant_id: null, sessions: [] });
  expect((await request.get(api + '/auth/me', { headers })).status()).toBe(200);
});

test('research evaluation renders only eligible aggregate metrics and distributions', async ({ page, request }) => {
  const reviewer = account();
  await register(page, reviewer);
  const python = fileURLToPath(new URL(process.platform === 'win32' ?
    '../../backend/.venv/Scripts/python.exe' : '../../backend/.venv/bin/python', import.meta.url));
  // Promote a disposable reviewer only in the runner-created database.
  execFileSync(python, ['-c', `
import os, sqlite3, sys
with sqlite3.connect(os.environ["BG_E2E_DATABASE"]) as db:
    db.execute("update users set role='admin' where username=?", (sys.argv[1],))
`, reviewer.username]);
  await login(page, reviewer);
  await page.goto('/research');
  const evaluate = page.getByRole('button', { name: 'Calculer · Validation' });
  await evaluate.click();
  await expect(page.getByText(/Données insuffisantes pour calculer/)).toBeVisible();

  for (const [i, value] of [50, 250, 1250, 6250].entries()) {
    const synthetic = account();
    expect((await request.post(api + '/auth/register', { data: synthetic })).status()).toBe(201);
    const loginResponse = await request.post(api + '/auth/login', { data: synthetic });
    const headers = { Authorization: 'Bearer ' + (await loginResponse.json()).access_token };
    expect((await request.post(api + '/research/consent', {
      headers, data: { accepted: true, version: 'BG-RESEARCH-1' },
    })).ok()).toBe(true);
    for (let ordinal = 1; ordinal <= 6; ordinal++) {
      const session = await request.post(api + '/research/sessions', { headers });
      const { session_id } = await session.json();
      const result = await request.post(api + '/research/telemetry', {
        headers, data: {
          session_id, batch_id: randomUUID(),
          keyboard_events: Array(5).fill({ dwell_time_ms: value, flight_time_ms: value }),
          mouse_events: Array(5).fill({ speed: value }),
        },
      });
      expect(result.ok(), `synthetic participant ${i + 1}, session ${ordinal}`).toBe(true);
      expect((await request.post(api + `/research/sessions/${session_id}/complete`, { headers })).ok()).toBe(true);
    }
  }
  await page.getByRole('button', { name: 'Actualiser le suivi' }).click();
  await expect(page.getByText(/Consentement courant confirmé/)).toHaveCount(4);
  await expect(page.getByText(/6 sur 7 clôturées · 1 jour/)).toHaveCount(4);
  await evaluate.click();
  await expect(page.getByText(/4 participants éligibles, 4 appariés/)).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Intra-utilisateur' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Inter-utilisateurs' })).toBeVisible();
  await expect(page.getByText('IC 95', { exact: false })).toHaveCount(3);
  await page.getByRole('button', { name: 'Calculer · Test' }).click();
  await expect(page.getByText(/Données insuffisantes pour calculer/)).toBeVisible();
});

// The demonstrated profile is never created as a real user or written as product telemetry.
test('synthetic demo replays all decision stages and is isolated from product and study', async ({ page, request }) => {
  await page.goto('/demo');
  await expect(page).toHaveURL(/\/login$/);
  const credentials = account();
  await register(page, credentials);
  await login(page, credentials);
  const headers = { Authorization: 'Bearer ' + await browserToken(page) };
  const before = await (await request.get(api + '/dashboard/summary', { headers })).json();
  const study = await (await request.get(api + '/research/participation', { headers })).json();

  await page.getByRole('link', { name: 'Démonstration' }).click();
  await expect(page.getByRole('heading', { name: 'Données synthétiques — Démonstration' })).toBeVisible();
  await expect(page.getByText('INSUFFICIENT_DATA', { exact: true })).toBeVisible();
  await expect(page.getByText('Démonstration avec données synthétiques', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Session suivante' }).click();
  await expect(page.getByText('LEARNING', { exact: true })).toBeVisible();
  for (const scenario of ['Régulier', 'Rapide']) {
    await page.getByRole('button', { name: scenario, exact: true }).click();
    await expect(page.getByText('CONSISTENT', { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Lent et irrégulier', exact: true }).click();
  await expect(page.getByText('POTENTIAL_ANOMALY', { exact: true })).toBeVisible();
  const decision = page.getByRole('table');
  const slowDecision = await decision.innerText();
  await expect(decision.getByText('Oui', { exact: true })).toHaveCount(2);
  await expect(decision.getByRole('columnheader', { name: 'Dispersion (MAD)' })).toBeVisible();
  await expect(page.locator('figure')).toHaveCount(3);
  await page.getByRole('button', { name: 'Rejouer depuis le début' }).click();
  await expect(page.getByText('INSUFFICIENT_DATA', { exact: true })).toBeVisible();
  await expect(page.getByText('Démonstration avec données synthétiques', { exact: true })).toBeVisible();
  await expect(page.getByText('LEARNING', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('button', { name: 'Lent et irrégulier', exact: true }).click();
  expect(await decision.innerText()).toBe(slowDecision);

  expect(await (await request.get(api + '/dashboard/summary', { headers })).json()).toEqual(before);
  expect(await (await request.get(api + '/research/participation', { headers })).json()).toEqual(study);
});

test('ML comparison keeps human metrics unavailable and displays the synthetic partitions', async ({ page, request }) => {
  await page.goto('/model-comparison');
  await expect(page).toHaveURL(/\/login$/);
  const credentials = account();
  await register(page, credentials);
  await login(page, credentials);
  const headers = { Authorization: 'Bearer ' + await browserToken(page) };
  const dashboard = await (await request.get(api + '/dashboard/summary', { headers })).json();
  const study = await (await request.get(api + '/research/participation', { headers })).json();

  await page.getByRole('link', { name: 'Comparaison des modèles' }).click();
  await expect(page.getByRole('heading', { name: 'Comparaison des modèles' })).toBeVisible();
  await expect(page.getByText('INSUFFICIENT_TRAINING_DATA', { exact: true })).toBeVisible();
  await expect(page.getByText('Démonstration avec données synthétiques', { exact: true })).toBeVisible();
  await expect(page.getByText(/Les métriques humaines sont indisponibles/)).toBeVisible();
  await expect(page.getByText(/48 sessions d’apprentissage communes · 24 essais par classe/)).toBeVisible();
  await expect(page.getByText('Matrice de confusion', { exact: true })).toHaveCount(2);
  await expect(page.locator('figure')).toHaveCount(2);
  await page.getByLabel('Observation synthétique').selectOption({ index: 1 });
  await expect(page.getByLabel('Observation synthétique')).toHaveValue('1');
  await page.getByRole('button', { name: 'Validation synthétique' }).click();
  await expect(page.getByText(/20 essais par classe/)).toBeVisible();
  await expect(page.getByLabel('Observation synthétique')).toHaveValue('0');

  expect(await (await request.get(api + '/dashboard/summary', { headers })).json()).toEqual(dashboard);
  expect(await (await request.get(api + '/research/participation', { headers })).json()).toEqual(study);
});
