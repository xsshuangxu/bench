import type { Venue } from '../types/bench';

export type SketchPad = {
  id: string;
  label: string;
  eastM: number;
  northM: number;
  distanceM: number;
};

const SKETCH_RANGE_M = 500;
const SKETCH_MAX_PADS = 6;

/** Short label for the radar — last locator bit, not a fake POI. */
export function sketchLabel(venue: Pick<Venue, 'name'>): string {
  const name = venue.name.trim();
  const play = name.startsWith('Playground · ') ? name.slice('Playground · '.length) : name;
  const parts = play.split(' & ');
  return (parts[parts.length - 1] || play).trim();
}

export function padsForSketch(venues: Venue[]): SketchPad[] {
  return venues
    .filter(
      (v) =>
        typeof v.distanceM === 'number' &&
        typeof v.eastM === 'number' &&
        typeof v.northM === 'number' &&
        v.distanceM <= SKETCH_RANGE_M,
    )
    .slice(0, SKETCH_MAX_PADS)
    .map((v) => ({
      id: v.id,
      label: sketchLabel(v),
      eastM: v.eastM as number,
      northM: v.northM as number,
      distanceM: v.distanceM as number,
    }));
}

export type SketchLayout = {
  size: number;
  rangeM: number;
  user: { x: number; y: number };
  pads: Array<SketchPad & { x: number; y: number }>;
};

export function layoutSketch(pads: SketchPad[], size = 220): SketchLayout {
  const padPx = 28;
  const span = Math.max(
    60,
    ...pads.map((p) => Math.hypot(p.eastM, p.northM)),
    ...pads.map((p) => p.distanceM),
  );
  const scale = (size / 2 - padPx) / span;
  return {
    size,
    rangeM: Math.round(span),
    user: { x: size / 2, y: size / 2 },
    pads: pads.map((p) => ({
      ...p,
      x: size / 2 + p.eastM * scale,
      y: size / 2 - p.northM * scale,
    })),
  };
}
