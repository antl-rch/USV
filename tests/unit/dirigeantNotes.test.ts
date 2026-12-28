import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dirigeantContactHref,
  parseDirigeantNotes,
} from '../../src/utils/scripts/dirigeantNotes.ts';

test('préserve les notes et ordonne les liens uniques des sources', () => {
  assert.deepEqual(
    parseDirigeantNotes(
      'Commentaire. Sources: https://example.org/a | https://example.org/b?i=3 | https://example.org/a',
    ),
    {
      text: 'Commentaire.',
      sources: ['https://example.org/a', 'https://example.org/b?i=3'],
    },
  );
  assert.deepEqual(parseDirigeantNotes(null), { text: '', sources: [] });
  assert.deepEqual(
    parseDirigeantNotes('javascript:alert(1) | https://user:pass@example.org')
      .sources,
    [],
  );
});

test('liens de la fiche et refus des protocoles non web', () => {
  assert.equal(
    dirigeantContactHref('linkedin.com/in/nom', 'web'),
    'https://linkedin.com/in/nom',
  );
  assert.equal(
    dirigeantContactHref('https://utilisateur:mot@example.org', 'web'),
    undefined,
  );
  assert.equal(dirigeantContactHref('javascript:alert(1)', 'web'), undefined);
  assert.equal(
    dirigeantContactHref('pro@example.org', 'email'),
    'mailto:pro@example.org',
  );
});
