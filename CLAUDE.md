# CLAUDE.md

## Project

A barber discovery app. Users search by haircut style (e.g. "low taper") and find barbers near them, ranked by verified photos and ratings for that style. The **barber** is the main profile, not the salon: when a barber changes shops, their portfolio and reputation go with them.

## Working rule: explain before coding

Before writing or changing any code, briefly explain:
1. **What** you are about to do.
2. **Why**: the reason for this approach, and any alternative you rejected.
3. **Where**: which files or parts of the system it touches.

Keep it short (a few lines). Then write the code. If the "why" is unclear or there are real trade-offs, ask before proceeding.

## Tech stack

- **Mobile app:** React Native + Expo (TypeScript)
- **Website:** Next.js (TypeScript), hosted on Vercel
- **Backend, database, login, storage:** Supabase (Postgres)
- **Location search:** PostGIS
- **Maps:** Mapbox or Google Maps
- **Later:** vision AI model + pgvector for style tagging and photo similarity search; Stripe Connect for payments

Use TypeScript everywhere. Prefer managed services over self-hosted infrastructure.

## Core concepts

- **Verified photos:** taken with the in-app camera (no gallery uploads), location-checked against the barber's current shop, and confirmed by the customer. Only verified photos count toward style rankings.
- **Ratings per style:** a barber is rated separately for each haircut style.
- **Hair type:** photos are tagged with the customer's hair type (curly, straight, thin, etc.) so users can filter by it.

## Core data model

- `barbers`: profile, bio, current shop
- `shops`: name, address, location
- `barber_shop_history`: the barber's past and current shops
- `photos`: barber, customer, style tags, hair type, verified flag, location, timestamp
- `styles`: low taper, mid fade, buzz, etc.
- `reviews`: per photo or per style

## Build order

1. Next.js website: barber profiles, style search, map (one city first)
2. Barber mobile app: in-app camera, tagging, upload
3. Customer confirmation flow and verified badges
4. Customer mobile app, AI tagging, booking
