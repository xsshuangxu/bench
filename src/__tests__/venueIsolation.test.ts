import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { listVenuesForHere, searchVenues } from '../../lib/hereVenueList';
import { keepLocalPool, NEARBY_RADIUS_M } from '../../lib/venuePool';
import type { Venue } from '../../types/bench';

function venue(id: string, name: string, extra: Partial<Venue> = {}): Venue {
  return {
    id,
    name,
    areaLabel: 'Eastvale',
    venueType: 'public_playground',
    openUntil: '18:00',
    adultsPresent: 0,
    ...extra,
  };
}

describe('regional venue pool', () => {
  it('drops a Texas-distance row from a California phone', () => {
    const california = venue('ca', 'Homecoming Circle', { distanceM: 80 });
    const texas = venue('tx', 'Zilker Playground', { distanceM: 2_100_000 });
    const rows = keepLocalPool([california, texas], NEARBY_RADIUS_M);
    assert.deepEqual(
      rows.map((v) => v.id),
      ['ca'],
    );
  });

  it('Here never lists a far market just because the name matches', () => {
    const nearby = [venue('h', 'Homecoming Circle', { distanceM: 40 })];
    const rows = listVenuesForHere({
      nearby,
      searchHits: [],
      query: 'zilker',
    });
    assert.equal(rows.length, 0);
  });

  it('empty search does not dump the in-memory seed', () => {
    const seed = [
      venue('h', 'Homecoming Circle'),
      venue('z', 'Zilker Playground', { areaLabel: 'Austin' }),
    ];
    assert.deepEqual(searchVenues(seed, ''), []);
    assert.deepEqual(searchVenues(seed, 'z'), []);
  });
});
