import { useState, useEffect } from 'react'

export default function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/stats')
      .then(r => r.json())
      .then(d => { setStats(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const features = [
    { icon: '⬡', title: 'Dual-Trust Architecture', desc: 'Institutional ledger + citizen-held Stego-Photo, mathematically tethered.' },
    { icon: '◈', title: 'Cryptographic Signing', desc: 'Every deed carries a unique State HMAC-SHA256 signature. Forgery is mathematically impossible.' },
    { icon: '⊕', title: 'GIS Collision Logic', desc: 'Geometric constraints automatically block any registration overlapping a verified plot.' },
    { icon: '⊞', title: 'Append-Only Ledger', desc: 'Records are never deleted. Errors corrected via Amendment Blocks with full audit trail.' },
    { icon: '◉', title: 'Biometric Anchoring', desc: 'Owner identity embedded in deed hash. Prevents Ghost Sales and identity theft.' },
    { icon: '≡', title: 'Dual-Official Handshake', desc: 'Finalization requires simultaneous biometric sign-off from Registrar + Re-Verifier.' },
  ]

  return (
    <div>
      <div className="page-title">Sovereign Ledger</div>
      <div className="page-sub">Digital Public Infrastructure — Zero-Trust Cryptographic Land Registry</div>

      {/* Stats */}
      <div className="stats-grid">
        {[
          { label: 'Total Parcels', value: loading ? '—' : stats?.total ?? 0, sub: 'Registered in ledger' },
          { label: 'Active Titles', value: loading ? '—' : stats?.active ?? 0, sub: 'Valid & uncontested' },
          { label: 'Registered Today', value: loading ? '—' : stats?.today ?? 0, sub: new Date().toLocaleDateString() },
          { label: 'Total Area', value: loading ? '—' : stats?.total_area_sqm ? `${(stats.total_area_sqm / 10000).toFixed(2)} ha` : '0 ha', sub: 'Hectares recorded' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="card">
        <div className="card-title">⚡ Quick Actions</div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => onNavigate('register')}>
            ⊕ Register New Parcel
          </button>
          <button className="btn btn-ghost" onClick={() => onNavigate('verify')}>
            ◈ Verify a Deed
          </button>
          <button className="btn btn-ghost" onClick={() => onNavigate('ledger')}>
            ⊞ View Master Ledger
          </button>
          <button className="btn btn-ghost" onClick={() => onNavigate('audit')}>
            ≡ Audit Log
          </button>
        </div>
      </div>

      {/* Recent activity */}
      {stats?.recent_activity?.length > 0 && (
        <div className="card">
          <div className="card-title">⊟ Recent Activity</div>
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_activity.map(log => (
                <tr key={log.id}>
                  <td className="primary mono" style={{ fontSize: 11 }}>{log.action}</td>
                  <td>{log.actor}</td>
                  <td className="mono text-muted" style={{ fontSize: 11 }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* System features */}
      <div className="card">
        <div className="card-title">◈ System Architecture</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          {features.map(f => (
            <div
              key={f.title}
              style={{
                background: 'var(--ink)',
                border: '1px solid var(--ink-border)',
                borderRadius: 'var(--radius)',
                padding: '14px 16px',
              }}
            >
              <div style={{ fontSize: 18, marginBottom: 8 }}>{f.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 4 }}>{f.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
