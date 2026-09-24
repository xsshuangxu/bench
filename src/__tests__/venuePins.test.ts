import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { mergeVenuePins } from '../../lib/venues';
import type { Venue } from '../../types/bench';

function venue(id: string, extra: Partial<Venue> = {}): Venue {
  return {
    id,
    name: id,
    areaLabel: 'Eastvale',
    venueType: 'public_playground',
    openUntil: '18:00',
    adultsPresent: 0,
    ...extra,
  };
}

describe('mergeVenuePins', () => {
  it('copies listed-pad coords and never invents a user GPS pin', () => {
    const pins = new Map([['h', { lat: 33.95, lon: -117.56 }]]);
    const rows = mergeVenuePins([venue('h'), venue('z')], pins);
    assert.equal(rows[0].lat, 33.95);
    assert.equal(rows[0].lon, -117.56);
    assert.equal(rows[1].lat, undefined);
    assert.equal(rows.find((v) => v.id === 'user-gps'), undefined);
  });
});
