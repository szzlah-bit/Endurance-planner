/**
 * Garmin-koppeling voor Endurance Coach, als Cloudflare Worker.
 *
 * Waarom: de persoonlijke Garmin-sleutel mag nooit in een openbare website staan. Deze worker bewaart hem
 * als geheim, controleert dat jij bent ingelogd in de app, en geeft alleen de velden door die de app nodig heeft
 * (geen locaties). De sleutel is alleen voor je eigen gegevens; andere gebruikers lezen een CSV-bestand in.
 *
 * Instellingen (zie LEESMIJ.md): GARMIN_API_KEY (geheim), OWNER_EMAIL, FIREBASE_PROJECT_ID, ALLOWED_ORIGIN.
 */
const GARMIN = 'https://personal.connectapi.garmin.com';
const GOOGLE_KEYS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const PAGE = 99, MAX_PAGES = 10, MAX_DAYS = 370;
let garminToken = null;

const decode = part => Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json = part => JSON.parse(new TextDecoder().decode(decode(part)));

export async function verifyUser(token, env, fetcher = fetch, now = Date.now() / 1000) {
  const [h, p, s] = String(token).split('.');
  if (!h || !p || !s) return null;
  try {
    const header = json(h), user = json(p);
    if (header.alg !== 'RS256') return null;
    if (user.aud !== env.FIREBASE_PROJECT_ID || user.iss !== `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`) return null;
    if (!user.sub || !(user.exp > now) || !(user.iat <= now + 300)) return null;
    const {keys} = await (await fetcher(GOOGLE_KEYS)).json();
    const jwk = keys.find(k => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decode(s), new TextEncoder().encode(`${h}.${p}`)) ? user : null;
  } catch { return null; }
}

async function getToken(env, fetcher, fresh = false) {
  if (!fresh && garminToken?.until > Date.now()) return garminToken.value;
  const reply = await fetcher(`${GARMIN}/personalapitoken-service/personal-api/personal-api-key/token`, {method: 'POST', headers: {Authorization: `ApiKey ${env.GARMIN_API_KEY}`}});
  if (!reply.ok) throw Error('Garmin accepteert de sleutel niet. Maak een nieuwe sleutel als hij verlopen is.');
  const text = (await reply.text()).trim();
  let value = text.replace(/^"|"$/g, '');
  if (text.startsWith('{')) { const o = JSON.parse(text); value = o.access_token || o.accessToken || o.token; }
  garminToken = {value, until: Date.now() + 12 * 3600e3};
  return value;
}

export async function handle(request, env, fetcher = fetch) {
  const origin = request.headers.get('Origin') || '';
  const headers = {'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Allow-Methods': 'GET', Vary: 'Origin', 'Cache-Control': 'no-store'};
  const answer = (status, body) => new Response(JSON.stringify(body), {status, headers: {...headers, 'Content-Type': 'application/json'}});
  if (origin !== env.ALLOWED_ORIGIN) return answer(403, {error: 'Deze website mag de koppeling niet gebruiken.'});
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
  if (request.method !== 'GET') return answer(405, {error: 'Niet toegestaan.'});

  const user = await verifyUser((request.headers.get('Authorization') || '').replace(/^Bearer /, ''), env, fetcher);
  if (!user) return answer(401, {error: 'Log opnieuw in.'});
  // Alleen een bevestigd adres telt: anders kan iemand zich met jouw adres registreren.
  if (!user.email_verified || String(user.email).toLowerCase() !== String(env.OWNER_EMAIL).toLowerCase())
    return answer(403, {error: 'De koppeling is alleen voor de eigenaar, met een bevestigd e-mailadres.'});

  const url = new URL(request.url), from = url.searchParams.get('from'), to = url.searchParams.get('to');
  const days = (Date.parse(to) - Date.parse(from)) / 864e5;
  if (![from, to].every(d => /^\d{4}-\d{2}-\d{2}$/.test(d || '')) || !(days >= 0 && days <= MAX_DAYS)) return answer(400, {error: 'Kies een periode van hooguit een jaar.'});

  try {
    const list = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const query = new URLSearchParams({startDate: from, endDate: to, start: page * PAGE, limit: PAGE});
      const get = async fresh => fetcher(`${GARMIN}/activitylist-service/activities/search/activities?${query}`, {headers: {Authorization: `Bearer ${await getToken(env, fetcher, fresh)}`}});
      let reply = await get(false);
      if (reply.status === 401) reply = await get(true);
      if (reply.status === 429) return answer(429, {error: 'Garmin vraagt om even te wachten. Probeer het over een paar minuten opnieuw.'});
      if (!reply.ok) return answer(502, {error: `Garmin gaf een fout (${reply.status}).`});
      const items = await reply.json();
      list.push(...items.map(a => ({start: a.startTimeLocal, type: a.activityType?.typeKey, name: a.activityName, meters: a.distance, seconds: a.duration, hr: a.averageHR})));
      if (items.length < PAGE) return answer(200, {activities: list, complete: true});
    }
    return answer(200, {activities: list, complete: false});
  } catch (error) {
    return answer(502, {error: error.message});
  }
}

export default {fetch: (request, env) => handle(request, env)};
