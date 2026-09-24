import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { layoutSketch, padsForSketch, sketchLabel } from '../../lib/venueSketch';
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

describe('venueSketch', () => {
  it('uses the cross-street bit when the title has one', () => {
    assert.equal(
      sketchLabel({ name: 'Playground · Homecoming Circle & Jamboree Drive' }),
      'Jamboree Drive',
    );
  });

  it('drops pads farther than 500 m and pads missing local offsets', () => {
    const pads = padsForSketch([
      venue({
        id: 'near',
        name: 'Playground · Garcia Drive & Dolcetto Place',
        distanceM: 35,
        eastM: 20,
        northM: 10,
      }),
      venue({
        id: 'far',
        name: 'Playground · Homecoming Drive',
        distanceM: 2100,
        eastM: 1800,
        northM: -900,
      }),
      venue({ id: 'nodata', name: 'Playground · Holt Boulevard' }),
    ]);
    assert.deepEqual(
      pads.map((p) => p.id),
      ['near'],
    );
  });

  it('puts the phone at the center and nearer pads closer to it', () => {
    const layout = layoutSketch(
      [
        { id: 'a', label: 'A', eastM: 0, northM: 80, distanceM: 80 },
        { id: 'b', label: 'B', eastM: 0, northM: 160, distanceM: 160 },
      ],
      220,
    );
    assert.equal(layout.user.x, 110);
    assert.equal(layout.user.y, 110);
    const da = Math.hypot(layout.pads[0].x - 110, layout.pads[0].y - 110);
    const db = Math.hypot(layout.pads[1].x - 110, layout.pads[1].y - 110);
    assert.ok(da < db);
  });
});
