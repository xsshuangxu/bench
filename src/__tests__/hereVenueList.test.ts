import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { listVenuesForHere } from '../../lib/hereVenueList';
import type { Venue } from '../../types/bench';

function venue(id: string, name: string): Venue {
  return {
    id,
    name,
    areaLabel: 'Eastvale',
    venueType: 'public_playground',
    openUntil: '18:00',
    adultsPresent: 0,
  };
}

describe('listVenuesForHere', () => {
  const all = [
    venue('a', 'American Heroes Park Playground'),
    venue('h', 'Homecoming Circle Playground'),
    venue('z', 'Faraway Park Playground'),
  ];
  const nearby = [all[1], all[0]];

  it('shows nearby only when not searching and not show-all', () => {
    const rows = listVenuesForHere({ all, nearby, query: '', showAll: false });
    assert.deepEqual(
      rows.map((v) => v.id),
      ['h', 'a'],
    );
  });

  it('searches the full pool so a distant name still matches', () => {
    const rows = listVenuesForHere({
      all,
      nearby,
      query: 'faraway',
      showAll: false,
    });
    assert.deepEqual(
      rows.map((v) => v.name),
      ['Faraway Park Playground'],
    );
  });

  it('show-all with empty query returns the full list', () => {
    const rows = listVenuesForHere({ all, nearby, query: '', showAll: true });
    assert.equal(rows.length, 3);
  });
});
