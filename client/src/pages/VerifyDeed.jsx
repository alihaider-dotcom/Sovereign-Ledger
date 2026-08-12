import { useState } from 'react'

export default function VerifyDeed() {
  const [deedNumber, setDeedNumber] = useState('')
  const [ownerNic, setOwnerNic] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const verify = async () => {
    if (!deedNumber) return
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/verify-deed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deed_number: deedNumber, owner_national_id: ownerNic || undefined }),
      })
      const data = await res.json()
      setResult(data)
    } catch {
      setResult({ verified: false, reason: 'Network error — could not reach ledger' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-title">Deed Verification Portal</div>
      <div className="page-sub">
        The Truth Anchor — upload a deed number to cross-reference with the Historical Master Ledger
      </div>

      <div className="card" style={{ maxWidth: 540 }}>
        <div className="card-title">◈ Enter Deed Details</div>

        <div className="alert alert-info mb-4">
          <span>ℹ</span>
          <span>
            In a live dispute, a judge uploads the citizen's Stego-Photo to this portal. The system
            extracts hidden GPS + signature metadata and matches them against the Master Ledger.
          </span>
        </div>

        <div className="form-group mb-3">
          <label>Deed Number</label>
          <input
            value={deedNumber}
            onChange={e => setDeedNumber(e.target.value.toUpperCase())}
            placeholder="SL-2026-1234567"
            onKeyDown={e => e.key === 'Enter' && verify()}
          />
        </div>

        <div className="form-group mb-4">
          <label>Owner NIC (optional — for ownership confirmation)</label>
          <input
            value={ownerNic}
            onChange={e => setOwnerNic(e.target.value)}
            placeholder="35202-1234567-8"
            onKeyDown={e => e.key === 'Enter' && verify()}
          />
        </div>

        <button className="btn btn-primary w-full" onClick={verify} disabled={!deedNumber || loading}>
          {loading ? <><span className="spinner" /> Querying Ledger...</> : '◈ Verify Against Master Ledger'}
        </button>
      </div>

      {result && (
        <div className="card" style={{ maxWidth: 540 }}>
          <div className="verification-result">
            <div className="verification-icon">{result.verified ? '✅' : '❌'}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 4 }}>
              {result.verified ? 'Deed Verified' : 'Verification Failed'}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>
              {result.verified
                ? 'Cryptographic signature matches the Master Ledger. This deed is authentic.'
                : result.reason || 'No matching record found. This deed may be forged or invalid.'}
            </div>

            {result.verified && result.parcel && (
              <>
                {result.signature_valid !== undefined && (
                  <div className={`alert ${result.signature_valid ? 'alert-success' : 'alert-error'} mb-3`} style={{ textAlign: 'left' }}>
                    <span>{result.signature_valid ? '✓' : '✗'}</span>
                    State Signature: {result.signature_valid ? 'VALID — Cryptographically intact' : 'INVALID — Document may have been tampered'}
                  </div>
                )}

                {result.owner_match !== null && result.owner_match !== undefined && (
                  <div className={`alert ${result.owner_match ? 'alert-success' : 'alert-error'} mb-3`} style={{ textAlign: 'left' }}>
                    <span>{result.owner_match ? '✓' : '✗'}</span>
                    NIC Match: {result.owner_match ? 'Confirmed — NIC matches registered owner' : 'MISMATCH — NIC does not match ledger record'}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, textAlign: 'left', marginBottom: 16 }}>
                  {[
                    ['Owner', result.parcel.owner_name],
                    ['Block', `#${result.parcel.block_number}`],
                    ['District', result.parcel.district],
                    ['Province', result.parcel.province],
                    ['Area', result.parcel.area_sqm > 0 ? `${(result.parcel.area_sqm / 10000).toFixed(4)} ha` : '—'],
                    ['Registered', new Date(result.parcel.created_at).toLocaleDateString()],
                    ['Status', result.parcel.status],
                  ].map(([l, v]) => (
                    <div key={l}>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 1 }}>{l}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{v}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
