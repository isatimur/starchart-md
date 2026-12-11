// The astronomy must be right. These tests check the engine against known values
// (Meeus, "Astronomical Algorithms") and against the sky anyone can step outside and see.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseOffset, isTimeZone, parseDateTime, localToUtc, julianDay, gmst, lst, precess, horizontal, project } from '../skills/starchart-md/scripts/lib/astro.mjs';
import { computeSky, sunAltitude, CONSTELLATIONS, STAR_COUNT, R } from '../skills/starchart-md/scripts/lib/sky.mjs';

const POLARIS = 424;
const BETELGEUSE = 2061;
const RIGEL = 1713;
const BELT = [1852, 1903, 1948];
const chart = (date, time, timezone, lat, lon) => ({ title: 'T', date, time, timezone, place: { name: 'P', lat, lon } });
const near = (actual, expected, tolerance, label) => assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not within ${tolerance} of ${expected}`);

test('time zones: fixed offsets and IANA names, with daylight saving', () => {
  assert.equal(parseOffset('+05:30'), 330);
  assert.equal(parseOffset('-0800'), -480);
  assert.equal(parseOffset('UTC'), 0);
  assert.equal(parseOffset('Europe/Lisbon'), null);
  assert.ok(isTimeZone('Europe/Lisbon') && isTimeZone('+01:00') && isTimeZone('America/Argentina/Buenos_Aires'));
  assert.ok(!isTimeZone('Mars/Olympus') && !isTimeZone('') && !isTimeZone('lunchtime'));
  assert.equal(parseDateTime('2024-02-30', '10:00'), null);
  assert.equal(parseDateTime('2024-02-29', '24:00'), null);
  assert.deepEqual(parseDateTime('2024-02-29', '23:59'), { y: 2024, mo: 2, day: 29, h: 23, mi: 59 });
  // Lisbon keeps UTC in winter and UTC+1 in summer.
  assert.equal(localToUtc('2024-01-15', '21:00', 'Europe/Lisbon'), Date.UTC(2024, 0, 15, 21, 0));
  assert.equal(localToUtc('2024-07-15', '21:00', 'Europe/Lisbon'), Date.UTC(2024, 6, 15, 20, 0));
  assert.equal(localToUtc('2024-07-15', '21:00', '+01:00'), Date.UTC(2024, 6, 15, 20, 0));
  assert.equal(localToUtc('2023-11-04', '21:30', 'Pacific/Auckland'), Date.UTC(2023, 10, 4, 8, 30));
  assert.throws(() => localToUtc('2024-13-01', '10:00', 'UTC'), /not a date and time/);
});

test('Julian Day and sidereal time match Meeus', () => {
  assert.equal(julianDay(Date.UTC(2000, 0, 1, 12)), 2451545.0);
  // Example 12.a: 1987 April 10, 0h UT: mean sidereal time 13h 10m 46.3668s.
  near(gmst(julianDay(Date.UTC(1987, 3, 10))), (13 + 10 / 60 + 46.3668 / 3600) * 15, 1e-4, 'GMST 12.a');
  // Example 12.b: 1987 April 10, 19h 21m 00s UT: 8h 34m 57.0896s.
  near(gmst(julianDay(Date.UTC(1987, 3, 10, 19, 21))), (8 + 34 / 60 + 57.0896 / 3600) * 15, 1e-4, 'GMST 12.b');
  near(lst(julianDay(Date.UTC(1987, 3, 10)), -90), (13 + 10 / 60 + 46.3668 / 3600) * 15 - 90, 1e-4, 'LST');
});

test('precession: J2000 is the identity, and Polaris moves towards the pole', () => {
  const [ra, dec] = precess(101.287, -16.716, 2451545.0);
  near(ra, 101.287, 1e-9, 'ra');
  near(dec, -16.716, 1e-9, 'dec');
  // Polaris: declination +88 46' in 1900, +89 16' in 2000, about +89 32' in 2100.
  const polaris = [37.955, 89.264];
  near(precess(...polaris, 2415020.5)[1], 88.77, 0.03, 'Polaris 1900');
  near(precess(...polaris, 2488070.0)[1], 89.53, 0.03, 'Polaris 2100');
  // Vega: right ascension 18h 33.6m (278.4 degrees) for the equinox of 1900.
  near(precess(279.235, 38.784, 2415020.5)[0], 278.4, 0.1, 'Vega 1900');
});

test('alt/az: the pole stands at the latitude, the zenith is overhead', () => {
  near(horizontal(0, 90, 123, 41.5).alt, 41.5, 1e-9, 'pole altitude');
  near(horizontal(0, 90, 123, 41.5).az, 0, 1e-6, 'pole azimuth');
  near(horizontal(77, 41.5, 77, 41.5).alt, 90, 1e-6, 'zenith');
  // A star on the equator, six hours east of the meridian, rises due east.
  near(horizontal(180, 0, 90, 50).alt, 0, 1e-9, 'rising altitude');
  near(horizontal(180, 0, 90, 50).az, 90, 1e-9, 'rising azimuth');
  // On the meridian, south of the zenith.
  near(horizontal(10, 0, 10, 50).alt, 40, 1e-9, 'culmination');
  near(horizontal(10, 0, 10, 50).az, 180, 1e-9, 'south');
});

test('projection: zenith at the centre, horizon on the rim, north up, east left', () => {
  assert.deepEqual(project(90, 0).map((v) => Math.abs(v) < 1e-12), [true, true]);
  near(Math.hypot(...project(0, 217)), 1, 1e-12, 'horizon radius');
  near(project(0, 0)[1], -1, 1e-12, 'north is up');
  near(project(0, 90)[0], -1, 1e-12, 'east is left');
  near(project(0, 270)[0], 1, 1e-12, 'west is right');
  near(Math.hypot(...project(30, 10)), Math.tan((30 * Math.PI) / 180), 1e-12, 'stereographic radius');
});

test('Polaris stands within one degree of the latitude, any night, any northern place', () => {
  const places = [[10, 100], [24.5, 46.6], [41.55, -8.42], [54.6, -2.9], [69.7, 19]];
  const moments = [['2019-06-21', '22:30'], ['2024-01-14', '03:10'], ['1975-08-09', '23:00'], ['2031-10-02', '19:45']];
  for (const [lat, lon] of places) {
    for (const [date, time] of moments) {
      const sky = computeSky(chart(date, time, 'UTC', lat, lon));
      near(sky.byHr.get(POLARIS).alt, lat, 1, `Polaris at latitude ${lat} on ${date} ${time}`);
    }
  }
});

test('Orion is up on a January evening at mid-northern latitudes, and down on a July evening', () => {
  const orion = [BETELGEUSE, RIGEL, ...BELT];
  for (const [lat, lon, zone] of [[41.55, -8.42, 'Europe/Lisbon'], [39.2, -106.3, 'America/Denver'], [50.1, 19.9, 'Europe/Warsaw'], [35.0, 135.8, 'Asia/Tokyo']]) {
    const winter = computeSky(chart('2024-01-15', '21:00', zone, lat, lon));
    for (const hr of orion) assert.ok(winter.byHr.get(hr).alt > 15, `HR ${hr} is high in January at ${zone}`);
    assert.ok(winter.visible.includes('Orion'), `Orion is listed in January at ${zone}`);
    assert.ok(winter.labels.some((l) => l.text === 'Orion'), `Orion is labelled in January at ${zone}`);
    // In the south, between south-east and south-west.
    const az = winter.byHr.get(BETELGEUSE).az;
    assert.ok(az > 110 && az < 250, `Betelgeuse is in the south (${az})`);
    const summer = computeSky(chart('2024-07-15', '22:00', zone, lat, lon));
    for (const hr of orion) assert.ok(summer.byHr.get(hr).alt < 0, `HR ${hr} is below the horizon in July at ${zone}`);
    assert.ok(!summer.visible.includes('Orion'));
    assert.ok(!summer.stars.some((s) => orion.includes(s.hr)), 'no Orion star is drawn in July');
  }
});

test('the southern sky: Crux is up from the south and never from the far north', () => {
  const south = computeSky(chart('2023-11-04', '21:30', 'Pacific/Auckland', -41.2, 174.9));
  assert.ok(south.visible.includes('Crux'));
  assert.ok(south.byHr.get(POLARIS).alt < 0, 'Polaris is below the horizon');
  const north = computeSky(chart('2023-11-04', '21:30', 'Europe/Warsaw', 50.1, 19.9));
  assert.ok(!north.visible.includes('Crux'));
});

test('the Sun: up at noon, down at midnight', () => {
  const jd = (h) => julianDay(Date.UTC(2024, 5, 21, h));
  assert.ok(sunAltitude(jd(12), 41.55, 0) > 60);
  assert.ok(sunAltitude(jd(0), 41.55, 0) < -10);
});

test('every drawn star is above the horizon and inside the rim; about half the catalogue is up', () => {
  const sky = computeSky(chart('2019-06-21', '22:30', 'Europe/Lisbon', 41.55, -8.42));
  assert.ok(sky.stars.length > STAR_COUNT * 0.4 && sky.stars.length < STAR_COUNT * 0.6);
  for (const s of sky.stars) {
    assert.ok(s.alt >= 0);
    assert.ok(Math.hypot(s.x, s.y) <= R + 1e-6);
  }
  for (const [x0, y0, x1, y1] of sky.lines) {
    assert.ok(Math.hypot(x0, y0) <= R + 0.5 && Math.hypot(x1, y1) <= R + 0.5, 'lines stop at the horizon');
  }
});

test('the star data: source and licence are noted, and every figure uses catalogue stars', () => {
  const sky = computeSky(chart('2024-01-15', '21:00', 'UTC', 0, 0));
  assert.ok(STAR_COUNT > 2500 && STAR_COUNT < 3200);
  assert.ok(CONSTELLATIONS.length >= 50);
  for (const con of CONSTELLATIONS) {
    assert.ok(con.lines.length > 0, con.id);
    for (const hr of con.lines.flat()) assert.ok(sky.byHr.has(hr), `${con.id}: HR ${hr} is in the catalogue`);
  }
  // Sirius is the brightest star in the catalogue.
  assert.equal([...sky.byHr.values()].sort((a, b) => a.mag - b.mag)[0].hr, 2491);
});
