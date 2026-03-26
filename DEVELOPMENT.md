# Drop Bear Bingo — Development Guide

Getting the app running on your Samsung S24 via Expo Go.

---

## Prerequisites

You need these installed on your VPS:
- Node.js v18+ (you have v22 ✅)
- npm v9+ (you have v10 ✅)
- Expo CLI (installed via project deps)

Your phone needs:
- **Expo Go** app (free, Android Play Store)
- Connected to the same WiFi as your VPS **OR** using tunnel mode (recommended for VPS)

---

## Step 1 — Install Expo Go on your S24

1. Open **Google Play Store** on your Samsung S24
2. Search for **"Expo Go"**
3. Install it (it's free, by Expo)
4. Open it once to complete setup

---

## Step 2 — Install ngrok (for tunnel mode on a VPS)

Since your dev machine is a VPS (not on your local network), you need tunnel mode:

```bash
# Install ngrok if not already installed
npm install -g @expo/ngrok
# OR
npm install -g ngrok
```

If `ngrok` is already available on your VPS, skip this.

---

## Step 3 — Start the dev server

SSH into your VPS, then:

```bash
cd /data/.openclaw/workspace/bingo-app/app/drop-bear

# Start Expo with tunnel (works from any VPS, any network)
npx expo start --tunnel
```

You'll see output like:
```
› Metro waiting on exp+drop-bear://...
› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)
```

A **QR code will appear in your terminal**.

---

## Step 4 — Connect your S24

### Option A: Scan QR code with Expo Go (recommended)

1. Open **Expo Go** on your S24
2. Tap **"Scan QR code"**
3. Point your camera at the QR code in the terminal
4. The app will load on your phone (first load may take 30-60 seconds)

### Option B: Scan QR code with Camera app

1. Open your Samsung Camera app
2. Point it at the QR code
3. Tap the notification/link that appears
4. It will open in Expo Go automatically

---

## Step 5 — Using the app

- **Tap any cell** to mark a species as spotted
- **FREE SPACE** in the centre is always marked
- **Colour dots** = rarity tier (see legend at bottom)
- **BINGO!** pops up when you complete a row, column, or diagonal
- **"New Card"** generates a fresh randomised card

---

## Rarity Tiers (for reference)

| Colour | Tier | Description |
|--------|------|-------------|
| 🟢 Green | Backyard | See it anywhere |
| 🔵 Blue | Squiz Worthy | Uncommon — nice find |
| 🟡 Yellow | Woop Woop | You went looking |
| 🟠 Orange | Sparrow's Fart | Rare — effort required |
| 🔴 Red | Drop Bear | Mythical — screenshot-worthy |

---

## Troubleshooting

### "Network response timed out" or can't connect
- Make sure you're using `--tunnel` (not `--lan` or `--localhost`)
- Tunnel requires ngrok — install it with `npm install -g @expo/ngrok`
- Check ngrok isn't blocked on your VPS firewall

### QR code won't scan
- Try increasing terminal font size or zooming in on the QR code
- Alternatively, Expo prints a URL — you can manually enter it in Expo Go

### "Something went wrong" in Expo Go
- Check the terminal for error output
- Common fix: `npm install` then restart the server

### App crashes on launch
- Check you have all deps: `npx expo install expo-sqlite expo-file-system expo-asset`
- Clear Expo Go cache: shake the phone → "Reload"

### Metro bundler stuck
```bash
# Kill and restart
Ctrl+C
npx expo start --tunnel --clear
```

### ngrok "auth token" error
```bash
# Sign up at ngrok.com (free), get a token, then:
ngrok config add-authtoken YOUR_TOKEN
```

---

## Refreshing the app

Any time you save a file on the VPS, Expo Go will **hot reload** automatically.

To do a full reload: shake your S24 → tap **"Reload"**

---

## Re-running the ALA data script

To refresh species data (when ALA API is accessible):

```bash
cd /data/.openclaw/workspace/bingo-app
node scripts/fetch-vic-birds.js
```

Output goes to `src/data/vic-birds.json` — commit the result.

---

## Project Structure

```
drop-bear/
├── App.tsx                    # Entry point
├── app.json                   # Expo config
├── src/
│   ├── types/index.ts         # All TypeScript types
│   ├── db/
│   │   ├── schema.ts          # SQLite schema + helpers
│   │   └── cardGenerator.ts   # Card generation + win detection
│   ├── screens/
│   │   └── BingoCardScreen.tsx # Main bingo screen
│   └── data/
│       └── vic-birds.json     # 60 VIC bird species (build-time)
├── assets/
│   └── species/               # Placeholder for species images (M2+)
└── scripts/
    └── fetch-vic-birds.js     # ALA data pull (build-time, Node.js)
```

---

*Built for M1 — one working bingo card, zero internet required. 🐨*
