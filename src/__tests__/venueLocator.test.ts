import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatDistanceM } from '../../lib/venueLocator';

describe('formatDistanceM', () => {
  it('uses meters under a kilometre', () => {
    assert.equal(formatDistanceM(240), '240 m away');
    assert.equal(formatDistanceM(0), '0 m away');
  });

  it('switches to kilometres at 1000 m', () => {
    assert.equal(formatDistanceM(1000), '1 km away');
    assert.equal(formatDistanceM(1240), '1.2 km away');
    assert.equal(formatDistanceM(10500), '11 km away');
  });
});
