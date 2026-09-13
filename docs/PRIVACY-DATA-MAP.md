# Privacy data map

## Never collect / never store

| Data | Rule |
| --- | --- |
| Child name, photo, birth date, school, profile | Forbidden |
| Exact user coordinates shared to other users | Forbidden |
| Exact peer pins / live maps between users | Forbidden |
| Message bodies in analytics | Forbidden |
| Payment fields on `profiles` | Forbidden |

## Allowed (adult only)

| Data | Notes |
| --- | --- |
| Display name, photo/initials, professional intro | Adult profile |
| Experience tags, interests, languages | Adult profile |
| Venue confirmation (venue_id) | Coarse presence |
| Approximate distance to venue (lookup only) | Not exposed peer-to-peer |
| Presence window 15/30/60 + `available_until` | Server-owned expiry |
| Invite / meet / feedback metadata | No child content |
| Block / report records | Moderation; hidden from ordinary clients |

## Location

- Foreground only after “Find my playground”
- Presence is venue-level (`venue_id`), not a moving person on a map
- Raw lookup coordinates: short-lived abuse prevention at most; never to peers or analytics
