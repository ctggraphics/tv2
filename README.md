# Windows Live TV Desktop Client

A premium, full-stack Live TV desktop player application styled with a modern cinema dark aesthetic. Built with **React (Vite) + Tailwind CSS** inside an **Electron** native desktop wrapper. 

This client integrates high-performance HLS (.m3u8) video decoding, license checking, remember-last-channel cache layers, favorites lists, and secure hardware seat validation (Windows HWID).

---

## 🚀 Key Capabilities & Features

1. **Modern TV-Media Interface**: Beautiful dark layout with transparent sliding drawers, glassmorphic panels, and intuitive focus controls reminiscent of modern television media dashboard setups (Apple TV / Android TV).
2. **HLS / M3U8 Streaming Engine**: Low-latency video routing powered by `hls.js`. Includes:
   - Automated expontential back-off stream reconnects on network dropped frames.
   - Fault-tolerance hot-swapping to secondary backup streams.
   - On-screen stream diagnostics (buffer status, active rendering resolution).
3. **Session & Seat Licensing (Windows Device Binding)**:
   - Complete layout of JWT authentication models connecting directly to credentials APIs (`POST /auth/login`).
   - Hardened machine signature seat validation checking unique motherboard hardware fingerprints (HWID) (`POST /auth/validate-device`) to prevent illegal multi-seat token caching.
4. **Local Channel History & Favorites state**: Stored directly in native Windows/Electron persistent storage overlays (`localStorage` with fallbacks).
5. **Vite + Express Proxy Server**: Integrated full-stack API server handling proxying, telemetry routing, and static react bundles perfectly in development and production container stages.

---

## 🛠️ Folder & Component Blueprint

- `/server.ts` &mdash; Production Express full-stack API mocks, proxy pathways, and channel index database.
- `/electron/main.cjs` &mdash; Electron hardware main script managing process creation, title border overrides, and Windows system registry HWID inquiries.
- `/electron/preload.cjs` &mdash; Secure contextual bridge exposing hardware states and IPC command lines to the renderer window.
- `/src/App.tsx` &mdash; Master controller directing routing, filter selections (favorites, recents, query text), and token handshakes.
- `/src/components/HlsPlayer.tsx` &mdash; Dual-stream video layout module linking players directly to underlying `hls.js` instances.
- `/src/components/ChannelCard.tsx` &mdash; Grid items structuring channel logos, active category flags, and scrolling EPG text summaries.
- `/src/components/TitleBar.tsx` &mdash; Glassmorphic frameless border simulating native Windows controls and active subscription status.
- `/src/components/DeveloperConsole.tsx` &mdash; Sliding config sidebar enabling live hot-swapping between the demo server and custom external API gateways.

---

## 💻 Local Setup & Development

### 1. Install Dependencies
Run the base project setup locally:
```bash
npm install
```

### 2. Boot Local Full-Stack Client
Starts both the Express REST API backend and the hot-reloading Vite server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your host browser to test and play. Click **Express Auto-Fill** on the login screen to load the default streaming channels instantly.

---

## 📦 Building a Native Windows Desktop `.exe` Installer

This project includes complete Electron Builder and process configurations, allowing you to compile a standalone, local Windows installer with standard settings.

### Step A: Install Electron Build Packages
Install the required packaging dependencies to your dev-dependencies profile:
```bash
npm install electron electron-builder concurrently wait-on -D
```

### Step B: Run in Native Electron Shell (Local Live Dev)
To run the React web environment inside the desktop shell with a frameless border:
```bash
# Add script launcher helpers to package.json:
# "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:3000 && electron .\""
npm run electron:dev
```

### Step C: Compile the Standalone Windows Installer (`.exe`)
Electron Builder is fully pre-configured in this repository. Ensure `vite` compiles assets before packaging the bundle:
```bash
# Compile and package production code
npm run build
npx electron-builder --win nsis
```

The resulting optimized `.exe` runtime installer will be output ready for distribution inside the `/dist_electron/` folder!

---

## 🔒 Security & REST Gateway Integrations

You can switch gateways in real-time. Toggle the settings gear/icon in the bottom right corner of the dashboard to enter your production API base URL:

- **Login Hook**: `POST /auth/login`
  - Body: `{ username, password, forceHardwareId }`
  - Expected: `{ token, deviceId, user: { id, username } }`
- **Verification Seat Hook**: `POST /auth/validate-device`
  - Body: `{ deviceId, token }`
  - Expected: `{ valid: true, message: string, user: { id } }`
- **Channel Listing Hook**: `GET /channels`
  - Header: `Authorization: Bearer <token>`
- **Active Stream Token Dispatcher**: `GET /channels/stream/:id`
  - Header: `Authorization: Bearer <token>`
