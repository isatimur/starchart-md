// Repository checks inside `npm test`: manifests, versions, layout, the skill,
// site links and npm pack contents. The same checks run as `npm run check`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRepo } from 'skill-kit';

test('the repo check (skill-kit) finds no problems', () => {
  const { problems } = checkRepo({ log: () => {} });
  assert.deepEqual(problems, []);
});

test('SKILL.md front matter is plain YAML: no ": " inside the description', async () => {
  const fs = await import('node:fs');
  const text = fs.readFileSync(new URL('../skills/starchart-md/SKILL.md', import.meta.url), 'utf8');
  const description = text.split('---')[1].split('\n').find((l) => l.startsWith('description:'));
  assert.ok(description && !description.slice('description:'.length).includes(': '), 'a colon and a space breaks YAML parsers');
});
