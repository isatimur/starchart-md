// Positional astronomy for a naked-eye chart. Angles are degrees unless a name says otherwise.
// Formulas: Jean Meeus, "Astronomical Algorithms" (2nd ed.), chapters 7, 12, 13, 21.
// Left out on purpose, each far below what the eye sees on a printed chart:
// nutation, aberration, refraction and proper motion.

const RAD = Math.PI / 180;
const J2000 = 2451545.0;
const mod360 = (x) => ((x % 360) + 360) % 360;

/** Minutes east of UTC for "+05:30", "-0800", "UTC" or "Z". Null when the text is not a fixed offset. */
export function parseOffset(zone) {
  const z = String(zone ?? '').trim();
  if (/^(UTC|GMT|Z)$/i.test(z)) return 0;
  const m = /^(?:UTC|GMT)?([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(z);
  if (!m) return null;
  const h = Number(m[2]);
  const min = Number(m[3] || 0);
  if (h > 14 || min > 59) return null;
  return (m[1] === '-' ? -1 : 1) * (h * 60 + min);
}

function zoneFormat(zone) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
}

/** True when the text is a fixed offset or an IANA zone name this Node knows. */
export function isTimeZone(zone) {
  if (typeof zone !== 'string' || !zone.trim()) return false;
  if (parseOffset(zone) !== null) return true;
  // Intl also takes bare offsets and odd legacy forms; ask for a real zone name.
  if (!/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)+$/.test(zone.trim())) return false;
  try {
    zoneFormat(zone.trim());
    return true;
  } catch {
    return false;
  }
}

/** Minutes east of UTC that an IANA zone keeps at one instant. */
function ianaOffsetMinutes(zone, utcMs) {
  const parts = Object.fromEntries(zoneFormat(zone).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
  const d = new Date(0);
  d.setUTCFullYear(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  d.setUTCHours(Number(parts.hour), Number(parts.minute), Number(parts.second), 0);
  return Math.round((d.getTime() - Math.floor(utcMs / 1000) * 1000) / 60000);
}

/** Split "YYYY-MM-DD" and "HH:MM"; null when either is not a real date or time. */
export function parseDateTime(date, time) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date ?? ''));
  const t = /^(\d{2}):(\d{2})$/.exec(String(time ?? ''));
  if (!d || !t) return null;
  const [y, mo, day, h, mi] = [d[1], d[2], d[3], t[1], t[2]].map(Number);
  if (mo < 1 || mo > 12 || h > 23 || mi > 59) return null;
  const probe = new Date(0);
  probe.setUTCFullYear(y, mo - 1, day);
  if (probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== day) return null;
  return { y, mo, day, h, mi };
}

/** The UTC instant (milliseconds) of a local civil date and time in a time zone. */
export function localToUtc(date, time, zone) {
  const p = parseDateTime(date, time);
  if (!p) throw new Error(`"${date} ${time}" is not a date and time; use YYYY-MM-DD and HH:MM`);
  const local = new Date(0);
  local.setUTCFullYear(p.y, p.mo - 1, p.day);
  local.setUTCHours(p.h, p.mi, 0, 0);
  const asUtc = local.getTime();
  const fixed = parseOffset(zone);
  if (fixed !== null) return asUtc - fixed * 60000;
  if (!isTimeZone(zone)) throw new Error(`"${zone}" is not a time zone; use a name such as "Europe/Lisbon" or an offset such as "+01:00"`);
  // Two passes settle the offset on both sides of a daylight-saving change.
  const first = asUtc - ianaOffsetMinutes(zone.trim(), asUtc) * 60000;
  return asUtc - ianaOffsetMinutes(zone.trim(), first) * 60000;
}

/** Julian Day of a UTC instant in milliseconds. */
export function julianDay(utcMs) {
  return utcMs / 86400000 + 2440587.5;
}

/** Greenwich mean sidereal time, in degrees (Meeus 12.4). */
export function gmst(jd) {
  const d = jd - J2000;
  const t = d / 36525;
  return mod360(280.46061837 + 360.98564736629 * d + 0.000387933 * t * t - (t * t * t) / 38710000);
}

/** Local mean sidereal time, in degrees. Longitude is positive east of Greenwich. */
export function lst(jd, lonEast) {
  return mod360(gmst(jd) + lonEast);
}

/**
 * Precession from J2000 to the equinox of a date (Meeus 21.2 to 21.4, IAU 1976).
 * Returns a function (ra, dec) -> [ra, dec] so a whole catalogue shares one set of angles.
 */
export function precessor(jd) {
  const t = (jd - J2000) / 36525;
  const zeta = ((2306.2181 * t + 0.30188 * t * t + 0.017998 * t * t * t) / 3600) * RAD;
  const z = ((2306.2181 * t + 1.09468 * t * t + 0.018203 * t * t * t) / 3600) * RAD;
  const theta = ((2004.3109 * t - 0.42665 * t * t - 0.041833 * t * t * t) / 3600) * RAD;
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  return (ra, dec) => {
    const a = ra * RAD + zeta;
    const cd = Math.cos(dec * RAD);
    const sd = Math.sin(dec * RAD);
    const A = cd * Math.sin(a);
    const B = ct * cd * Math.cos(a) - st * sd;
    const C = st * cd * Math.cos(a) + ct * sd;
    return [mod360((Math.atan2(A, B) + z) / RAD), Math.asin(Math.max(-1, Math.min(1, C))) / RAD];
  };
}

/** Precess one position from J2000 to a date. */
export function precess(ra, dec, jd) {
  return precessor(jd)(ra, dec);
}

/**
 * Altitude and azimuth of an equatorial position (of date) for an observer.
 * Azimuth runs from north (0) through east (90). Returns { alt, az }.
 */
export function horizontal(ra, dec, lstDeg, lat) {
  const H = (lstDeg - ra) * RAD;
  const d = dec * RAD;
  const p = lat * RAD;
  const sinAlt = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD;
  const az = mod360(Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(H) * Math.sin(p)) / RAD);
  return { alt, az };
}

/**
 * Stereographic projection of the sky seen from below: zenith at the centre,
 * horizon on the unit circle, north up, east to the left (as when you hold the chart overhead).
 * Returns [x, y] with y pointing down the page.
 */
export function project(alt, az) {
  const r = Math.tan(((90 - alt) / 2) * RAD);
  return [-r * Math.sin(az * RAD), -r * Math.cos(az * RAD)];
}
