# Sovereign Ledger — v2026.1
### Digital Public Infrastructure · Zero-Trust Cryptographic Land Registry

---

## Quick Start (2 terminals)

### 1. Install all dependencies
```bash
npm run install:all
```

### 2. Terminal A — Start the API server
```bash
npm run server
```
Server runs at **http://localhost:3001**

### 3. Terminal B — Start the React frontend
```bash
npm run client
```
Frontend runs at **http://localhost:3000**

---

## What's Built

### Backend (Node.js + Express)
- **SQLite append-only ledger** via `better-sqlite3`
- **HMAC-SHA256 cryptographic signing** of every deed
- **SHA-256 biometric hashing** — owner NIC + face descriptor
- **GIS bounding-box collision detection** — auto-blocks overlapping plots
- **Dual-official verification** endpoint — Registrar + Re-Verifier roles
- **Full audit log** — every action permanently recorded
- **File upload** for owner portrait (Stego-Photo placeholder)

### Frontend (React + Vite)
- **4-step registration workflow**:
  1. Survey & GIS map (Leaflet + Leaflet.Draw — draw polygons/rectangles)
  2. Owner details + portrait upload
  3. Dual-biometric handshake (select 2 officials, both must scan)
  4. Cryptographic deed issuance with signature display
- **Master Ledger** — searchable, filterable table of all parcels
- **Deed Verification Portal** — enter deed number to verify signature
- **Audit Log** — every system action displayed
- **Dashboard** with live stats

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/stats` | Dashboard statistics |
| GET | `/api/officials` | List all officials |
| POST | `/api/officials/verify` | Simulate biometric scan |
| POST | `/api/gis/collision-check` | Check coordinate overlap |
| POST | `/api/parcels` | Register new parcel (multipart) |
| GET | `/api/parcels` | List all parcels (search/filter) |
| GET | `/api/parcels/:id` | Single parcel + amendments |
| POST | `/api/verify-deed` | Truth Anchor verification |
| GET | `/api/audit-log` | Full audit trail |

---

## Architecture Notes

### Append-Only Ledger
Records in the `parcels` table are **never deleted**. Corrections use `amendment_blocks` that link back to the original, preserving 100% audit history.

### Cryptographic Signing
Each deed signature = `HMAC-SHA256(deed_number + owner_id + biometric_hash + coordinates + timestamp, STATE_PRIVATE_KEY)`

Set `STATE_SIGNING_KEY` env variable in production.

### Biometric Hashing
`SHA-256(national_id + face_descriptor + SALT)` — the salt should be rotated and stored in a HSM in production.

### Dual-Biometric Handshake
The API validates that:
- `registrar_id` maps to a `Registrar` role official
- `reverifier_id` maps to a `Re-Verifier` role official
- Both are different people

---

## Next Steps to Production

1. **Replace bounding-box collision** with proper PostGIS polygon overlap queries
2. **Neural Steganography Mint** — implement actual LSB/DCT steganographic encoding on the portrait
3. **Hardware Security Module (HSM)** — move `STATE_SIGNING_KEY` to AWS CloudHSM or Thales
4. **Real biometric hardware** — integrate with fingerprint/iris scanner SDK
5. **Distributed replication** — PostgreSQL with multi-region read replicas
6. **4D GIS History Slider** — timeline-based satellite imagery overlay

---

## Seeded Officials

| Name | Role | Badge |
|------|------|-------|
| Ahmad Raza Khan | Registrar | REG-001 |
| Fatima Al-Noor | Registrar | REG-002 |
| Muhammad Tariq | Re-Verifier | VER-001 |
| Ayesha Siddiqui | Re-Verifier | VER-002 |
