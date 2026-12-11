// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/starchart-md/scripts/starchart-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'starchart-md.mjs');
const ENGINE = path.join(root, 'skills', 'starchart-md', 'scripts', 'starchart-md.mjs');
const example = path.join(root, 'examples', 'night-we-met.json');
const GOOD = { title: 'T', date: '2019-06-21', time: '23:30', timezone: 'UTC', place: { name: 'P', lat: 41.55, lon: -8.42 } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'starchart-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.ok(list.length === 5 && list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { ...GOOD, title: '', theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(GOOD))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('render writes the HTML file; theme and paper flags apply', () => {
  const out = path.join(tmp, 'out', 'chart.html');
  const r = run(['render', example, '--theme', 'midnight', '--paper', 'letter', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme midnight, paper US Letter/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="sc-poster theme-midnight paper-letter"/);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
});

test('render defaults the output next to the input file', () => {
  const input = write('note.json', GOOD);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'note.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders three themes by default, or the chosen ones', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 theme previews \(observatory, midnight, blueprint\)/);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
  assert.equal(run(['preview', example, '--themes', 'almanac,gallery', '--out', out]).status, 0);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
});

test('warnings go to stderr and do not fail the command', () => {
  const r = run(['validate', write('noon.json', { ...GOOD, time: '13:00' })]);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /warning: the Sun is up/);
});

test('info lists what is above the horizon', () => {
  const r = run(['info', example]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Vila Serena, Portugal, 2019-06-21 22:30 \(Europe\/Lisbon\)/);
  assert.match(r.stdout, /constellations in view \(\d+\): .*Ursa Major/);
  const facts = JSON.parse(run(['info', example, '--json']).stdout);
  assert.ok(facts.stars > 1000 && facts.constellations.includes('Scorpius') && !facts.constellations.includes('Orion'));
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
