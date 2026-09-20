import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  attachNearbyMetrics,
  listVenuesForHere,
  pinsForSatellite,
  shouldOfferMissingPlayReport,
  shouldShowSatelliteMap,
} from '../../lib/hereVenueList';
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

describe('listVenuesForHere', () => {
  const all = [
    venue('a', 'American Heroes Park Playground'),
    venue('h', 'Homecoming Circle Playground'),
    venue('z', 'Faraway Park Playground'),
  ];
  const nearby = [
    venue('h', 'Homecoming Circle Playground', { distanceM: 40, eastM: 12, northM: -38 }),
    venue('a', 'American Heroes Park Playground', { distanceM: 900, eastM: 400, northM: 800 }),
  ];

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

  it('keeps phone meters on a search hit so Homecoming is not name-only', () => {
    const rows = listVenuesForHere({ all, nearby, query: 'homecoming', showAll: false });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, 'h');
    assert.equal(rows[0].distanceM, 40);
    assert.equal(rows[0].eastM, 12);
    assert.equal(rows[0].northM, -38);
  });

  it('show-all with empty query returns the full list', () => {
    const rows = listVenuesForHere({ all, nearby, query: '', showAll: true });
    assert.equal(rows.length, 3);
    assert.equal(rows.find((v) => v.id === 'h')?.distanceM, 40);
  });

  it('does not dump the whole market when the closest listed pad is far', () => {
    const far = [
      venue('a', 'American Heroes Park Playground', { distanceM: 1800, eastM: 1000, northM: 1400 }),
    ];
    const rows = listVenuesForHere({ all, nearby: far, query: '', showAll: false });
    assert.deepEqual(
      rows.map((v) => v.id),
      ['a'],
    );
  });

  it('treats an empty nearby result as a coverage gap', () => {
    const rows = listVenuesForHere({ all, nearby: [], query: '', showAll: false });
    assert.equal(rows.length, 0);
  });
});

describe('shouldOfferMissingPlayReport', () => {
  const far = [venue('a', 'American Heroes Park Playground', { distanceM: 1800 })];
  const close = [venue('h', 'Homecoming Circle Playground', { distanceM: 40 })];

  it('is off when location never ran — do not harvest GPS', () => {
    assert.equal(
      shouldOfferMissingPlayReport({ nearby: null, query: '', showAll: false }),
      false,
    );
  });

  it('is off when a listed pad is underfoot', () => {
    assert.equal(
      shouldOfferMissingPlayReport({ nearby: close, query: '', showAll: false }),
      false,
    );
  });

  it('is off while searching or browsing the full list', () => {
    assert.equal(
      shouldOfferMissingPlayReport({ nearby: far, query: 'heroes', showAll: false }),
      false,
    );
    assert.equal(
      shouldOfferMissingPlayReport({ nearby: far, query: '', showAll: true }),
      false,
    );
  });

  it('is on only for an honest coverage gap with a phone fix', () => {
    assert.equal(
      shouldOfferMissingPlayReport({ nearby: far, query: '', showAll: false }),
      true,
    );
    assert.equal(
      shouldOfferMissingPlayReport({ nearby: [], query: '', showAll: false }),
      true,
    );
  });
});

describe('satellite pins', () => {
  it('keeps only listed pads with real coords inside the walk radius', () => {
    const rows = pinsForSatellite([
      venue('h', 'Homecoming Circle', { distanceM: 40, lat: 33.95, lon: -117.56 }),
      venue('a', 'Far park', { distanceM: 1800, lat: 33.96, lon: -117.55 }),
      venue('x', 'No coords', { distanceM: 20 }),
    ]);
    assert.deepEqual(
      rows.map((v) => v.id),
      ['h'],
    );
  });

  it('does not treat the phone GPS as a pin and hides the map in a coverage gap', () => {
    const pin = venue('h', 'Homecoming Circle', { distanceM: 40, lat: 33.95, lon: -117.56 });
    assert.equal(
      shouldShowSatelliteMap({
        enabled: true,
        native: true,
        coverageGap: true,
        pins: [pin],
      }),
      false,
    );
    assert.equal(
      shouldShowSatelliteMap({
        enabled: true,
        native: true,
        coverageGap: false,
        pins: [pin],
      }),
      true,
    );
    assert.equal(
      shouldShowSatelliteMap({
        enabled: true,
        native: false,
        coverageGap: false,
        pins: [pin],
      }),
      false,
    );
  });
});

describe('attachNearbyMetrics', () => {
  it('leaves rows alone when nearby is empty', () => {
    const rows = attachNearbyMetrics([venue('a', 'A')], null);
    assert.equal(rows[0].distanceM, undefined);
  });
});
