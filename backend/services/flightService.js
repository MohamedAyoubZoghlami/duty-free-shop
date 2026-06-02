'use strict';

/**
 * Flight verification against OACA's live feed.
 *
 * OACA (Office de l'Aviation Civile et des Aéroports — the Tunisian civil
 * aviation authority) publishes today's departures and arrivals at Tunis-
 * Carthage via the same JSON endpoint their public website calls:
 *
 *   GET https://www.oaca.nat.tn/vols/api/flight/filter
 *       ?frmmvtCod=D|A   (D = departures, A = arrivals)
 *       &frmaeropVil=-1  (-1 = all cities)
 *       &frmnumVol=      (empty = all flights, or a flight number filter)
 *       &frmairport=tunis
 *       &frmhour=0       (return flights from hour 0 onward)
 *       &frmday=DD&frmmonth=MM&frmacty=YYYY
 *
 * Returns an array of records shaped like:
 *   { numVol, compagnie, aeroport, direction, heure, commentaire }
 *
 * No auth, no CORS preflight that succeeds — must be called server-side.
 * Response is small (~1–2 KB), so we cache the full day's list per direction
 * with a short TTL and validate the user-entered flight number against it.
 */

const OACA_BASE = 'https://www.oaca.nat.tn/vols/api/flight/filter';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const FETCH_TIMEOUT_MS = 5000;

const cache = new Map(); // key: `${direction}-${YYYY-MM-DD}` → { fetchedAt, flights }

const pad = (n) => String(n).padStart(2, '0');
const normalize = (s) => String(s || '').replace(/\s+/g, '').toUpperCase();

async function fetchWithTimeout(url, ms) {
  // Node 18+ has global fetch + AbortController.
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 TunisCarthageDutyFree/1.0',
      },
    });
    return res;
  } finally {
    clearTimeout(t);
  }
}

/**
 * Load today's departures or arrivals for TUN. Cached for 5 minutes.
 * Returns [] on network / parse error — callers must treat the absence of
 * a match as inconclusive, not as proof the flight does not exist.
 */
async function listFlights({ direction = 'D', date = new Date() } = {}) {
  const dirCode = direction === 'arrival' || direction === 'A' ? 'A' : 'D';
  const dayKey = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const key = `${dirCode}-${dayKey}`;

  const cached = cache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.flights;
  }

  const params = new URLSearchParams({
    frmmvtCod: dirCode,
    frmaeropVil: '-1',
    frmnumVol: '',
    frmairport: 'tunis',
    frmhour: '0',
    frmday: String(date.getDate()),
    frmmonth: String(date.getMonth() + 1),
    frmacty: String(date.getFullYear()),
  });

  try {
    const res = await fetchWithTimeout(`${OACA_BASE}?${params}`, FETCH_TIMEOUT_MS);
    if (!res.ok) throw new Error(`OACA upstream ${res.status}`);
    const flights = await res.json();
    if (!Array.isArray(flights)) throw new Error('Unexpected OACA payload');
    cache.set(key, { fetchedAt: Date.now(), flights });
    return flights;
  } catch (err) {
 console.warn(`[Flight] OACA fetch failed for ${key}:`, err.message);
    // On failure, fall back to previous cached value if any (even if stale).
    return cached?.flights || [];
  }
}

/**
 * Verify that a flight number is published in OACA's schedule for the given
 * date and direction.
 *
 * Returns:
 *   { status: 'verified',   match }      — flight found, match has full record
 *   { status: 'not_found' }              — feed loaded but flight absent
 *   { status: 'unavailable' }            — OACA unreachable; caller may proceed
 *                                          with format-only validation
 */
async function verifyFlight({ flightNumber, direction = 'departure', date }) {
  const target = normalize(flightNumber);
  if (!target) return { status: 'not_found' };
  // Format gate — IATA flight numbers are 2-3 letter code + 1-4 digits.
  if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(target)) {
    return { status: 'not_found', reason: 'invalid_format' };
  }

  const when = date ? new Date(date) : new Date();
  // Build a date in local time at midnight so day/month/year are correct.
  const dayDate = new Date(when.getFullYear(), when.getMonth(), when.getDate());

  const flights = await listFlights({ direction, date: dayDate });
  if (!flights || flights.length === 0) {
    return { status: 'unavailable' };
  }
  const match = flights.find((f) => normalize(f.numVol) === target);
  if (!match) return { status: 'not_found' };
  return {
    status: 'verified',
    match: {
      flightNumber: normalize(match.numVol),
      airline: (match.compagnie || '').trim(),
      direction: match.direction,
      time: match.heure,
      comment: match.commentaire,
    },
  };
}

module.exports = { listFlights, verifyFlight };
