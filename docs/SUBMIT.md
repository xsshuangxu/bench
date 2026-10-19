# Submit — after two-phone Accept

**Use this file only.** SQL `0013`, OTA `live two-phone invites`, build **10**, privacy/support URLs are already live.

**You still do:** two-phone test → take screenshots → paste the blocks below in Connect → **Add for Review**.

Do not wait on Android, ads, push, payments, or nationwide indoor.

---

## 0. Two-phone gate (today)

Two TestFlight phones, **GoodTen 0.1.0 (10)**, **different Apple IDs**. Kill both apps, wait ~10 seconds.

1. Same listed venue (LA indoor is safest) → both **I’m here**
2. Wait ≤15s — Here shows the other adult
3. Phone A invites (stays pending)
4. Phone B **Connections → Accept**
5. Either **Start meet**

If step 4 fails, **do not claim two-phone in the listing**. Use the fallback at the bottom. Tell me what you saw.

While it works, shoot the 6.7" screenshots in §3.

---

## 1. Cloudflare (once, 2 minutes, before Submit)

1. https://dash.cloudflare.com → **goodten.app** → **Email** → **Email Routing**  
   Destination = your inbox. Rule: `hello@goodten.app` → that inbox. Support page already lists it.
2. **Workers & Pages** → project **goodten** → **Settings** → **Builds** → production branch **`main`**  
   (it may still be `cursor/launch-nearby-apple-860f`)

Skip if you already did both.

---

## 2. Connect — click path

https://appstoreconnect.apple.com/apps/6812895347

1. **Distribution** → iOS version **1.0** (create it if missing)
2. Paste §4–§7
3. Upload §3 screenshots (iPhone 6.7" required)
4. **Build** → **0.1.0 (10)** — not 9
5. Export compliance: **No** (standard encryption only; `ITSAppUsesNonExemptEncryption` is false)
6. Age rating → §8
7. **Add for Review** → Submit

Store users on this IPA keep the **preview** update channel. The live-invite OTA is already there. Do not cut a new production build for 1.0.

---

## 3. Screenshots (6.7", light mode, take during the test)

| # | Screen | What must be visible |
|---|--------|----------------------|
| 1 | Welcome | GoodTen hero |
| 2 | Here list | Nearby listed venues + meters |
| 3 | I’m here | Quiet / the other adult — no fake people |
| 4 | Invite | Topic tips + **Invite for 10 minutes** |
| 5 | Connections | **They invited you** + **Accept** (phone B) |
| 6 | Meet | ~10 minute framing |

No MisD branding. No child photos. No peer map pins.

---

## 4. Listing fields

| Field | Paste |
|-------|--------|
| Name | `GoodTen` |
| Subtitle (EN, ≤30) | `10 min while they play` |
| Subtitle (ZH) | `场边十分钟正事` |
| Promotional text | `Already at the playground? Open Here. If another parent is open too, invite them for ten minutes in person.` |
| Keywords (≤100) | `parents,playground,networking,meetup,founders,caregivers,local,indoor` |
| Category | Social Networking |
| Secondary | Lifestyle |
| Copyright | `2026 Shuang Xu` |
| Privacy URL | https://goodten.app/privacy |
| Support URL | https://goodten.app/support |
| Marketing URL | https://goodten.app |

---

## 5. Description (EN) — paste after Accept works

```
GoodTen is for parents who are already at a playground or indoor play venue. While children play, you can open a short window and start a brief face-to-face business conversation with another adult who is also there and open.

• Confirm the listed place you’re at — you tap I’m here; we do not auto check-in
• Set how long you’re open and what you’re willing to discuss now
• If another adult is open at the same place, invite them; they accept on their phone
• Meet in person for about 10 minutes near the play area
• Keep in touch only if you both say yes
• No children’s profiles or photos
• No peer map pins — other people never see your coordinates

This is an early release. Venues come from open data. Many places will be quiet. That is honest: GoodTen only shows adults who are actually here and have opened Here.

Account deletion: Me → Delete account.
Privacy: https://goodten.app/privacy
Support: https://goodten.app/support
```

---

## 6. Description (ZH) — optional localization

```
GoodTen 给已经在户外或室内儿童游乐场的家长。孩子在玩的这一小段时间，你可以打开一个窗口，和同样在场、同样有空的另一个大人当面谈大约十分钟正事。

• 从附近已收录的场地里点选确认（点「我在这」，不会自动签到）
• 设定你开放多久、现在愿意聊什么
• 若对方也在同一场地并已打开 Here，邀请发到对方手机，由对方接受
• 在游乐区附近当面聊约 10 分钟
• 只有双方都同意，才会保留联系
• 没有儿童资料或照片
• 不会把你的精确位置发给其他人

这是早期版本。场地来自开放数据。很多场地会是空的——那是实话：只有真的在场、并打开了 Here 的人才会互相看见。

删除账户：我 → 删除账户。
隐私：https://goodten.app/privacy
支持：https://goodten.app/support
```

---

## 7. App Review notes — paste after Accept works

```
GoodTen is an early iOS app for adults already at a children’s play venue.

WHAT TO EXPECT
• Sign in with Apple, or onboarding “Continue with demo login” (no password).
• Here lists nearby OpenStreetMap / operator play venues (≈25 km, max 80). Foreground When In Use location only ranks listed sites. The user must tap “I’m here”. No automatic GPS check-in. Other users never see coordinates. No peer pins.
• After I’m here, the pad is often empty (“Quiet right now”). That is honest, not a crash or a broken feed. We never invent nearby adults.
• Invite → Accept is live between two signed-in devices at the same confirmed venue. There is no push; the other phone refreshes within about 15 seconds. Connections shows “They invited you” + Accept.
• Demo login on this binary still uses the live backend. It will not auto-accept an invite on one phone.

HOW TO TEST THE CORE LOOP (two devices)
1. Two iPhones, two Apple IDs (or one Apple + one demo), TestFlight 0.1.0 (10).
2. Same listed venue → both tap I’m here.
3. Device A opens the other card, picks at least one topic, sends Invite.
4. Device B: Connections → Accept (wait up to 15 seconds).
5. Either device: Start meet.

ACCOUNT / SAFETY
• Me → Delete account removes the server user (RPC delete_own_account) and local session.
• Privacy: https://goodten.app/privacy
• Support: https://goodten.app/support  ·  hello@goodten.app
• No child profiles. No payments. No chat inbox.

If you want a live two-device walkthrough during review, email hello@goodten.app and we will be on two phones at a listed venue.
```

---

## 8. Age rating (land 17+)

Made for Kids: **No**.

| Question | Answer | Why |
|----------|--------|-----|
| Unrestricted web access | No | |
| Gambling | None | |
| Contests | None | |
| Medical / treatment | None | |
| Alcohol / tobacco / drugs | None | |
| Realistic violence | None | |
| Cartoon / fantasy violence | None | |
| Horror / fear themes | None | |
| Mature / suggestive themes | Frequent / Intense | Adults arrange in-person meetups with strangers |
| Sexual content / nudity | None | |
| Profanity | None | |
| Simulated gambling | None | |
| Guns / easy weapons | None | |
| User-generated content | Yes | Handles + topic chips; report/block exist |
| Messaging and chat | No | Meet is in person; no inbox |
| Age Assurance 17+ | Yes if asked | Adult meetups |

---

## 9. Privacy nutrition (already published — only change if Connect asks again)

| Data | Collect? | Linked? | Tracking? |
|------|----------|---------|-----------|
| Name / handle | Yes | Yes | No |
| Email (Apple may provide) | Yes | Yes | No | Not on peer cards |
| Precise location | Yes, Here foreground only | Yes to account, **never** to peers | No |
| User ID | Yes | Yes | No |
| Other user content | Topics / invite note | Yes | No |
| Device Contacts | **No** | — | — | Keep-in-touch is in-app, only if both tap yes |
| Usage / diagnostics | No | No | No |

---

## 10. Do not write

- Automatic GPS check-in  
- “All 50 states complete”  
- Chat / feed / dating  
- Child profiles  
- Fake “N adults nearby” when the pad is empty  

Ads stay off until you have stood in the indoor rooms you will send people to.

---

## Fallback — two-phone did **not** work

Keep version 1.0 and build 10. Replace §5 and §7 with:

**Description last paragraph:**  
`Matching another parent on a second phone is limited in this version. The rest of the app (venues, I’m here, Apple sign-in, delete account) is live.`

**Review notes last lines:**  
`Invites are not yet reliable on a second device. Empty Here after I’m here is expected. Demo login will not invent nearby adults.`

Then tell me what failed before you Submit.
