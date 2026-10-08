import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  canonicalLanguage,
  normalizeLanguages,
  searchLanguages,
} from '../../lib/languages';
import { formatTopicSignal } from '../../types/bench';

describe('languages', () => {
  it('maps stored 中文 / Español onto English names', () => {
    assert.equal(canonicalLanguage('中文'), 'Chinese');
    assert.equal(canonicalLanguage('Español'), 'Spanish');
    assert.deepEqual(normalizeLanguages(['中文', 'English', 'English']), ['Chinese', 'English']);
  });

  it('finds a language by alias or partial name', () => {
    assert.ok(searchLanguages('中文').includes('Chinese'));
    assert.ok(searchLanguages('span').includes('Spanish'));
    assert.ok(searchLanguages('').includes('Zulu'));
  });
});

describe('formatTopicSignal', () => {
  it('uses short English labels', () => {
    assert.equal(formatTopicSignal({ kind: 'willing', label: 'Hiring' }), 'Topics · Hiring');
    assert.equal(
      formatTopicSignal({ kind: 'canShare', label: 'Ops notes' }),
      'Can share · Ops notes',
    );
  });
});
