# Decisions

## 2026-09-13 — Product Bible adopted as source of truth

Checked in Product Bible v0.1. Interfaces: `NoOpAIService` / free `EntitlementService` / bible flag keys. Presence windows 15/30/60; invites framed as 10-minute talks.

## 2026-09-13 — Mock shell before Supabase

Chose a clickable Expo Router mock end-to-end path first so product UX is reviewable on `npm run web` without backend credentials.

## 2026-09-13 — Coarse venue labels only

Demo venues expose area labels only, never lat/lng or peer pins.

## 2026-09-13 — Hard separation from MisD

Bench lives only in `xsshuangxu/bench`. No shared code, env, or identifiers with MisD / `misd-alpha`.

## 2026-09-13 — Empty venue honesty + keep-in-touch

Added a quiet venue with zero adults (never fake activity), presence end-time on Here, mutual keep-in-touch contacts, and local block/report stubs. Analytics uses NoOp and never receives message bodies or coordinates.

## 2026-09-13 — Web demo first, then TestFlight

Ship a static web export for shareable demos (`expo export`, Cloudflare tunnel now, GitHub Pages for permanence). TestFlight waits on Apple Developer + EAS credentials; `eas.json` preview profile targets store/TestFlight.
