import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { spawnSync } from 'node:child_process';

function classifyLa(tags: Record<string, string>): string | null {
  const r = spawnSync(
    'python3',
    [
      '-c',
      'import json,sys; sys.path.insert(0,"scripts"); from la_indoor import classify_la_osm; print(json.dumps(classify_la_osm(json.loads(sys.argv[1]))))',
      JSON.stringify(tags),
    ],
    { encoding: 'utf8', cwd: process.cwd() },
  );
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout);
}

describe('Greater LA indoor classify', () => {
  it('keeps a named indoor playground that is not a chain', () => {
    assert.equal(
      classifyLa({ name: 'Peekaboo Playland', leisure: 'playground', indoor: 'yes' }),
      'indoor_play_center',
    );
  });

  it('still drops airport kids spots', () => {
    assert.equal(
      classifyLa({ name: "Kids' Spot B2", leisure: 'playground', indoor: 'yes' }),
      null,
    );
  });
});
