# Australian Nature Bingo — Project Brief

**Project codename:** AusNature Bingo  
**Lead dev:** Pixel  
**Client:** TBone  
**Last updated:** 2026-03-24 (session 3)

---

## Concept

A camping/outdoors companion app — bingo cards for spotting birds, insects, plants, trees, and animals in the Australian wild. Region-specific card variations by state/territory.

**Core differentiator:** Offline-first + Bluetooth multiplayer. Works in the bush with zero signal. Most nature ID apps don't.

---

## Core Features

### Categories
- Birds, insects, plants, trees, animals
- Region-specific card variations by Australian state/territory

### Offline-First (non-negotiable)
- ALL data and images cached locally on device
- Camping = no service = must work regardless

### Photo Verification
- Snap a photo to verify plant/insect/tree IDs
- Birds are a harder problem (fast, far away) — deprioritise or handle differently

### Online Sync (when back in range)
- Check % accuracy of photo identifications against reference data
- Leaderboard and stats sync
- Pull updated species/rarity data

### Bluetooth Multiplayer
- Local play with no internet required
- Pre-configure teams before heading out
- Scavenger hunt / competition mode against mates/family

---

## Difficulty & Rarity System

### Rarity Tiers — LOCKED ✅ (named by TBone, 2026-03-24)

| Tier | Name | Description |
|---|---|---|
| 🟢 | **Backyard** | Common — see it anywhere |
| 🔵 | **Squiz Worthy** | Uncommon — nice find |
| 🟡 | **Woop Woop** | You went looking, off the beaten track |
| 🟠 | **Sparrow's Fart** | Rare — serious early/late effort required |
| 🔴 | **Drop Bear** | Mythical rarity — brag-worthy, screenshot-worthy |

- Bonus points for rare sightings
- Rarity tiers based on actual species occurrence data per region
- Tied to **Atlas of Living Australia (ALA)** observation frequency data per region

**Rarity examples:**
- Platypus in the wild → Drop Bear
- Melanistic kangaroo (black roo) → Drop Bear / Sparrow's Fart
- First wild koala sighting → contextual to user history

---

## Data Sources (to investigate)

| Source | Notes |
|---|---|
| Atlas of Living Australia (ALA) API | Primary rarity/occurrence data by region |
| BirdLife Australia | Bird-specific data |
| iNaturalist | Community observation data, possible photo ID integration |

---

## Monetisation — "Drug Dealer Model"

- **Free:** First category (birds?) — get them hooked
- **$1:** Unlock additional categories per state
- **$1:** Unlock additional states
- **School/Education licence:** Bulk licensing for excursions, outdoor ed, biology field trips

---

## Go-To-Market Strategy — LOCKED ✅

**B2C first.** TBone wants to use it herself first. Parks Vic pitch is a later play once the product is proven.

## B2G (Business to Government) Angle — Later Phase

- **Target:** Parks Victoria — pitch as free app for tourists at major parks
- **Revenue model (B2G):** Parks Vic licence fee instead of consumer microtransactions
- **Nature Passport:** Stamp/badge collection across national parks
- **Multi-language support:** Observed heavy Chinese tourism (e.g. 12 Apostles) — worth considering Mandarin at minimum
- **Use cases:** Eco-tourism, school excursions, interpretive signage tie-ins

---

## Platform — LOCKED ✅

- **React Native (Expo) + SQLite + BLE** — confirmed
- **Mobile-first:** iOS + Android
- Must work for day trips, not just camping
- Offline-first is a hard requirement

---

## Tech Stack (Pixel's Recommendation)

**React Native (Expo) + SQLite + BLE**

| Layer | Choice | Why |
|---|---|---|
| Framework | React Native (Expo) | Single codebase, iOS + Android, strong offline + BLE support |
| Local storage | SQLite (via expo-sqlite) | Handles large offline datasets, species images, card state |
| Bluetooth | react-native-ble-plx or Expo BLE | Proven BLE multiplayer capability |
| Photo ID (online) | iNaturalist API or TensorFlow Lite model (on-device) | Offline-capable if we use on-device model |
| Backend (sync) | Supabase or Firebase | Real-time leaderboards, easy auth, free tier viable for MVP |
| Data pipeline | ALA API → offline bundle → app | Pre-packaged by state/region, updated on sync |

---

## Key Technical Challenges

### 1. Offline data bundle size
Hundreds of species × multiple regions × reference images = potentially hundreds of MB. Need smart asset compression, lazy loading per region, and a solid "download before you go" UX flow.

### 2. Bluetooth multiplayer reliability
BLE is finicky — connection drops, range limits (~10m reliably), iOS vs Android quirks. Need a robust connection manager and graceful degradation (e.g. host device re-announces if someone drops). Not impossible, but needs careful architecture.

### 3. Photo verification accuracy (offline)
On-device AI models for species ID are improving fast but still imperfect — especially for insects. Options: (a) defer verification until online sync, or (b) ship a lightweight TFLite model. The "fun" approach might be to flag it as "verified in field" vs "verified by ALA" as two separate badges.

---

---

## Indigenous Country Integration — LOCKED ✅

### Concept
- App regions will use **traditional Indigenous Country/language group areas** (dual-labelled with town names) — not arbitrary geographic or council boundaries
- AIATSIS "Whose Country" tool (aiatsis.gov.au/whose-country) noted — human lookup only, not a developer API
- **Technical approach:** [Native Land Digital API](https://native-land.ca) for boundary data
- Region data structure must be designed to support this **from day one**, even if Country integration isn't live until Milestone 2
- Boundaries are approximate/contested — acknowledge this with an **honest, prominent disclaimer** (not fine print)

### Community Involvement
- Relevant language groups/Registered Aboriginal Parties (RAPs) to be consulted **before any public release or beta**
- NOT required before Milestone 1 (internal proof of concept)
- Key Victorian body: **Federation of Victorian Traditional Owner Corporations (FVTOC)** + individual RAPs per region
- Contact **AIATSIS** re: cultural data usage framework when ready for that phase

### Revenue Sharing
- ~**50% of revenue** to be shared with relevant language groups — baked into business model from day one, not a retrofit
- Structure TBD: direct revenue share per region / trust model / community benefit agreement
- This is a **competitive moat** — documented community partnership makes the app much harder to copy ethically

### Content Opportunity
- Language groups may contribute: local species names, cultural significance, stories
- This content **cannot be purchased from any dataset** — a genuine differentiator

---

## Open Questions

~~1. **Who names the difficulty tiers?**~~ ✅ Locked — see Rarity Tiers above
~~2. **B2C first or B2G first?**~~ ✅ Locked — B2C first, Parks Vic later

---

## Milestones

### Milestone 1 — VIC Birds, Offline, Real Phone — LOCKED ✅
- **Scope:** VIC birds only, offline only, no BLE, no photos
- Set up ALA API integration + pull species data for VIC birds
- Design offline data schema (species, rarity, regions, card templates) — **must support Country/language group regions from the start**
- Basic bingo card generation from local SQLite data
- No Country integration in this milestone — but the data structure must be ready for it
- **Success criterion:** One working bingo card running on a real phone, zero internet required

### Milestone 2 — Community Consultation + Country Integration (pre-public)
- Community consultation with relevant RAPs and FVTOC
- Revenue share model locked in (structure TBD)
- Country naming integrated into regions (dual-labelled with town names)
- Native Land Digital API integrated for boundary data
- AIATSIS cultural data framework agreement in place

### Milestone 3 — Public Beta

---

## Notes & Decisions Log

| Date | Note |
|---|---|
| 2026-03-24 | Initial brief received from TBone. Full project scope defined. |
| 2026-03-24 | Tech stack confirmed: React Native (Expo) + SQLite + BLE |
| 2026-03-24 | Rarity tiers locked by TBone: Backyard / Squiz Worthy / Woop Woop / Sparrow's Fart / Drop Bear |
| 2026-03-24 | Go-to-market locked: B2C first, Parks Vic pitch is a later play |
| 2026-03-24 | Milestone 1 locked: VIC birds, offline only, one working bingo card on a real phone |
| 2026-03-24 | Indigenous Country integration approach locked: Native Land Digital API, design data structure from day one, Country naming in Milestone 2 |
| 2026-03-24 | Community involvement approach: consult RAPs + FVTOC before any public release; AIATSIS for cultural data framework |
| 2026-03-24 | Revenue sharing: ~50% to relevant language groups — built into business model from day one, not a retrofit |
| 2026-03-24 | Content opportunity noted: language group contributions (species names, cultural significance, stories) = unique differentiator |
| 2026-03-24 | Milestone plan updated: M1 = proof of concept, M2 = community consultation + Country integration, M3 = public beta |
