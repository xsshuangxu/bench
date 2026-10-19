# App Store — GoodTen

**Status:** Binary and backend are ready. Paste kit for Submit is **`docs/SUBMIT.md`**.  
**ASC:** https://appstoreconnect.apple.com/apps/6812895347  
**Submit binary:** `0.1.0 (10)` (preview channel; live-invite OTA already published).  
**Do not reuse MisD assets.**

Do **not** wait on nationwide street locators, NM/NC/OH, Android, push, payments.  
**Do wait before ads:** indoor density in the metro you will spend on (`docs/DECISIONS.md` 2026-09-27).  
**Do wait before claiming two-phone in the listing:** one TestFlight pair at the same pad has Accepted.

North-star loop: `docs/MATCHING-LOOP.md`. After Accept works, ignore the rest of this file and open `docs/SUBMIT.md`.

---

## How it works (honest)

| Layer | Now |
|-------|-----|
| Venue list | `nearby_venues` / `search_venues` (OSM + operator, ~25 km, max 80). Tap **I’m here**. |
| GPS / maps | Foreground When In Use. Listed pads only. No peer pins. No pin-drop inventory. |
| Presence | `open_here_presence`. Two phones at the same pad can see each other. |
| Nearby adults | Live rows only. Empty stays empty. |
| Invite → Meet | `send_invite` / `accept_invite` / `start_meet`. The other phone Accepts. No-env walkthrough still auto-accepts. |
| Account | Apple or demo. **Me → Delete account**. |

Store / TestFlight binaries have Supabase on. Demo login will **not** invent peers or auto-accept.

---

## Legal (already in Connect)

| Item | State |
|------|--------|
| Privacy | https://goodten.app/privacy |
| Support | https://goodten.app/support |
| Sign in with Apple | `app.goodten.ios` + Supabase Anonymous |
| Nutrition labels | Published (precise location, user ID, other user content — App Functionality, linked, not tracking) |

Still you: Free Apps Agreement Active; EU DSA if you distribute in the EU.

---

## Code hygiene

- [x] Display name GoodTen  
- [x] Privacy + Support  
- [x] App Privacy labels  
- [x] Sign in with Apple  
- [x] Nearby OSM + no directory dump  
- [x] No fake nearby adults when Supabase is on  
- [x] Delete account  
- [x] Two-device invite SQL + OTA  
- [ ] Two-phone Accept on device  
- [ ] Attach build **10** + Submit (`docs/SUBMIT.md`)  

---

## Out of scope for 1.0

- Push  
- User-created venues / GPS pin-drop  
- Android / Play  
- Phone verify / payments  
- Nationwide indoor completeness (ads wait on launch-metro density)
