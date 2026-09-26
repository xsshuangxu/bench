import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  attachNearbyMetrics,
  listVenuesForHere,
  pinsForSatellite,
  shouldOfferMissingPlayReport,
  shouldLoadHereNearby,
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
  const nearby = [
    venue('h', 'Homecoming Circle Playground', { distanceM: 40, eastM: 12, northM: -38 }),
    venue('a', 'American Heroes Park Playground', { distanceM: 900, eastM: 400, northM: 800 }),
  ];

  it('keeps the nearby list while the query is still one character', () => {
    const rows = listVenuesForHere({ nearby, searchHits: [], query: 'h' });
    assert.deepEqual(
      rows.map((v) => v.id),
      ['h', 'a'],
    );
  });

  it('shows nearby only when not searching', () => {
    const rows = listVenuesForHere({ nearby, searchHits: null, query: '' });
    assert.deepEqual(
      rows.map((v) => v.id),
      ['h', 'a'],
    );
  });

  it('search uses geo-scoped hits only — a distant market name is not in the pool', () => {
    const rows = listVenuesForHere({
      nearby,
      searchHits: [],
      query: 'faraway',
    });
    assert.deepEqual(rows.map((v) => v.name), []);
  });

  it('keeps phone meters on a search hit so Homecoming is not name-only', () => {
    const hits = [venue('h', 'Homecoming Circle Playground')];
    const rows = listVenuesForHere({ nearby, searchHits: hits, query: 'homecoming' });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, 'h');
    assert.equal(rows[0].distanceM, 40);
    assert.equal(rows[0].eastM, 12);
    assert.equal(rows[0].northM, -38);
  });

  it('does not dump a directory when location is off', () => {
    const rows = listVenuesForHere({ nearby: null, searchHits: null, query: '' });
    assert.equal(rows.length, 0);
  });

  it('does not dump the whole market when the closest listed pad is far', () => {
    const far = [
      venue('a', 'American Heroes Park Playground', { distanceM: 1800, eastM: 1000, northM: 1400 }),
    ];
    const rows = listVenuesForHere({ nearby: far, searchHits: null, query: '' });
    assert.deepEqual(
      rows.map((v) => v.id),
      ['a'],
    );
  });

  it('treats an empty nearby result as a coverage gap', () => {
    const rows = listVenuesForHere({ nearby: [], searchHits: null, query: '' });
    assert.equal(rows.length, 0);
  });
});

describe('shouldOfferMissingPlayReport', () => {
  const far = [venue('a', 'American Heroes Park Playground', { distanceM: 1800 })];
  const close = [venue('h', 'Homecoming Circle Playground', { distanceM: 40 })];

  it('is off when location never ran — do not harvest GPS', () => {
    assert.equal(shouldOfferMissingPlayReport({ nearby: null, query: '' }), false);
  });

  it('is off when a listed pad is underfoot', () => {
    assert.equal(shouldOfferMissingPlayReport({ nearby: close, query: '' }), false);
  });

  it('is off while searching', () => {
    assert.equal(shouldOfferMissingPlayReport({ nearby: far, query: 'heroes' }), false);
  });

  it('is on only for an honest coverage gap with a phone fix', () => {
    assert.equal(shouldOfferMissingPlayReport({ nearby: far, query: '' }), true);
    assert.equal(shouldOfferMissingPlayReport({ nearby: [], query: '' }), true);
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

  it('shows listed pins even when the nearest pad is farther than ON_PAD_M', () => {
    const pin = venue('e', 'Edison Avenue', { distanceM: 592, lat: 33.95, lon: -117.56 });
    assert.equal(
      shouldShowSatelliteMap({
        enabled: true,
        native: true,
        pins: [pin],
      }),
      true,
    );
    assert.equal(
      shouldShowSatelliteMap({
        enabled: true,
        native: false,
        pins: [pin],
      }),
      false,
    );
    assert.equal(
      shouldShowSatelliteMap({
        enabled: true,
        native: true,
        pins: [],
      }),
      false,
    );
  });
});

describe('shouldLoadHereNearby', () => {
  it('loads when Here is not open', () => {
    assert.equal(
      shouldLoadHereNearby({ hereOpen: false, activeVenueId: 'v1', venueIds: [] }),
      true,
    );
  });

  it('loads after a reload when I’m here was saved but the venue is not in memory', () => {
    assert.equal(
      shouldLoadHereNearby({ hereOpen: true, activeVenueId: 'v1', venueIds: [] }),
      true,
    );
  });

  it('does not refetch while an open Here session still has its venue', () => {
    assert.equal(
      shouldLoadHereNearby({ hereOpen: true, activeVenueId: 'v1', venueIds: ['v1'] }),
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
