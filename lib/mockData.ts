import type { AdultProfile, Venue } from '@/types/bench';

/** Coarse venue labels only — never lat/lng or street-level pins. */
export const MOCK_VENUES: Venue[] = [
  {
    id: 'v-riverside',
    name: 'Riverside Play Lawn',
    areaLabel: 'Riverside · east side',
    venueType: 'public_playground',
    openUntil: '18:30',
    adultsPresent: 7,
  },
  {
    id: 'v-oak',
    name: 'Oak Grove Pocket Park',
    areaLabel: 'Oak Grove · near library',
    venueType: 'public_playground',
    openUntil: '19:00',
    adultsPresent: 4,
  },
  {
    id: 'v-harbor',
    name: 'Harbor View Playground',
    areaLabel: 'Harbor district · north gate',
    venueType: 'public_playground',
    openUntil: '18:00',
    adultsPresent: 9,
  },
  {
    id: 'v-maple',
    name: 'Maple Court Indoor Play',
    areaLabel: 'Maple Court · court side',
    venueType: 'indoor_play_center',
    openUntil: '17:45',
    adultsPresent: 3,
  },
  {
    id: 'v-quiet',
    name: 'Willow Path Play Spot',
    areaLabel: 'Willow Path · quiet corner',
    venueType: 'public_playground',
    openUntil: '18:15',
    adultsPresent: 0,
  },
];

/** Layer-2 peers — match on topics now, not titles. */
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
    venueId: 'v-riverside',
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
    venueId: 'v-riverside',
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
    venueId: 'v-riverside',
  },
  {
    id: 'a-priya',
    handle: 'P',
    firstName: 'Priya',
    languages: ['English', 'हिन्दी'],
    willingTopics: ['Product idea', 'Fundraising'],
    canShare: 'Cutting a roadmap when everything feels urgent',
    wantToHear: 'How others decide what not to build',
    identityChecked: true,
    clothingCue: 'Green scarf',
    softBackground: 'Thinking about one product bet this month.',
    availabilityMinutes: 18,
    venueId: 'v-oak',
  },
  {
    id: 'a-chris',
    handle: 'C',
    firstName: 'Chris',
    languages: ['English'],
    willingTopics: ['Partnerships', 'Local collabs'],
    canShare: 'Intro patterns that don’t feel transactional',
    wantToHear: 'Who else is open to a local experiment',
    identityChecked: true,
    clothingCue: 'Olive vest',
    availabilityMinutes: 20,
    venueId: 'v-harbor',
  },
  {
    id: 'a-lena',
    handle: 'L',
    firstName: 'Lena',
    languages: ['English', '中文'],
    willingTopics: ['Local collabs', 'Parent founders'],
    canShare: 'Hosting small gatherings without burnout',
    wantToHear: 'What parents actually need from a local meetup',
    identityChecked: true,
    clothingCue: 'Denim jacket',
    softBackground: 'Exploring lighter ways to gather adults.',
    availabilityMinutes: 30,
    venueId: 'v-harbor',
  },
  {
    id: 'a-owen',
    handle: 'O',
    firstName: 'Owen',
    languages: ['English'],
    willingTopics: ['Ops / systems', 'Side project'],
    canShare: 'DX habits that keep side projects alive',
    wantToHear: 'How others protect focus with kids around',
    identityChecked: true,
    clothingCue: 'Blue windbreaker',
    availabilityMinutes: 15,
    venueId: 'v-maple',
  },
];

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
