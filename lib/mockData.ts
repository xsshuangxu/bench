import ieWest from '@/data/venues/ie-west.client.json';
import type { AdultProfile, Venue } from '@/types/bench';

type SeedVenue = {
  id: string;
  name: string;
  areaLabel: string;
  venueType: Venue['venueType'];
  openUntil: string;
  adultsPresent: number;
  city?: string;
};

/** Demo hub venues — a few peers so the invite path stays clickable. */
const DEMO_HUB_EASTVALE = 'osm-13909d1b6a52'; // American Heroes Park Playground
const DEMO_HUB_ONTARIO = 'osm-0499da9637bc'; // Grove Playground
const DEMO_HUB_BUTTERFIELD = 'osm-dbf0f29833ff'; // Butterfield Park Playground
const DEMO_QUIET = 'osm-761ad04487b5'; // unnamed Norco playground — honest empty

function rankName(name: string): number {
  // Prefer park-enriched / named sites over "City Playground (n)"
  if (/^(Eastvale|Ontario|Norco) Playground/.test(name)) return 2;
  return 1;
}

const seedVenues = (ieWest.venues as SeedVenue[])
  .map((v) => ({
    id: v.id,
    name: v.name,
    areaLabel: v.areaLabel,
    venueType: v.venueType,
    openUntil: v.openUntil,
    adultsPresent: 0,
  }))
  .sort((a, b) => {
    const r = rankName(a.name) - rankName(b.name);
    if (r !== 0) return r;
    return a.name.localeCompare(b.name);
  });

/** Inland Empire West (Eastvale · Ontario · Norco) — OSM playground seeds. */
export const MOCK_VENUES: Venue[] = seedVenues;

export const VENUE_MARKET = ieWest.market;
export const VENUE_ATTRIBUTION = ieWest.attribution;

/** Layer-2 peers — match on topics now, not titles. Attached to real seed hubs only. */
export const MOCK_ADULTS: AdultProfile[] = [
  {
    id: 'a-mei',
    handle: 'M',
    firstName: 'Mei',
    languages: ['中文', 'English'],
    willingTopics: ['Local sales', 'Side project'],
    canShare: '供应链落地经验',
    wantToHear: '别人如何判断一个新产品值不值得做',
    identityChecked: true,
    clothingCue: 'Navy jacket, white sneakers',
    softBackground: 'Building something on the side this quarter.',
    availabilityMinutes: 28,
    venueId: DEMO_HUB_EASTVALE,
  },
  {
    id: 'a-jordan',
    handle: 'J',
    firstName: 'Jordan',
    languages: ['English'],
    willingTopics: ['Local sales', 'Partnerships'],
    canShare: 'Outbound experiments that actually stuck',
    wantToHear: 'How others warm up local B2B intros',
    identityChecked: true,
    clothingCue: 'Gray hoodie, ball cap',
    softBackground: 'Curious about go-to-market this week.',
    availabilityMinutes: 15,
    venueId: DEMO_HUB_EASTVALE,
  },
  {
    id: 'a-sam',
    handle: 'S',
    firstName: 'Sam',
    languages: ['English'],
    willingTopics: ['Side project', 'Design craft'],
    canShare: 'Shipping brand kits under time pressure',
    wantToHear: 'Whether a side brand is worth polishing now',
    identityChecked: true,
    clothingCue: 'Black tote, round glasses',
    availabilityMinutes: 25,
    venueId: DEMO_HUB_EASTVALE,
  },
  {
    id: 'a-priya',
    handle: 'P',
    firstName: 'Priya',
    languages: ['English', 'हिन्दी'],
    willingTopics: ['Product idea', 'Fundraising'],
    canShare: 'Early customer interviews',
    wantToHear: 'How others validate pricing without a pitch deck',
    identityChecked: true,
    clothingCue: 'Olive coat',
    availabilityMinutes: 35,
    venueId: DEMO_HUB_ONTARIO,
  },
  {
    id: 'a-luis',
    handle: 'L',
    firstName: 'Luis',
    languages: ['English', 'Español'],
    willingTopics: ['Ops / systems', 'Local collabs'],
    canShare: 'Ops checklists for small teams',
    wantToHear: 'Who else is solving scheduling chaos',
    identityChecked: true,
    clothingCue: 'Red cap',
    availabilityMinutes: 20,
    venueId: DEMO_HUB_ONTARIO,
  },
  {
    id: 'a-nina',
    handle: 'N',
    firstName: 'Nina',
    languages: ['English'],
    willingTopics: ['Parent founders', 'Hiring'],
    canShare: 'Hiring while kids nap',
    wantToHear: 'How others protect focus blocks',
    identityChecked: true,
    clothingCue: 'Denim jacket',
    availabilityMinutes: 22,
    venueId: DEMO_HUB_BUTTERFIELD,
  },
  {
    id: 'a-chris',
    handle: 'C',
    firstName: 'Chris',
    languages: ['English'],
    willingTopics: ['Fundraising', 'Partnerships'],
    canShare: 'Warm intros that did not feel salesy',
    identityChecked: true,
    clothingCue: 'Blue windbreaker',
    availabilityMinutes: 15,
    venueId: DEMO_HUB_BUTTERFIELD,
  },
];

// Mark demo hubs with approximate presence for UI honesty (mock counts only).
for (const venue of MOCK_VENUES) {
  const n = MOCK_ADULTS.filter((a) => a.venueId === venue.id).length;
  if (n > 0) venue.adultsPresent = n;
  if (venue.id === DEMO_QUIET) venue.adultsPresent = 0;
}

export function adultsAtVenue(venueId: string): AdultProfile[] {
  return MOCK_ADULTS.filter((a) => a.venueId === venueId);
}

export function overlapTopics(a: string[], b: string[]): string[] {
  const set = new Set(a.map((t) => t.toLowerCase()));
  return b.filter((t) => set.has(t.toLowerCase()));
}

export function suggestedOpener(topic: string, peer: AdultProfile): string {
  if (peer.wantToHear) {
    return `You both care about ${topic}. Ask: “${peer.wantToHear}?”`;
  }
  if (peer.canShare) {
    return `Open with: “I’m curious about ${topic} — what have you learned lately?”`;
  }
  return `Try: “Got ~10 minutes for ${topic} while we’re both here?”`;
}
