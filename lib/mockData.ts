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

export const MOCK_ADULTS: AdultProfile[] = [
  {
    id: 'a-mei',
    displayName: 'Mei L.',
    headline: 'Product ops · early-stage SaaS',
    topics: ['Ops systems', 'Hiring', 'Parent founders'],
    availabilityMinutes: 20,
    venueId: 'v-riverside',
  },
  {
    id: 'a-jordan',
    displayName: 'Jordan K.',
    headline: 'B2B sales lead',
    topics: ['Outbound', 'Partnerships'],
    availabilityMinutes: 15,
    venueId: 'v-riverside',
  },
  {
    id: 'a-sam',
    displayName: 'Sam R.',
    headline: 'Freelance brand designer',
    topics: ['Brand kits', 'Side projects'],
    availabilityMinutes: 25,
    venueId: 'v-riverside',
  },
  {
    id: 'a-priya',
    displayName: 'Priya N.',
    headline: 'Fintech PM',
    topics: ['Payments', 'Roadmaps'],
    availabilityMinutes: 15,
    venueId: 'v-oak',
  },
  {
    id: 'a-chris',
    displayName: 'Chris T.',
    headline: 'Agency founder',
    topics: ['Client work', 'Referrals'],
    availabilityMinutes: 20,
    venueId: 'v-harbor',
  },
  {
    id: 'a-lena',
    displayName: 'Lena W.',
    headline: 'Community builder',
    topics: ['Events', 'Local collabs'],
    availabilityMinutes: 30,
    venueId: 'v-harbor',
  },
  {
    id: 'a-owen',
    displayName: 'Owen P.',
    headline: 'Devtools engineer',
    topics: ['DX', 'Open source'],
    availabilityMinutes: 15,
    venueId: 'v-maple',
  },
];

export function adultsAtVenue(venueId: string): AdultProfile[] {
  return MOCK_ADULTS.filter((a) => a.venueId === venueId);
}
