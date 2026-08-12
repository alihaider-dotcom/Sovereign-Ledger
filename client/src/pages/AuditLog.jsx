import { useState, useEffect } from 'react'

const ACTION_COLORS = {
  PARCEL_REGISTERED: 'badge-active',
  BIOMETRIC_SCAN: 'badge-amended',
  DEED_VERIFICATION: 'badge-pending',
  AMENDMENT: 'badge-disputed',
}

export default function AuditLog() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/audit-log')
      .then(r => r.json())
      .then(d => { setLogs(d.logs || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="page-title">Audit Log</div>
      <div className="page-sub">
        Complete immutable record of all system actions — every scan, registration, and verification
      </div>

      <div className="alert alert-info mb-4" style={{ maxWidth: 680 }}>
        <span>⊞</span>
        <span>
          The audit log is append-only and cryptographically linked. Every action — including failed
          biometric scans — is permanently recorded for governance and anti-corruption oversight.
        </span>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            <div className="spinner" style={{ margin: '0 auto 12px' }} />
            Loading audit log...
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
            No audit entries yet.
          </div>
        ) : (
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Parcel ID</th>
                <th>Details</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => {
                let details = {}
                try { details = JSON.parse(log.details || '{}') } catch {}
                return (
                  <tr key={log.id}>
                    <td>
                      <span className={`badge ${ACTION_COLORS[log.action] || 'badge-pending'}`}>
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="primary">{log.actor}</td>
                    <td className="mono" style={{ fontSize: 10 }}>
                      {log.parcel_id ? log.parcel_id.slice(0, 8) + '...' : '—'}
                    </td>
                    <td style={{ maxWidth: 200 }}>
                      {details.deed_number && (
                        <span className="mono" style={{ fontSize: 10, color: 'var(--gold-dim)' }}>
                          {details.deed_number}
                        </span>
                      )}
                      {details.result && (
                        <span className={`badge ${details.result === 'PASS' ? 'badge-active' : 'badge-disputed'}`} style={{ marginLeft: 4 }}>
                          {details.result}
                        </span>
                      )}
                      {details.owner && (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}> {details.owner}</span>
                      )}
                    </td>
                    <td className="mono text-muted" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
