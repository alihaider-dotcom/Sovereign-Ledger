import { useState, useEffect, useRef, useCallback } from 'react'

// ─── GIS Map Component (Leaflet) ────────────────────────────────────────────
function GISMapPanel({ coordinates, onCoordinatesChange, onCollisionResult }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const drawnLayerRef = useRef(null)

  useEffect(() => {
    if (mapInstanceRef.current) return

    // Dynamically import Leaflet after mount
    import('leaflet').then(L => {
      import('leaflet-draw').then(() => {
        const map = L.map(mapRef.current).setView([31.5497, 74.3436], 13)

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          className: 'map-tiles',
        }).addTo(map)

        const drawnItems = new L.FeatureGroup()
        map.addLayer(drawnItems)

        const drawControl = new L.Control.Draw({
          draw: {
            polygon: {
              allowIntersection: false,
              shapeOptions: { color: '#C9A84C', fillOpacity: 0.15 },
            },
            rectangle: { shapeOptions: { color: '#C9A84C', fillOpacity: 0.15 } },
            polyline: false, circle: false, circlemarker: false, marker: false,
          },
          edit: { featureGroup: drawnItems },
        })
        map.addControl(drawControl)

        map.on(L.Draw.Event.CREATED, (e) => {
          drawnItems.clearLayers()
          drawnItems.addLayer(e.layer)
          drawnLayerRef.current = e.layer

          const latlngs = e.layer.getLatLngs()[0]
          const coords = latlngs.map(ll => ({ lat: ll.lat, lng: ll.lng }))

          // Calculate area
          const area = L.GeometryUtil
            ? Math.abs(L.GeometryUtil.geodesicArea(latlngs))
            : calculateArea(coords)

          onCoordinatesChange(coords, area)

          // Check collision
          fetch('/api/gis/collision-check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ coordinates: coords }),
          })
            .then(r => r.json())
            .then(result => {
              onCollisionResult(result)
              if (result.collision) {
                e.layer.setStyle({ color: '#E74C3C', fillColor: '#E74C3C', fillOpacity: 0.2 })
              }
            })
        })

        map.on(L.Draw.Event.DELETED, () => {
          onCoordinatesChange([], 0)
          onCollisionResult(null)
        })

        mapInstanceRef.current = map
      })
    })

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  function calculateArea(coords) {
    // Shoelace formula approximation
    let area = 0
    for (let i = 0; i < coords.length; i++) {
      const j = (i + 1) % coords.length
      area += coords[i].lat * coords[j].lng
      area -= coords[j].lat * coords[i].lng
    }
    return Math.abs(area / 2) * 111319 * 111319
  }

  return (
    <div>
      <div className="alert alert-info" style={{ marginBottom: 12 }}>
        <span>🗺</span>
        <span>Use the polygon or rectangle tool to draw the land parcel boundary. The AI Sentry will auto-check for overlaps.</span>
      </div>
      <div ref={mapRef} className="map-container" />
    </div>
  )
}

// ─── Biometric Scanner Simulation ───────────────────────────────────────────
function BiometricScanner({ official, onVerified, label }) {
  const [status, setStatus] = useState('idle') // idle | scanning | verified | failed

  const scan = async () => {
    setStatus('scanning')
    await new Promise(r => setTimeout(r, 1800))

    const res = await fetch('/api/officials/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ badge_number: official.badge_number }),
    })
    const data = await res.json()

    if (data.verified) {
      setStatus('verified')
      onVerified(data.official)
    } else {
      setStatus('failed')
      setTimeout(() => setStatus('idle'), 2000)
    }
  }

  return (
    <div className={`biometric-panel ${status === 'verified' ? 'verified' : status === 'scanning' ? 'pending' : ''}`}>
      <div className={`biometric-circle ${status}`}>
        {status === 'idle' && '👁'}
        {status === 'scanning' && <div className="spinner" />}
        {status === 'verified' && '✓'}
        {status === 'failed' && '✗'}
      </div>
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 2 }}>
        {official.name}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>
        {official.role} · {official.badge_number}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>{label}</div>

      {status !== 'verified' && (
        <button className="btn btn-ghost" style={{ fontSize: 12, padding: '6px 14px' }} onClick={scan} disabled={status === 'scanning'}>
          {status === 'scanning' ? 'Scanning...' : status === 'failed' ? 'Retry Scan' : 'Initiate Biometric Scan'}
        </button>
      )}
      {status === 'verified' && (
        <div style={{ color: 'var(--green)', fontSize: 12, fontWeight: 500 }}>✓ Identity Confirmed</div>
      )}
    </div>
  )
}

// ─── Step indicator ──────────────────────────────────────────────────────────
function Steps({ current }) {
  const steps = [
    { n: 1, name: 'Survey & Plot', desc: 'Draw land boundary' },
    { n: 2, name: 'Owner Details', desc: 'Citizen binding' },
    { n: 3, name: 'Dual Handshake', desc: 'Official sign-off' },
    { n: 4, name: 'Issue Deed', desc: 'Cryptographic mint' },
  ]
  return (
    <div className="workflow-steps">
      {steps.map(s => (
        <div
          key={s.n}
          className={`step ${current === s.n ? 'active' : current > s.n ? 'complete' : ''}`}
        >
          <div className="step-num">{current > s.n ? '✓' : s.n}</div>
          <div className="step-info">
            <div className="step-name">{s.name}</div>
            <div className="step-desc">{s.desc}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function RegisterParcel() {
  const [step, setStep] = useState(1)
  const [officials, setOfficials] = useState([])

  // Step 1 — GIS
  const [coordinates, setCoordinates] = useState([])
  const [areaSqm, setAreaSqm] = useState(0)
  const [collisionResult, setCollisionResult] = useState(null)

  // Step 2 — Owner
  const [ownerData, setOwnerData] = useState({
    owner_name: '', owner_national_id: '', district: '', province: '',
  })
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  // Step 3 — Biometrics
  const [selectedRegistrar, setSelectedRegistrar] = useState('')
  const [selectedReverifier, setSelectedReverifier] = useState('')
  const [verifiedRegistrar, setVerifiedRegistrar] = useState(null)
  const [verifiedReverifier, setVerifiedReverifier] = useState(null)

  // Step 4 — Result
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/officials')
      .then(r => r.json())
      .then(d => setOfficials(d.officials || []))
  }, [])

  const registrars = officials.filter(o => o.role === 'Registrar')
  const reverifiers = officials.filter(o => o.role === 'Re-Verifier')

  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setPhotoFile(file)
    const reader = new FileReader()
    reader.onload = (ev) => setPhotoPreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  const canProceedStep1 = coordinates.length >= 3 && !collisionResult?.collision
  const canProceedStep2 = ownerData.owner_name && ownerData.owner_national_id && ownerData.district && ownerData.province
  const canProceedStep3 = verifiedRegistrar && verifiedReverifier

  const handleSubmit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('owner_name', ownerData.owner_name)
      formData.append('owner_national_id', ownerData.owner_national_id)
      formData.append('coordinates', JSON.stringify(coordinates))
      formData.append('area_sqm', areaSqm)
      formData.append('district', ownerData.district)
      formData.append('province', ownerData.province)
      formData.append('registrar_id', verifiedRegistrar.id)
      formData.append('reverifier_id', verifiedReverifier.id)
      formData.append('biometric_descriptor', JSON.stringify({ timestamp: Date.now(), scan_quality: 0.98 }))
      if (photoFile) formData.append('owner_photo', photoFile)

      const res = await fetch('/api/parcels', { method: 'POST', body: formData })
      const data = await res.json()

      if (!res.ok) throw new Error(data.error)
      setResult(data.parcel)
      setStep(4)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setStep(1); setCoordinates([]); setAreaSqm(0); setCollisionResult(null)
    setOwnerData({ owner_name: '', owner_national_id: '', district: '', province: '' })
    setPhotoFile(null); setPhotoPreview(null)
    setSelectedRegistrar(''); setSelectedReverifier('')
    setVerifiedRegistrar(null); setVerifiedReverifier(null)
    setResult(null); setError(null)
  }

  const PROVINCES = ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Gilgit-Baltistan', 'Azad Kashmir', 'Islamabad Capital Territory']

  return (
    <div>
      <div className="page-title">Register Land Parcel</div>
      <div className="page-sub">4-step guided workflow — High accountability, dual-biometric finalization</div>

      <Steps current={step} />

      {/* ── STEP 1: Survey & GIS ── */}
      {step === 1 && (
        <div className="card">
          <div className="card-title">⊕ Step 1 — Survey & Plot Validation</div>
          <GISMapPanel
            coordinates={coordinates}
            onCoordinatesChange={(c, a) => { setCoordinates(c); setAreaSqm(a) }}
            onCollisionResult={setCollisionResult}
          />

          {collisionResult?.collision && (
            <div className="alert alert-error mt-3">
              <span>⚠</span>
              <div>
                <strong>Collision Detected</strong> — This plot overlaps with Deed <code>{collisionResult.conflictsWith?.deed_number}</code>
                {' '}owned by <strong>{collisionResult.conflictsWith?.owner_name}</strong>. Adjust the boundary to proceed.
              </div>
            </div>
          )}

          {coordinates.length >= 3 && !collisionResult?.collision && (
            <div className="alert alert-success mt-3">
              <span>✓</span>
              <div>
                Plot boundary validated. Area: <strong>{(areaSqm / 10000).toFixed(4)} hectares</strong>
                {' '}({areaSqm.toFixed(0)} m²). No collisions detected.
              </div>
            </div>
          )}

          {coordinates.length >= 3 && (
            <div className="sig-block mt-3">
              <span className="label">Coordinate Hash</span>
              {Array.from(
                new Uint8Array(
                  new TextEncoder().encode(JSON.stringify(coordinates)).buffer
                )
              ).slice(0, 32).map(b => b.toString(16).padStart(2, '0')).join('')}...
            </div>
          )}

          <div className="flex justify-between mt-4">
            <span />
            <button className="btn btn-primary" disabled={!canProceedStep1} onClick={() => setStep(2)}>
              Continue to Owner Details →
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: Owner Details ── */}
      {step === 2 && (
        <div className="card">
          <div className="card-title">◉ Step 2 — Citizen Binding</div>
          <div className="form-grid">
            <div className="form-group">
              <label>Owner Full Name</label>
              <input
                value={ownerData.owner_name}
                onChange={e => setOwnerData(p => ({ ...p, owner_name: e.target.value }))}
                placeholder="Muhammad Ali Khan"
              />
            </div>
            <div className="form-group">
              <label>National Identity Card (NIC)</label>
              <input
                value={ownerData.owner_national_id}
                onChange={e => setOwnerData(p => ({ ...p, owner_national_id: e.target.value }))}
                placeholder="35202-1234567-8"
              />
            </div>
            <div className="form-group">
              <label>District</label>
              <input
                value={ownerData.district}
                onChange={e => setOwnerData(p => ({ ...p, district: e.target.value }))}
                placeholder="Lahore"
              />
            </div>
            <div className="form-group">
              <label>Province</label>
              <select value={ownerData.province} onChange={e => setOwnerData(p => ({ ...p, province: e.target.value }))}>
                <option value="">Select Province</option>
                {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div className="form-group full">
              <label>Owner Portrait (for Stego-Photo)</label>
              <div
                className={`photo-upload-zone ${photoPreview ? 'has-file' : ''}`}
                onClick={() => document.getElementById('photo-input').click()}
              >
                {photoPreview ? (
                  <div>
                    <img src={photoPreview} alt="Owner" className="photo-preview" />
                    <div style={{ marginTop: 10, fontSize: 12, color: 'var(--green)' }}>
                      ✓ Portrait loaded — Steganographic encoding will embed deed metadata into this image
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.5 }}>📷</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Click to upload owner portrait</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                      The Stego-Photo will carry encrypted GPS + title data invisible to the naked eye
                    </div>
                  </div>
                )}
                <input id="photo-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-4">
            <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-primary" disabled={!canProceedStep2} onClick={() => setStep(3)}>
              Continue to Dual Handshake →
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Dual Biometric Handshake ── */}
      {step === 3 && (
        <div className="card">
          <div className="card-title">◈ Step 3 — Dual-Biometric Handshake</div>
          <div className="alert alert-info mb-4">
            <span>ℹ</span>
            <span>
              Both officials must complete biometric verification simultaneously. This is an anti-corruption safeguard —
              no single official can finalize a registration.
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div className="form-group">
              <label>Select Registrar (Primary)</label>
              <select value={selectedRegistrar} onChange={e => { setSelectedRegistrar(e.target.value); setVerifiedRegistrar(null) }}>
                <option value="">— Choose Registrar —</option>
                {registrars.map(o => (
                  <option key={o.id} value={o.id}>{o.name} · {o.badge_number}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Select Re-Verifier (Secondary)</label>
              <select value={selectedReverifier} onChange={e => { setSelectedReverifier(e.target.value); setVerifiedReverifier(null) }}>
                <option value="">— Choose Re-Verifier —</option>
                {reverifiers.map(o => (
                  <option key={o.id} value={o.id}>{o.name} · {o.badge_number}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedRegistrar && selectedReverifier && (
            <div className="biometric-grid">
              <BiometricScanner
                official={officials.find(o => o.id === selectedRegistrar)}
                label="Primary Registrar"
                onVerified={setVerifiedRegistrar}
              />
              <BiometricScanner
                official={officials.find(o => o.id === selectedReverifier)}
                label="Re-Verifier"
                onVerified={setVerifiedReverifier}
              />
            </div>
          )}

          {canProceedStep3 && (
            <div className="alert alert-success mt-4">
              <span>✓</span>
              <strong>Dual-Biometric Handshake Complete</strong> — Both identities confirmed. Registration may proceed.
            </div>
          )}

          {error && (
            <div className="alert alert-error mt-3">
              <span>⚠</span>{error}
            </div>
          )}

          <div className="flex justify-between mt-4">
            <button className="btn btn-ghost" onClick={() => setStep(2)}>← Back</button>
            <button
              className="btn btn-primary"
              disabled={!canProceedStep3 || submitting}
              onClick={handleSubmit}
            >
              {submitting ? <><span className="spinner" /> Minting Deed...</> : '⊕ Finalize & Issue Deed'}
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 4: Deed Issued ── */}
      {step === 4 && result && (
        <div className="card">
          <div className="card-title">✓ Deed Successfully Issued</div>
          <div className="deed-cert">
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Islamic Republic of Pakistan — Sovereign Ledger
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--gold-light)', margin: '8px 0 4px' }}>
              Certificate of Land Title
            </div>
            <div className="deed-cert-number">{result.deed_number}</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Registered to <strong style={{ color: 'var(--text-primary)' }}>{ownerData.owner_name}</strong>
              {' '}· Block #{result.block_number}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 16 }}>
              {new Date(result.created_at).toLocaleString()} · {ownerData.district}, {ownerData.province}
            </div>

            {photoPreview && (
              <div style={{ marginBottom: 16 }}>
                <img src={photoPreview} alt="Owner" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--gold-dim)' }} />
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>Stego-Photo · Metadata Encoded</div>
              </div>
            )}

            <div className="sig-block" style={{ textAlign: 'left', marginTop: 16 }}>
              <span className="label">State Signature (HMAC-SHA256)</span>
              {result.state_signature}
              <span className="label" style={{ marginTop: 8 }}>Biometric Hash</span>
              {result.owner_biometric_hash}
            </div>

            <div className="alert alert-success mt-3" style={{ textAlign: 'left' }}>
              <span>✓</span>
              <div>
                Deed distributed to Government Vault. Stego-Photo queued for citizen delivery.
                This record is permanent and append-only — it can never be deleted.
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-4">
            <button className="btn btn-ghost" onClick={resetForm}>⊕ Register Another Parcel</button>
            <button className="btn btn-primary" onClick={() => window.print()}>⊞ Print Certificate</button>
          </div>
        </div>
      )}
    </div>
  )
}
