# Later optimizations (not this IPA)

US OSM seed is live as insert-only SQL. These are the parts that pass intentionally left thinner, plus Android. None of these change the nearby-only / confirm-by-tap / no-peer-pin rules.

## Venue quality (keep US Here at IE-West honesty)

1. **100 m named-road locators nationwide**  
   IE-West unnamed pads use `Playground · {street}` / `& {cross}` from tagged OSM roads ≤ 100 m. MA + TX done (`us_osm_street_locators_*.sql`). Other states: `python3 scripts/enrich-us-street-locators.py XX` after adding the Geofabrik slug. Do not invent streets.

2. **On-site amenity line nationwide**  
   Pool / court / named park on the card only when a tagged OSM object is inside the existing meter gates. Do not copy IE-West amenities onto US rows by guess.

3. **Indoor play before ads (first-open miss)**  
   Greater LA operator pass is `la_indoor_operator.sql` (87 rows after pass 2: Ventura–AV–OC–IE). OSM indoor is still only the tagged/chain slice. Before buying exposure in the **next** metro, operator-fill that metro the same way. Still no cafés, no Google Places, no user pin-drop. Decision: `docs/DECISIONS.md` (2026-09-27).

4. **Dense-metro nearby cap**  
   `nearby_venues` returns at most **80** rows. Manhattan / LA / Chicago 25 km circles may clip. After US SQL is live, measure real hit counts; raise the cap or page if listed pads disappear. Client still filters 25 km.

5. **Admin area labels**  
   Many OSM playgrounds have no `addr:city`. First pass falls back to state. Reverse-geocode or `is_in` only from OSM — do not invent neighborhood names.

6. **OSM holes**  
   HOA tot-lots missing from OSM stay an honest empty Here + `report_missing_play` ops queue. Still no user pin-drop inventory.

## Android / Play Store

See `docs/ANDROID.md`. Not required for iOS 1.0.

## Push + polish (after 1.0)

Live invite / accept / meet / block / report are in `0013` + `0014` + this client. Still missing: push so the other phone does not need a 15s poll. One-phone walkthrough stays for Review. Do not fake nearby adults if presence is down.

## Still out of scope

- User-created venues / save-my-GPS  
- Peer map pins  
- Claiming auto GPS venue detection  
- MisD IDs or domains  
