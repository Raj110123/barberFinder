<div align="center">

<img src="docs/images/banner.svg" alt="Barber Finder: find a barber who's already nailed your cut" width="100%">

<br><br>

![Next.js](https://img.shields.io/badge/Next.js_15-141414?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Supabase](https://img.shields.io/badge/Supabase-1C1C1C?style=for-the-badge&logo=supabase&logoColor=3ECF8E)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_+_PostGIS-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

**[The problem](#the-problem) · [Features](#features) · [How it works](#how-it-works) · [Tech stack](#tech-stack) · [Run it locally](#run-it-locally) · [Roadmap](#roadmap)**

</div>

## The problem

You want a low taper. You find a salon with good reviews, but nobody can tell you **which barber** is good at **that cut**. You sit down and hope.

Barber Finder makes the **barber** the main profile, not the salon. You search for a haircut, compare real photos and ratings for that exact style, and get directions. When a barber changes shops, their portfolio goes with them.

> [!NOTE]
> This is an early version. The barbers, shops and reviews in `supabase/seed.sql` are **made-up sample data** set in Mumbai.

## Features

| For customers | For barbers |
| --- | --- |
| 🔍 Search by haircut, from low taper to beard trim (18 styles) | 🪪 Claim a profile with a one-time code, or create one |
| 📍 See barbers near you, sorted by rating for that style | 📸 Upload cuts tagged by style and hair type |
| 💇 Filter by hair type: straight, wavy, curly, coily, thin, receding | 💬 Send customers a confirmation link on WhatsApp |
| ✅ Browse photos confirmed by real customers | 🎒 Keep the same portfolio after changing shops |

## How it works

### Getting a photo verified

```mermaid
sequenceDiagram
    actor B as Barber
    participant A as Barber Finder
    actor C as Customer
    B->>A: Uploads a photo of the cut
    B->>A: Enters the customer's number
    A-->>B: One-time link, valid for 24 hours
    B->>C: Sends the link on WhatsApp
    C->>A: Confirms, rates and picks a hair type
    A->>A: Checks where and when
    A-->>C: Photo is verified
```

A photo is **verified** when the customer confirms it **and** one of these is true:

- it was taken within **150 m of the barber's shop**, or
- the customer confirmed within **1 hour** and **300 m** of where it was taken, which also covers home visits.

Only verified photos are public and count toward rankings.

### Fair rankings

One 5★ review shouldn't beat fifty reviews averaging 4.9★. Each barber's score starts near the overall average and moves toward their own rating as reviews come in (a Bayesian average).

### Privacy

- Phone numbers aren't stored, only a one-way hash and the last two digits.
- The customer's location is checked once and never saved.
- Database access rules (row-level security) control who can read and change data.

## Tech stack

| Layer | Technology | What it does here |
| --- | --- | --- |
| **Website** | [Next.js 15](https://nextjs.org) (App Router), [React 19](https://react.dev) | Pages, server rendering and server actions |
| **Language** | [TypeScript](https://www.typescriptlang.org) | Catches mistakes before the code runs |
| **Styling** | [Tailwind CSS 4](https://tailwindcss.com) | The design system and responsive layout |
| **Database** | [Supabase](https://supabase.com) (PostgreSQL) | Barbers, shops, photos, reviews and access rules |
| **Location** | [PostGIS](https://postgis.net) | "Near me" search and distance checks |
| **Login** | Supabase Auth | Email sign-in links, no passwords |
| **Photos** | Supabase Storage | Private files served through temporary links |
| **Messaging** | WhatsApp click-to-chat links | Free, sent from the barber's own phone |
| **Hosting** | [Vercel](https://vercel.com) | Deploys the site from `main` |

```mermaid
flowchart LR
    V([Visitor]) --> N[Next.js on Vercel]
    N --> D[(PostgreSQL + PostGIS)]
    N --> U[Supabase Auth]
    N --> S[Supabase Storage]
    V -. signs in and uploads photos .-> U & S
```

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer and a free [Supabase](https://supabase.com) project.

**1. Get the code**

```bash
git clone https://github.com/Raj110123/barberFinder.git
cd barberFinder
npm install
```

**2. Set up the database.** In the Supabase SQL Editor, run each file in `supabase/migrations/` in name order. For sample barbers, then run `supabase/seed.sql` once.

**3. Add your settings.** Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in:

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Connect |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Connect |

**4. Allow login.** In Supabase, under Authentication → URL Configuration, add `http://localhost:3000/**` to the redirect URLs.

**5. Start it**

```bash
npm run dev
```

Then open [localhost:3000](http://localhost:3000).

## Project structure

```text
apps/web/              Next.js website
  src/app/             Pages: home, search, profile, dashboard, confirm
  src/components/      Reusable interface pieces
  src/lib/             Search, location, photo and Supabase helpers
supabase/
  migrations/          Database changes, in order
  seed.sql             Made-up sample data
```

## Roadmap

- [x] Style search and weighted rankings
- [x] Barber login, profiles and photo upload
- [x] Customer confirmation through WhatsApp
- [ ] Barbers add their own shop, or a "Comes to you" area
- [ ] Map view in search results
- [ ] Mobile app with an in-app camera (React Native + Expo)
- [ ] AI style tagging and photo similarity search
- [ ] Booking and payments
