const express = require('express');
const cors = require('cors');
const initSqlJs = require('sql.js');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// Ensure data/uploads dirs exist
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'sovereign_ledger.bin');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);

// ─── DATABASE SETUP (sql.js — pure JavaScript, no C++ required) ─────────────
let db;

function saveDb() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

async function initDb() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS parcels (
      id TEXT PRIMARY KEY,
      block_number INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      owner_national_id TEXT NOT NULL,
      owner_biometric_hash TEXT NOT NULL,
      coordinates TEXT NOT NULL,
      area_sqm REAL NOT NULL,
      district TEXT NOT NULL,
      province TEXT NOT NULL,
      deed_number TEXT NOT NULL,
      state_signature TEXT NOT NULL,
      stego_photo_path TEXT,
      status TEXT DEFAULT 'active'
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS amendment_blocks (
      id TEXT PRIMARY KEY,
      original_parcel_id TEXT NOT NULL,
      amendment_number INTEGER NOT NULL,
      amended_at TEXT NOT NULL,
      amended_by TEXT NOT NULL,
      reason TEXT NOT NULL,
      old_values TEXT NOT NULL,
      new_values TEXT NOT NULL,
      amendment_signature TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      action TEXT NOT NULL,
      actor TEXT NOT NULL,
      parcel_id TEXT,
      timestamp TEXT NOT NULL,
      details TEXT,
      ip_address TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS officials (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      badge_number TEXT NOT NULL,
      biometric_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Seed officials if empty
  const count = db.exec('SELECT COUNT(*) as count FROM officials');
  const officialCount = count[0]?.values[0][0] || 0;

  if (officialCount === 0) {
    const seedOfficials = [
      { id: uuidv4(), name: 'Ahmad Raza Khan', role: 'Registrar', badge: 'REG-001' },
      { id: uuidv4(), name: 'Fatima Al-Noor', role: 'Registrar', badge: 'REG-002' },
      { id: uuidv4(), name: 'Muhammad Tariq', role: 'Re-Verifier', badge: 'VER-001' },
      { id: uuidv4(), name: 'Ayesha Siddiqui', role: 'Re-Verifier', badge: 'VER-002' },
    ];
    for (const o of seedOfficials) {
      const bioHash = crypto.createHash('sha256').update(o.badge + o.name + 'SL_SECRET_2026').digest('hex');
      db.run(
        'INSERT INTO officials (id, name, role, badge_number, biometric_hash, created_at) VALUES (?,?,?,?,?,?)',
        [o.id, o.name, o.role, o.badge, bioHash, new Date().toISOString()]
      );
    }
    saveDb();
  }

  console.log('Database initialized.');
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function dbAll(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  } catch (e) {
    console.error('dbAll error:', e.message);
    return [];
  }
}

function dbGet(sql, params = []) {
  return dbAll(sql, params)[0] || null;
}

function dbRun(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.run(params);
  stmt.free();
  saveDb();
}

function generateDeedNumber() {
  const year = new Date().getFullYear();
  const rand = Math.floor(Math.random() * 9000000) + 1000000;
  return `SL-${year}-${rand}`;
}

function computeParcelSignature(p) {
  const payload = JSON.stringify({
    deed_number: p.deed_number,
    owner_national_id: p.owner_national_id,
    owner_biometric_hash: p.owner_biometric_hash,
    coordinates: p.coordinates,
    created_at: p.created_at,
  });
  return crypto
    .createHmac('sha256', process.env.STATE_SIGNING_KEY || 'SL_STATE_PRIVATE_KEY_2026_PROD')
    .update(payload)
    .digest('hex');
}

function hashBiometric(nationalId, faceDescriptor) {
  return crypto.createHash('sha256')
    .update(nationalId + JSON.stringify(faceDescriptor) + 'SL_BIO_SALT_2026')
    .digest('hex');
}

function getBounds(coords) {
  const lats = coords.map(c => c.lat);
  const lngs = coords.map(c => c.lng);
  return { minLat: Math.min(...lats), maxLat: Math.max(...lats), minLng: Math.min(...lngs), maxLng: Math.max(...lngs) };
}

function boundsOverlap(a, b) {
  return !(a.maxLat < b.minLat || a.minLat > b.maxLat || a.maxLng < b.minLng || a.minLng > b.maxLng);
}

function checkCoordinateCollision(newCoords, excludeId = null) {
  const parcels = dbAll("SELECT id, deed_number, owner_name, coordinates FROM parcels WHERE status != 'amended'");
  const newBounds = getBounds(JSON.parse(newCoords));
  for (const parcel of parcels) {
    if (excludeId && parcel.id === excludeId) continue;
    try {
      const existBounds = getBounds(JSON.parse(parcel.coordinates));
      if (boundsOverlap(newBounds, existBounds)) return { collision: true, conflictsWith: parcel };
    } catch {}
  }
  return { collision: false };
}

function logAudit(action, actor, parcelId, details, ip) {
  dbRun(
    'INSERT INTO audit_log (id, action, actor, parcel_id, timestamp, details, ip_address) VALUES (?,?,?,?,?,?,?)',
    [uuidv4(), action, actor, parcelId || null, new Date().toISOString(), JSON.stringify(details), ip || 'unknown']
  );
}

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// ─── ROUTES ──────────────────────────────────────────────────────────────────

app.get('/api/officials', (req, res) => {
  const officials = dbAll('SELECT id, name, role, badge_number FROM officials');
  res.json({ officials });
});

app.post('/api/officials/verify', (req, res) => {
  const { badge_number } = req.body;
  const official = dbGet('SELECT * FROM officials WHERE badge_number = ?', [badge_number]);
  if (!official) return res.status(404).json({ error: 'Official not found' });

  const scanHash = crypto.createHash('sha256')
    .update(official.badge_number + official.name + 'SL_SECRET_2026')
    .digest('hex');
  const verified = scanHash === official.biometric_hash;

  logAudit('BIOMETRIC_SCAN', official.name, null, { badge: badge_number, result: verified ? 'PASS' : 'FAIL' }, req.ip);
  res.json({ verified, official: { id: official.id, name: official.name, role: official.role, badge_number: official.badge_number } });
});

app.post('/api/gis/collision-check', (req, res) => {
  const { coordinates, exclude_id } = req.body;
  if (!coordinates || !Array.isArray(coordinates) || coordinates.length < 3)
    return res.status(400).json({ error: 'At least 3 coordinate points required' });
  const result = checkCoordinateCollision(JSON.stringify(coordinates), exclude_id);
  res.json(result);
});

app.post('/api/parcels', upload.single('owner_photo'), (req, res) => {
  try {
    const { owner_name, owner_national_id, coordinates, area_sqm, district, province, biometric_descriptor, registrar_id, reverifier_id } = req.body;

    if (!owner_name || !owner_national_id || !coordinates || !registrar_id || !reverifier_id)
      return res.status(400).json({ error: 'Missing required fields' });

    const registrar = dbGet("SELECT * FROM officials WHERE id = ? AND role = 'Registrar'", [registrar_id]);
    const reverifier = dbGet("SELECT * FROM officials WHERE id = ? AND role = 'Re-Verifier'", [reverifier_id]);
    if (!registrar || !reverifier)
      return res.status(400).json({ error: 'Invalid officials: requires one Registrar and one Re-Verifier' });

    const collision = checkCoordinateCollision(coordinates);
    if (collision.collision)
      return res.status(409).json({ error: 'Coordinate collision detected', conflictsWith: collision.conflictsWith });

    const bioDescriptor = biometric_descriptor ? JSON.parse(biometric_descriptor) : { timestamp: Date.now() };
    const bioHash = hashBiometric(owner_national_id, bioDescriptor);

    const lastBlock = dbGet('SELECT MAX(block_number) as max_block FROM parcels');
    const blockNumber = (lastBlock?.max_block || 0) + 1;

    const parcelId = uuidv4();
    const deedNumber = generateDeedNumber();
    const createdAt = new Date().toISOString();

    const signature = computeParcelSignature({
      deed_number: deedNumber, owner_national_id, owner_biometric_hash: bioHash,
      coordinates, created_at: createdAt,
    });

    dbRun(
      `INSERT INTO parcels (id, block_number, created_at, owner_name, owner_national_id, owner_biometric_hash, coordinates, area_sqm, district, province, deed_number, state_signature, stego_photo_path, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'active')`,
      [parcelId, blockNumber, createdAt, owner_name, owner_national_id, bioHash, coordinates,
       parseFloat(area_sqm) || 0, district || '', province || '', deedNumber, signature,
       req.file ? `/uploads/${req.file.filename}` : null]
    );

    logAudit('PARCEL_REGISTERED', `${registrar.name} + ${reverifier.name}`, parcelId,
      { deed_number: deedNumber, owner: owner_name, block: blockNumber }, req.ip);

    res.status(201).json({
      success: true,
      parcel: { id: parcelId, block_number: blockNumber, deed_number: deedNumber, owner_name,
        owner_biometric_hash: bioHash, state_signature: signature, created_at: createdAt,
        stego_photo_path: req.file ? `/uploads/${req.file.filename}` : null },
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/parcels', (req, res) => {
  const { status, search } = req.query;
  let parcels;
  if (search) {
    const s = `%${search}%`;
    parcels = dbAll(
      "SELECT * FROM parcels WHERE (owner_name LIKE ? OR deed_number LIKE ? OR owner_national_id LIKE ?) ORDER BY block_number DESC",
      [s, s, s]
    );
  } else if (status) {
    parcels = dbAll('SELECT * FROM parcels WHERE status = ? ORDER BY block_number DESC', [status]);
  } else {
    parcels = dbAll('SELECT * FROM parcels ORDER BY block_number DESC');
  }
  res.json({ parcels, total: parcels.length });
});

app.get('/api/parcels/:id', (req, res) => {
  const parcel = dbGet('SELECT * FROM parcels WHERE id = ?', [req.params.id]);
  if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
  const amendments = dbAll('SELECT * FROM amendment_blocks WHERE original_parcel_id = ? ORDER BY amendment_number', [req.params.id]);
  res.json({ parcel, amendments });
});

app.post('/api/verify-deed', (req, res) => {
  const { deed_number, owner_national_id } = req.body;
  const parcel = dbGet('SELECT * FROM parcels WHERE deed_number = ?', [deed_number]);
  if (!parcel) return res.status(404).json({ verified: false, reason: 'Deed number not found in ledger' });

  const expectedSig = computeParcelSignature({
    deed_number: parcel.deed_number, owner_national_id: parcel.owner_national_id,
    owner_biometric_hash: parcel.owner_biometric_hash, coordinates: parcel.coordinates,
    created_at: parcel.created_at,
  });

  const signatureValid = expectedSig === parcel.state_signature;
  const ownerMatch = owner_national_id ? parcel.owner_national_id === owner_national_id : null;

  logAudit('DEED_VERIFICATION', 'Verification Portal', parcel.id,
    { deed: deed_number, signature_valid: signatureValid, owner_match: ownerMatch }, req.ip);

  res.json({
    verified: signatureValid,
    signature_valid: signatureValid,
    owner_match: ownerMatch,
    parcel: signatureValid ? {
      id: parcel.id, deed_number: parcel.deed_number, owner_name: parcel.owner_name,
      block_number: parcel.block_number, coordinates: JSON.parse(parcel.coordinates),
      district: parcel.district, province: parcel.province, area_sqm: parcel.area_sqm,
      created_at: parcel.created_at, status: parcel.status,
    } : null,
  });
});

app.get('/api/audit-log', (req, res) => {
  const logs = dbAll('SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT 100');
  res.json({ logs });
});

app.get('/api/stats', (req, res) => {
  const total = dbGet('SELECT COUNT(*) as count FROM parcels')?.count || 0;
  const active = dbGet("SELECT COUNT(*) as count FROM parcels WHERE status = 'active'")?.count || 0;
  const today = dbGet("SELECT COUNT(*) as count FROM parcels WHERE date(created_at) = date('now')")?.count || 0;
  const totalArea = dbGet('SELECT SUM(area_sqm) as total FROM parcels')?.total || 0;
  const recent_activity = dbAll('SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT 5');
  res.json({ total, active, today, total_area_sqm: totalArea, recent_activity });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../client/dist/index.html')));
}

// ─── START ────────────────────────────────────────────────────────────────────
initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`\n╔══════════════════════════════════════════╗`);
    console.log(`║   SOVEREIGN LEDGER API  —  v2026.1       ║`);
    console.log(`║   Zero-Trust Cryptographic Sovereignty   ║`);
    console.log(`╠══════════════════════════════════════════╣`);
    console.log(`║   Server : http://localhost:${PORT}           ║`);
    console.log(`║   DB     : ./server/data/sovereign_ledger.bin ║`);
    console.log(`╚══════════════════════════════════════════╝\n`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

// ─── 4D GIS HISTORY ROUTES ────────────────────────────────────────────────────
require('./gis-history')(app, dbAll, dbGet);
