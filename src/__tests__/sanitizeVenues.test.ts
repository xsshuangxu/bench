import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sanitizeVenues } from '../../lib/sanitizeVenues';
import type { Venue } from '../../types/bench';

function venue(partial: Partial<Venue> & Pick<Venue, 'id' | 'name'>): Venue {
  return {
    areaLabel: 'Eastvale',
    venueType: 'public_playground',
    openUntil: '18:00',
    adultsPresent: 0,
    ...partial,
  };
}

describe('sanitizeVenues', () => {
  it('drops empty names and duplicate ids', () => {
    const rows = sanitizeVenues([
      venue({ id: 'a', name: 'Homecoming Circle Playground' }),
      venue({ id: 'a', name: 'Homecoming Circle Playground' }),
      venue({ id: 'b', name: '   ' }),
      venue({ id: 'c', name: 'Harada Heritage Park Playground' }),
    ]);
    assert.deepEqual(
      rows.map((v) => v.id),
      ['a', 'c'],
    );
  });

  it('drops exact name+area duplicates but keeps numbered tot-lots', () => {
    const rows = sanitizeVenues([
      venue({ id: '1', name: 'Fairfield Ranch Park Playground (1)' }),
      venue({ id: '2', name: 'Fairfield Ranch Park Playground (2)' }),
      venue({ id: '3', name: 'Fairfield Ranch Park Playground (1)' }),
    ]);
    assert.deepEqual(
      rows.map((v) => v.name),
      ['Fairfield Ranch Park Playground (1)', 'Fairfield Ranch Park Playground (2)'],
    );
  });
});
