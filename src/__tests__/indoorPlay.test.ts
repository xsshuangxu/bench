import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { spawnSync } from 'node:child_process';

function classify(tags: Record<string, string>): string | null {
  const r = spawnSync(
    'python3',
    [
      '-c',
      'import json,sys; sys.path.insert(0,"scripts"); from indoor_play import classify; print(json.dumps(classify(json.loads(sys.argv[1]))))',
      JSON.stringify(tags),
    ],
    { encoding: 'utf8', cwd: process.cwd() },
  );
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout);
}

describe('indoor / trampoline classify', () => {
  it('keeps named trampoline parks and Sky Zone', () => {
    assert.equal(
      classify({ name: 'Get Air Trampoline Park', sport: 'trampoline' }),
      'trampoline_park',
    );
    assert.equal(classify({ name: 'Sky Zone' }), 'indoor_play_center');
    assert.equal(
      classify({ name: 'Urban Air Trampoline and Adventure Park' }),
      'trampoline_park',
    );
    assert.equal(classify({ name: 'Kids Empire' }), 'indoor_play_center');
    assert.equal(classify({ name: 'Urban Air', brand: 'Urban Air' }), 'indoor_play_center');
    assert.equal(classify({ name: 'Pump It Up' }), 'indoor_play_center');
    assert.equal(classify({ name: 'Altitude', leisure: 'trampoline' }), 'trampoline_park');
    assert.equal(classify({ name: 'Defy Detroit', sport: 'trampoline' }), 'trampoline_park');
    assert.equal(classify({ name: 'Jump Street' }), 'indoor_play_center');
  });

  it('keeps named indoor play centers', () => {
    assert.equal(
      classify({ name: 'Sunny Indoor Playground', leisure: 'playground', indoor: 'yes' }),
      'indoor_play_center',
    );
    assert.equal(classify({ name: 'Little Soft Play' }), 'indoor_play_center');
  });

  it('drops smoke shops, airships, and airport kids spots', () => {
    assert.equal(classify({ name: 'Sky Zone Smoke Shop' }), null);
    assert.equal(classify({ name: 'Urban Airship' }), null);
    assert.equal(
      classify({ name: "Kids' Spot B2", leisure: 'playground', indoor: 'yes' }),
      null,
    );
    assert.equal(
      classify({ name: 'Camp Tejón', leisure: 'playground', indoor: 'yes' }),
      null,
    );
    assert.equal(classify({ name: 'McDonald’s PlayPlace' }), null);
    assert.equal(classify({ name: 'Fairhope City Hall' }), null);
    assert.equal(classify({ name: 'American Family Care Fairhope' }), null);
    assert.equal(classify({ name: '21 Jump Street' }), null);
    assert.equal(classify({ name: 'North Jump Street' }), null);
    assert.equal(classify({ name: 'Burger King indoor playground' }), null);
    assert.equal(classify({ name: "Monkey Joe Roasting Co." }), null);
    assert.equal(classify({ name: 'Crystal Caves', sport: 'trampoline' }), null);
    assert.equal(classify({ sport: 'trampoline' }), null);
    assert.equal(classify({ name: 'Launch House Golf' }), null);
    assert.equal(classify({ name: 'Launch Road' }), null);
    assert.equal(classify({ name: 'Altitude' }), null);
    assert.equal(classify({ name: 'Soft Play Area' }), null);
    assert.equal(classify({ name: 'Indoor Playground' }), null);
    assert.equal(classify({ name: 'Defy Hair' }), null);
    assert.equal(classify({ name: 'Taco Bell Defy' }), null);
    assert.equal(classify({ name: 'Defy Pilates' }), null);
    assert.equal(classify({ name: 'Defy Orlando' }), 'indoor_play_center');
  });
});
