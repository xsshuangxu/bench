import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sanitizeSearchQuery } from '../../lib/venues';

describe('sanitizeSearchQuery', () => {
  it('trims and drops LIKE wildcards', () => {
    assert.equal(sanitizeSearchQuery('  Home%coming_  '), 'Homecoming');
  });

  it('caps length so a paste cannot become a dump', () => {
    assert.equal(sanitizeSearchQuery('x'.repeat(200)).length, 80);
  });

  it('maps San Francisco city aliases so Here search is not empty', () => {
    assert.equal(sanitizeSearchQuery('旧金山'), 'san francisco');
    assert.equal(sanitizeSearchQuery('三藩市'), 'san francisco');
    assert.equal(sanitizeSearchQuery('San Fran'), 'san francisco');
  });
});
