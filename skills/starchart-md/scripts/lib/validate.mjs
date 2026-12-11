// Validate a chart document. Zero dependencies: this mirrors schema/starchart-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { charCount } from './text.mjs';
import { parseDateTime, isTimeZone, localToUtc, julianDay } from './astro.mjs';
import { sunAltitude } from './sky.mjs';
import { GRATICULES } from './chart.mjs';

export const LIMITS = { title: 80, dedication: 160, dateLabel: 60 };
export const PLACE_NAME_LIMIT = 80;
export const REQUIRED = ['title', 'date', 'time', 'timezone', 'place'];
export const PLACE_REQUIRED = ['name', 'lat', 'lon'];
const FIELDS = ['$schema', 'title', 'dedication', 'date', 'time', 'timezone', 'place', 'dateLabel', 'graticule', 'lines', 'milkyWay', 'names', 'starNames', 'theme', 'paper', 'lang'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of ['title', 'date', 'time', 'timezone']) {
    if (typeof doc[key] !== 'string' || doc[key].trim() === '') errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of ['$schema', 'dedication', 'dateLabel', 'theme', 'paper', 'lang', 'graticule']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const key of ['lines', 'milkyWay', 'names', 'starNames']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'boolean') errors.push(`"${key}" must be true or false`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) {
      errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
    }
  }

  const when = typeof doc.date === 'string' && typeof doc.time === 'string' && doc.date.trim() && doc.time.trim();
  let timeOk = false;
  if (when) {
    const p = parseDateTime(doc.date, doc.time);
    if (!p) errors.push(`"date" and "time" are "${doc.date}" and "${doc.time}"; use a real date as YYYY-MM-DD and a 24-hour time as HH:MM`);
    else if (p.y < 1600 || p.y > 2400) errors.push(`"date" is in the year ${p.y}; the chart is accurate from 1600 to 2400`);
    else timeOk = true;
  }
  let zoneOk = false;
  if (typeof doc.timezone === 'string' && doc.timezone.trim()) {
    if (!isTimeZone(doc.timezone)) errors.push(`"timezone" is "${doc.timezone}"; use a zone name such as "Europe/Lisbon" or an offset such as "+01:00"`);
    else zoneOk = true;
  }

  const place = doc.place;
  let placeOk = false;
  if (!place || typeof place !== 'object' || Array.isArray(place)) {
    errors.push('"place" is required: an object with "name", "lat" and "lon"');
  } else {
    const before = errors.length;
    for (const key of Object.keys(place)) {
      if (!PLACE_REQUIRED.includes(key)) errors.push(`unknown field "place.${key}" (allowed: ${PLACE_REQUIRED.join(', ')})`);
    }
    if (typeof place.name !== 'string' || place.name.trim() === '') errors.push('"place.name" is required and must be non-empty text');
    else if (charCount(place.name) > PLACE_NAME_LIMIT) errors.push(`"place.name" has ${charCount(place.name)} characters; the limit is ${PLACE_NAME_LIMIT}`);
    if (!isNumber(place.lat) || place.lat < -90 || place.lat > 90) errors.push('"place.lat" must be a number from -90 (south pole) to 90 (north pole)');
    if (!isNumber(place.lon) || place.lon < -180 || place.lon > 180) errors.push('"place.lon" must be a number from -180 to 180; east of Greenwich is positive');
    placeOk = errors.length === before;
  }

  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) {
    errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  }
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) {
    errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  }
  if (typeof doc.graticule === 'string' && !GRATICULES.includes(doc.graticule)) {
    errors.push(`"graticule" is "${doc.graticule}"; use one of: ${GRATICULES.join(', ')}`);
  }
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) {
    errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  }

  if (timeOk && zoneOk && placeOk) {
    const alt = sunAltitude(julianDay(localToUtc(doc.date, doc.time, doc.timezone)), place.lat, place.lon);
    if (alt > 0) warnings.push(`the Sun is up at this time and place (about ${Math.round(alt)} degrees high). The chart shows the stars behind the daylight; check the time and the time zone.`);
    else if (alt > -12) warnings.push('this moment is in twilight: the brightest stars are out, the faint ones are not yet. The chart shows the full sky.');
  }
  return { errors, warnings };
}
