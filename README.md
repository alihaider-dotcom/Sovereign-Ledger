<div align="center">

# ⊛ Sovereign Ledger

### Digital Public Infrastructure for Cryptographic Land Rights

**Version 2026.1** &nbsp;|&nbsp; Zero-Trust Cryptographic Sovereignty &nbsp;|&nbsp; Dual-Trust Architecture

[![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

> *"Not just software — a digital anchor for human rights. Replace the fragility of paper and the vulnerability of databases with the absolute certainty of mathematics."*

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Core Features](#-core-features)
- [System Architecture](#-system-architecture)
- [Prerequisites](#-prerequisites)
- [Installation & Setup](#-installation--setup)
- [Running the Application](#-running-the-application)
- [Project Structure](#-project-structure)
- [API Reference](#-api-reference)
- [Module Guide](#-module-guide)
- [Security Model](#-security-model)
- [Troubleshooting](#-troubleshooting)
- [Tech Stack](#-tech-stack)
- [Future Roadmap](#-future-roadmap)

---

## 🌍 Overview

Sovereign Ledger (SL) is a **Digital Public Infrastructure (DPI)** system that permanently solves the problem of land registry corruption, forgery, and record destruction. It operates on a **Dual-Trust Architecture**:

| Pillar | Who Holds It | What It Contains |
|--------|-------------|-----------------|
| **Institutional Pillar** | The State | GIS-synced, HMAC-SHA256-signed, append-only master ledger on distributed nodes |
| **Individual Pillar** | The Citizen | A *Stego-Photo* — a personal photo carrying encrypted deed metadata invisible to the human eye |

These two pillars are **mathematically tethered**. Neither can be forged independently without breaking the other. Even if government infrastructure is destroyed, the citizen's Stego-Photo alone proves ownership — and vice versa.

---

## ✨ Core Features

### 🗺 4D Spatiotemporal GIS Engine
- Draw land parcel polygons on a live satellite map
- **Real-time collision detection** — automatically blocks any registration overlapping an existing verified parcel
- **History Slider** — drag through time to see who owned what parcel at any point in history
- Animated playback mode for full district-level ownership evolution

### 🖼 Neural Steganography Mint
- Encodes encrypted deed metadata **invisibly** into owner portrait photographs
- Uses **LSB (Least Significant Bit)** pixel injection — change of ±1 intensity unit, imperceptible to the human eye
- **XOR encryption** using deed number as the cipher key
- **SHA-256 pixel fingerprint** tamper detection — any crop, filter, or edit instantly flagged
- Runs entirely **in-browser** via Web Crypto API — sensitive data never transits a network during encoding

### 📒 Append-Only Historical Ledger
- Records are **never deleted** — structurally immutable
- Errors corrected via **Amendment Blocks** linked to original entries
- Every deed carries an **HMAC-SHA256 state signature** — database tampering is mathematically detectable
- Full audit trail of every action in the system

### 🔐 Dual-Biometric Handshake
- Registration requires **simultaneous biometric sign-off** from:
  - A **Registrar** (primary official)
  - A **Re-Verifier** (secondary official)
- Single-official corruption is **structurally impossible** — collusion between two officials is required
- All scans permanently logged to the audit trail

### ⚖ Truth Anchor — Conflict Resolution
- A judge uploads the citizen's Stego-Photo to the Verification Portal
- System extracts hidden GPS coordinates and deed data
- Compares against the Master Ledger signature
- **Dispute resolved in seconds** — not years

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      CITIZEN LAYER                          │
│  React 18 + Vite  │  Leaflet.js GIS  │  Web Crypto API     │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP REST
┌──────────────────────────▼──────────────────────────────────┐
│                        API LAYER                            │
│        Node.js + Express  │  Multer  │  CORS               │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                  CRYPTOGRAPHY LAYER                         │
│  HMAC-SHA256 Signing  │  SHA-256 Bio Hash  │  LSB Stego     │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                      DATA LAYER                             │
│   sql.js SQLite (append-only)  │  Audit Log  │  Officials   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🛠 Prerequisites

Before running Sovereign Ledger, ensure the following are installed on your machine:

| Requirement | Minimum Version | Check Command | Download |
|-------------|----------------|---------------|----------|
| **Node.js** | v18.0.0+ | `node -v` | [nodejs.org](https://nodejs.org) |
| **npm** | v8.0.0+ | `npm -v` | Included with Node.js |
| **Git** *(optional)* | Any | `git --version` | [git-scm.com](https://git-scm.com) |

> ⚠️ **Windows users:** No Visual Studio C++ build tools are required. Sovereign Ledger uses `sql.js` (pure JavaScript SQLite) specifically to avoid native compilation issues.

---

## 📦 Installation & Setup

### Step 1 — Get the Project

**Option A — Download ZIP** *(recommended)*
1. Download `sovereign-ledger-complete.zip` from the project source
2. Right-click → **Extract All**
3. Choose a location (e.g. `C:\Users\YourName\Desktop\`)

**Option B — Clone with Git**
```bash
git clone https://github.com/your-repo/sovereign-ledger.git
cd sovereign-ledger
```

---

### Step 2 — Open in VS Code

1. Open **VS Code**
2. Go to **File → Open Folder**
3. Select the `sovereign-ledger/` folder
4. Confirm the Explorer panel shows:
```
sovereign-ledger/
├── server/
├── client/
├── package.json
└── README.md
```

---

### Step 3 — Install Server Dependencies

Open the VS Code terminal with **Ctrl + `` ` ``** and run:

```bash
npm install
```

This installs:
- `express` — web server framework
- `sql.js` — pure JavaScript SQLite (no C++ needed)
- `multer` — file upload handling
- `uuid` — unique deed number generation
- `cors` — cross-origin request support
- `concurrently` — run both servers at once

Expected output:
```
added 97 packages in 12s
```

---

### Step 4 — Install Frontend Dependencies

```bash
cd client
npm install
```

This installs:
- `react` + `react-dom` — UI framework
- `vite` — fast build tool
- `leaflet` + `react-leaflet` — interactive GIS maps
- `leaflet-draw` — polygon drawing tools

Expected output:
```
added 143 packages in 18s
```

Go back to the root folder:
```bash
cd ..
```

---

## 🚀 Running the Application

You need **two terminals running simultaneously**.

### Terminal 1 — Start the Backend (API Server)

```bash
npm run server
```

You should see:

```
╔══════════════════════════════════════════╗
║   SOVEREIGN LEDGER API  —  v2026.1       ║
║   Zero-Trust Cryptographic Sovereignty   ║
╠══════════════════════════════════════════╣
║   Server : http://localhost:3001         ║
║   DB     : ./server/data/sovereign_ledger.bin ║
╚══════════════════════════════════════════╝

Database initialized.
```

> ✅ Keep this terminal open. The API server runs at **http://localhost:3001**

---

### Terminal 2 — Start the Frontend (React App)

Click the **+** icon in the VS Code terminal panel to open a second terminal, then:

```bash
npm run client
```

You should see:

```
  VITE v5.x.x  ready in 400 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: http://192.168.x.x:3000/
```

> ✅ Keep this terminal open too. The app runs at **http://localhost:3000**

---

### Step 5 — Open in Browser

Navigate to:

```
http://localhost:3000
```

You should see the **Sovereign Ledger Dashboard** with:
- Green collapsible sidebar with all navigation items
- Live statistics cards (Total Parcels, Active Titles, etc.)
- Quick action buttons
- System Online badge in the header

---

### One-Command Shortcut (Both Servers Together)

If you want to start both with a single command:

```bash
npm run dev
```

This uses `concurrently` to run both the backend and frontend in the same terminal.

---

## 📁 Project Structure

```
sovereign-ledger/
│
├── 📄 package.json              ← Root config (server dependencies)
├── 📄 README.md                 ← This file
│
├── 📂 server/
│   ├── 📄 index.js              ← Express server + all API routes
│   └── 📄 gis-history.js        ← 4D GIS history endpoints
│   └── 📂 data/                 ← Created automatically on first run
│       ├── sovereign_ledger.bin ← SQLite database (append-only ledger)
│       └── 📂 uploads/          ← Owner portrait photo storage
│
└── 📂 client/
    ├── 📄 package.json          ← Frontend dependencies
    ├── 📄 vite.config.js        ← Vite + proxy config
    ├── 📄 index.html            ← App entry HTML
    └── 📂 src/
        ├── 📄 App.jsx           ← Navigation + routing
        ├── 📄 index.css         ← Global design system (green/white/red/blue)
        ├── 📄 main.jsx          ← React entry point
        │
        ├── 📂 lib/
        │   └── 📄 steganography.js  ← LSB encode/decode engine
        │
        └── 📂 pages/
            ├── 📄 Dashboard.jsx         ← Live stats + quick actions
            ├── 📄 RegisterParcel.jsx    ← 4-step registration workflow
            ├── 📄 LedgerView.jsx        ← Searchable master ledger
            ├── 📄 GISHistorySlider.jsx  ← 4D timeline map
            ├── 📄 VerifyDeed.jsx        ← Truth Anchor portal
            ├── 📄 SteganographyMint.jsx ← Encode/decode Stego-Photos
            └── 📄 AuditLog.jsx          ← Full audit trail
```

---

## 🔌 API Reference

Base URL: `http://localhost:3001`

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/stats` | Dashboard statistics (total parcels, active, today, area) |

### Officials & Biometrics
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/officials` | List all registered officials with roles |
| `POST` | `/api/officials/verify` | Simulate biometric scan by badge number |

### Land Registration
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/parcels` | Register new parcel (multipart/form-data) |
| `GET` | `/api/parcels` | List all parcels (supports `?search=`, `?status=`) |
| `GET` | `/api/parcels/:id` | Get single parcel with amendment history |

### GIS & History
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/gis/collision-check` | Check coordinate overlap with existing parcels |
| `GET` | `/api/gis/snapshot?timestamp=` | Get all parcels existing at a point in time |
| `GET` | `/api/gis/parcel-timeline/:id` | Full timeline of events for a single parcel |
| `GET` | `/api/gis/date-range` | Min/max dates for the History Slider |

### Verification
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/verify-deed` | Truth Anchor — verify deed signature against ledger |

### Audit
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/audit-log` | Full system audit log (last 100 entries) |

---

## 📖 Module Guide

### 1. Dashboard
The home screen shows live statistics pulled from the ledger. Click any quick action button to navigate directly to a workflow.

### 2. Register Parcel (4-Step Workflow)

| Step | What Happens |
|------|-------------|
| **Step 1 — Survey & Plot** | Draw a polygon on the Leaflet map. The system immediately checks for collisions. Red polygon = blocked. Gold polygon = validated. |
| **Step 2 — Owner Details** | Enter owner name, NIC, district, province. Upload owner portrait (this becomes the Stego-Photo). |
| **Step 3 — Dual Handshake** | Select one Registrar and one Re-Verifier. Both must click "Initiate Biometric Scan" and pass. Only then can you proceed. |
| **Step 4 — Deed Issued** | The system generates a deed number, computes HMAC-SHA256 signature, inserts the immutable record, and displays the full certificate. |

### 3. Master Ledger
Search by owner name, deed number, or NIC. Filter by status (active / amended / disputed). Click any row to open the full detail modal with signature hashes.

### 4. 4D History Slider
- **Drag** the gold scrubber left/right to travel through time
- **▶ Play** animates forward automatically
- **Click any polygon** on the map to open the parcel's full timeline panel on the right
- **Bottom strip** shows all deed numbers active at the current timestamp

### 5. Stego Mint — Encode Tab
1. Upload an owner portrait image
2. Fill in deed number and owner details
3. Click **Mint Stego-Photo**
4. Download the PNG — deed data is now invisibly embedded

### 5. Stego Mint — Decode Tab
1. Upload a Stego-Photo PNG
2. Enter the deed number (this is the decryption key)
3. Click **Extract Hidden Payload**
4. See all embedded fields + pixel fingerprint match result

### 6. Verify Deed (Truth Anchor)
Enter a deed number and optionally the owner's NIC. The system re-computes the HMAC-SHA256 signature and confirms whether it matches the ledger record.

### 7. Audit Log
Every action — biometric scans, registrations, verifications, even failed scans — is permanently recorded here with actor, timestamp, and outcome.

---

## 🔒 Security Model

### How Cryptographic Signing Works

Every deed record generates a signature using:

```
signature = HMAC-SHA256(
  deed_number + owner_national_id + biometric_hash + coordinates + created_at,
  STATE_SIGNING_KEY
)
```

Any modification to the database record will produce a different signature on verification — **tamper is mathematically detectable**.

### How Steganographic Encoding Works

```
1. Compute SHA-256 pixel fingerprint (sample every 4th pixel)
2. Build payload: JSON({ owner, NIC, deed, GPS, fingerprint, timestamp })
3. XOR-encrypt payload with deed_number as key
4. Encode: [MAGIC_HEADER][4-byte length][encrypted payload] → bit stream
5. Inject each bit into LSB of R/G/B channel of every 3rd pixel (±1 intensity)
6. Export as PNG (lossless — JPEG would destroy LSB data)
```

### Pre-seeded Officials

The database is seeded with four test officials on first run:

| Name | Role | Badge |
|------|------|-------|
| Ahmad Raza Khan | Registrar | REG-001 |
| Fatima Al-Noor | Registrar | REG-002 |
| Muhammad Tariq | Re-Verifier | VER-001 |
| Ayesha Siddiqui | Re-Verifier | VER-002 |

### Environment Variable

Set the state signing key in production:

```bash
# Windows
set STATE_SIGNING_KEY=your-secret-key-here

# Mac / Linux
export STATE_SIGNING_KEY=your-secret-key-here
```

> ⚠️ The default key `SL_STATE_PRIVATE_KEY_2026_PROD` is used in development. **Change this before any real deployment.**

---

## 🔧 Troubleshooting

### `Cannot find module 'express'`
```bash
# Run from the sovereign-ledger/ root folder (not inside client/)
npm install
```

### `'vite' is not recognized`
```bash
# Run from inside the client/ folder
cd client
npm install
```

### `better-sqlite3` build error (C++ error on Windows)
You have an old version of the project. Download the latest zip — it uses `sql.js` (pure JavaScript) instead, which requires no C++ build tools.

### Port already in use
```bash
# Kill whatever is using port 3001 (Windows)
netstat -ano | findstr :3001
taskkill /PID <PID_NUMBER> /F

# Mac / Linux
lsof -ti:3001 | xargs kill
```

### Blank white screen at localhost:3000
The backend server is not running. Make sure Terminal 1 shows the Sovereign Ledger banner and is still active.

### Map not loading (grey tiles)
This is normal if you have no internet connection — Leaflet loads map tiles from OpenStreetMap. The app fully works for all non-map features offline. Stego-Photo encoding/decoding works completely offline.

### Database reset (start fresh)
```bash
# Delete the database file — it will be recreated on next server start
del server\data\sovereign_ledger.bin        # Windows
rm server/data/sovereign_ledger.bin         # Mac / Linux
```

---

## 💻 Tech Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Frontend Framework | React | 18 | Component-based UI |
| Build Tool | Vite | 5 | Fast dev server + bundler |
| GIS Mapping | Leaflet.js + Leaflet-Draw | 1.9 | Interactive polygon maps |
| Steganography | Web Crypto API | Browser native | LSB encoding, SHA-256 |
| Backend | Node.js + Express | 18+ / 4.x | REST API server |
| Database | sql.js (SQLite) | 1.12 | Append-only ledger (pure JS) |
| File Upload | Multer | 2.x | Owner photo handling |
| Cryptography | Node.js `crypto` | Built-in | HMAC-SHA256, deed signing |
| ID Generation | uuid | 9.x | Unique parcel and deed IDs |
| Dev Runner | concurrently | 8.x | Run both servers together |

---

## 🗺 Future Roadmap

| Phase | Feature | Status |
|-------|---------|--------|
| Phase 2 | AES-256-GCM encryption (replace XOR) | Planned |
| Phase 2 | Hardware Security Module (HSM) for state key | Planned |
| Phase 2 | PostgreSQL + PostGIS (replace sql.js) | Planned |
| Phase 2 | Real biometric hardware SDK integration | Planned |
| Phase 3 | DCT frequency-domain steganography (JPEG-resilient) | Planned |
| Phase 3 | Historical satellite imagery overlay in GIS | Planned |
| Phase 3 | React Native mobile app for citizens | Planned |
| Phase 3 | Multi-region database replication | Planned |

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">

**Sovereign Ledger** &nbsp;|&nbsp; Department of Computer Science &nbsp;|&nbsp; University of Engineering and Technology, Lahore, Pakistan

*Protecting land rights through the absolute certainty of mathematics.*

</div>
