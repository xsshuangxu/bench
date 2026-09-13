# Decisions

## 2026-09-13 — Product Bible adopted as source of truth

Checked in Product Bible v0.1. Interfaces renamed to `NoOpAIService` / free `EntitlementService` / bible flag keys. Presence windows are 15/30/60; invites are framed as 10-minute face-to-face talks.

## 2026-09-13 — Mock shell before Supabase

Chose a clickable Expo Router mock end-to-end path first so product UX is reviewable on `npm run web` without backend credentials. Typed `AIService` / `EntitlementService` / feature flags are in place for Milestone 0→1.

## 2026-09-13 — Coarse venue labels only

Demo venues expose area labels (e.g. “Riverside · east side”), never lat/lng or peer pins, matching the no-precise-coordinates rule.

## 2026-09-13 — Hard separation from MisD

Bench lives only in `xsshuangxu/bench`. No shared code, env, or identifiers with MisD / `misd-alpha`.
