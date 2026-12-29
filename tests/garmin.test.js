import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGarminCsv, selectActivities, matchActivities, fromGarminApi, sportOf, number, weeklyRunKm} from '../js/modules/garmin-data.js';
import {handle} from '../garmin-koppeling/worker.js';
import {shift} from '../js/core/utils.js';

const CSV = `\uFEFFActivity Type,Date,Favorite,Title,Distance,Calories,Time,Avg HR,Max HR
Running,2026-12-20 09:12:33,false,"Utrecht, lange loop","15.20","1,020","01:35:10","142","165"
Lap Swimming,2026-12-18 19:00:00,false,"Zwemmen","1,500","300","00:38:04","--","--"
Road Cycling,2026-12-15 10:00:00,false,"Rondje ""Heuvelrug""","42.50","900","01:40:00","130","160"
Strength Training,2026-12-14 18:00:00,false,"Kracht","0.00","150","00:30:00.5","101","130"
Totaal,--,,,,,,,`;

test('leest een Engelse export', () => {
  const {list, skipped} = parseGarminCsv(CSV);
  assert.equal(skipped, 1);
  assert.deepEqual(list.map(a => [a.kind, a.date, a.km, a.minutes, a.hr]), [['run', '2026-12-20', 15.2, 95, 142], ['swim', '2026-12-18', 1.5, 38, null], ['bike', '2026-12-15', 42.5, 100, 130], ['strength', '2026-12-14', null, 30, 101]]);
  assert.equal(list[0].title, 'Utrecht, lange loop');
  assert.equal(list[2].title, 'Rondje "Heuvelrug"');
});
test('leest een Nederlandse export met puntkomma', () => {
  const {list} = parseGarminCsv('Activiteittype;Datum;Favoriet;Titel;Afstand;Tijd;Gem. HS\nHardlopen;2026-12-20 09:12:33;false;Rondje;10,52;00:58:00;150');
  assert.deepEqual([list[0].kind, list[0].km, list[0].hr], ['run', 10.52, 150]);
});
test('weigert een ander bestand', () => assert.throws(() => parseGarminCsv('a,b\n1,2'), /geen export/));
test('getallen en sporten', () => {
  assert.deepEqual(['10,52', '1.500', '1,500.25', '--'].map(number), [10.52, 1500, 1500.25, null]);
  assert.deepEqual(['Wandelen', 'trail_running', 'Loopband', 'indoor_cycling', 'Tennis', 'multi_sport'].map(sportOf), ['recovery', 'run', 'run', 'bike', 'other', 'brick']);
});
test('periode, sport en koppelen', () => {
  const {list} = parseGarminCsv(CSV);
  assert.equal(selectActivities(list, {from: '2026-12-15', to: '2026-12-18'}).length, 2);
  assert.equal(selectActivities(list, {from: '2026-01-01', to: '2026-12-31', kind: 'run'}).length, 1);
  const sessions = [{id: 'p1', date: '2026-12-20', kind: 'run', title: 'Lange duurloop'}, {id: 'p2', date: '2026-12-15', kind: 'run', title: 'x'}];
  const m = matchActivities(list, sessions);
  assert.deepEqual(m.map(a => a.status), ['planned', 'new', 'new', 'new']);
  sessions[0].actual = {garminId: list[0].id};
  assert.equal(matchActivities(list, sessions)[0].status, 'known');
});
test('zelfde activiteit via bestand en koppeling is hetzelfde', () => {
  const [a] = fromGarminApi([{start: '2026-12-20 09:12:33', type: 'running', name: 'x', meters: 15200, seconds: 5710, hr: 142}]);
  assert.equal(a.id, parseGarminCsv(CSV).list[0].id);
});
test('gemiddelde per week', () => {
  const s = [1, 8, 15, 22].map(n => ({date: shift('2026-12-28', -n), kind: 'run', actual: {km: 20}}));
  assert.equal(weeklyRunKm(s, '2026-12-28', shift), 20);
  assert.equal(weeklyRunKm(s.slice(1), '2026-12-28', shift), null);
});

// De koppeling met een nagemaakte Google-sleutel en Garmin-server
const env = {GARMIN_API_KEY: 'geheim', OWNER_EMAIL: 'ik@example.com', FIREBASE_PROJECT_ID: 'proj', ALLOWED_ORIGIN: 'https://app.example'};
const pair = await crypto.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
const jwk = {...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'k1'};
const b64 = x => Buffer.from(x).toString('base64url');
async function token(claims = {}) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64(JSON.stringify({alg: 'RS256', kid: 'k1'}))}.${b64(JSON.stringify({aud: 'proj', iss: 'https://securetoken.google.com/proj', sub: 'u', iat: now, exp: now + 3600, email: 'ik@example.com', email_verified: true, ...claims}))}`;
  return `${body}.${b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(body)))}`;
}
const calls = [];
const server = async (url, options = {}) => {
  calls.push({url, auth: options.headers?.Authorization});
  if (url.includes('googleapis')) return Response.json({keys: [jwk]});
  if (url.endsWith('/token')) return new Response('garmin-token');
  const start = Number(new URL(url).searchParams.get('start'));
  return Response.json(Array.from({length: start ? 5 : 99}, () => ({startTimeLocal: '2026-12-20 09:12:33', activityType: {typeKey: 'running'}, activityName: 'Loop', distance: 1000, duration: 300, averageHR: 140, startLatitude: 52.1})));
};
const ask = async (t, {origin = env.ALLOWED_ORIGIN, query = 'from=2026-12-01&to=2026-12-31'} = {}) => handle(new Request(`https://w.example/?${query}`, {headers: {Origin: origin, Authorization: `Bearer ${t}`}}), env, server);

test('koppeling: eigenaar krijgt alle pagina\'s zonder locatie of sleutel', async () => {
  const reply = await ask(await token()), text = await reply.text();
  assert.equal(reply.status, 200);
  assert.equal(JSON.parse(text).activities.length, 104);
  assert.ok(!/52\.1|geheim|garmin-token/.test(text));
  assert.ok(calls.some(c => c.auth === 'ApiKey geheim' && c.url.endsWith('/token')));
});
test('koppeling: weigert anderen', async () => {
  assert.equal((await ask('x.y.z')).status, 401);
  assert.equal((await ask(await token({exp: 1}))).status, 401);
  assert.equal((await ask(await token({aud: 'ander'}))).status, 401);
  const [h, , s] = (await token()).split('.');
  assert.equal((await ask(`${h}.${b64(JSON.stringify({email: 'ik@example.com'}))}.${s}`)).status, 401);
  assert.equal((await ask(await token({email: 'ander@example.com'}))).status, 403);
  assert.equal((await ask(await token({email_verified: false}))).status, 403);
  assert.equal((await ask(await token(), {origin: 'https://kwaad.example'})).status, 403);
  assert.equal((await ask(await token(), {query: 'from=2020-01-01&to=2026-12-31'})).status, 400);
});
