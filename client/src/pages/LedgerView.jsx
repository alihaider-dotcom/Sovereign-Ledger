import { useState, useEffect } from 'react'

export default function LedgerView() {
  const [parcels, setParcels] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)

  const fetchParcels = () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (statusFilter) params.set('status', statusFilter)

    setLoading(true)
    fetch(`/api/parcels?${params}`)
      .then(r => r.json())
      .then(d => { setParcels(d.parcels || []); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchParcels() }, [search, statusFilter])

  const openDetail = (id) => {
    setSelected(id)
    fetch(`/api/parcels/${id}`)
      .then(r => r.json())
      .then(setDetail)
  }

  return (
    <div>
      <div className="page-title">Master Ledger</div>
      <div className="page-sub">Immutable, append-only record of all registered land parcels</div>

      {/* Filters */}
      <div className="card">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by owner name, deed number, or NIC..."
            style={{ flex: 1 }}
          />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 140 }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="amended">Amended</option>
            <option value="disputed">Disputed</option>
          </select>
          <button className="btn btn-ghost" onClick={fetchParcels}>↻ Refresh</button>
        </div>
      </div>

      {/* Ledger table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            <div className="spinner" style={{ margin: '0 auto 12px' }} />
            Loading ledger...
          </div>
        ) : parcels.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.3 }}>⊞</div>
            <div style={{ color: 'var(--text-muted)' }}>No parcels registered yet.</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              Use "Register Parcel" to add the first entry.
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Block #</th>
                  <th>Deed Number</th>
                  <th>Owner</th>
                  <th>NIC</th>
                  <th>District</th>
                  <th>Area</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {parcels.map(p => (
                  <tr key={p.id} onClick={() => openDetail(p.id)} style={{ cursor: 'pointer' }}>
                    <td className="mono" style={{ color: 'var(--gold-dim)' }}>#{p.block_number}</td>
                    <td className="mono primary">{p.deed_number}</td>
                    <td className="primary">{p.owner_name}</td>
                    <td className="mono">{p.owner_national_id}</td>
                    <td>{p.district}</td>
                    <td className="mono">{p.area_sqm > 0 ? `${(p.area_sqm / 10000).toFixed(4)} ha` : '—'}</td>
                    <td>
                      <span className={`badge badge-${p.status}`}>{p.status}</span>
                    </td>
                    <td className="mono">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td>
                      <button
                        className="btn btn-ghost"
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        onClick={e => { e.stopPropagation(); openDetail(p.id) }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {detail && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: 24,
          }}
          onClick={() => { setDetail(null); setSelected(null) }}
        >
          <div
            style={{
              background: 'var(--ink-surface)', border: '1px solid var(--ink-border)',
              borderRadius: 12, padding: 28, maxWidth: 640, width: '100%',
              maxHeight: '85vh', overflowY: 'auto',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--gold-light)' }}>
                  {detail.parcel.deed_number}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Block #{detail.parcel.block_number} · <span className={`badge badge-${detail.parcel.status}`}>{detail.parcel.status}</span>
                </div>
              </div>
              <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setDetail(null); setSelected(null) }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              {[
                ['Owner', detail.parcel.owner_name],
                ['NIC', detail.parcel.owner_national_id],
                ['District', detail.parcel.district],
                ['Province', detail.parcel.province],
                ['Area', detail.parcel.area_sqm > 0 ? `${(detail.parcel.area_sqm / 10000).toFixed(6)} ha (${detail.parcel.area_sqm.toFixed(2)} m²)` : 'Not recorded'],
                ['Registered', new Date(detail.parcel.created_at).toLocaleString()],
              ].map(([label, value]) => (
                <div key={label}>
                  <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{value}</div>
                </div>
              ))}
            </div>

            <div className="sig-block">
              <span className="label">State Signature</span>{detail.parcel.state_signature}
              <span className="label" style={{ marginTop: 8 }}>Biometric Hash</span>{detail.parcel.owner_biometric_hash}
            </div>

            {detail.amendments?.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Amendment History ({detail.amendments.length})
                </div>
                {detail.amendments.map(a => (
                  <div key={a.id} style={{ background: 'var(--ink)', borderRadius: 6, padding: 12, marginBottom: 8, fontSize: 12 }}>
                    <div style={{ color: 'var(--text-primary)' }}>Amendment #{a.amendment_number} — {a.reason}</div>
                    <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{new Date(a.amended_at).toLocaleString()} by {a.amended_by}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
