import { useState } from 'react'
import Dashboard from './pages/Dashboard.jsx'
import RegisterParcel from './pages/RegisterParcel.jsx'
import LedgerView from './pages/LedgerView.jsx'
import VerifyDeed from './pages/VerifyDeed.jsx'
import AuditLog from './pages/AuditLog.jsx'
import SteganographyMint from './pages/SteganographyMint.jsx'
import GISHistorySlider from './pages/GISHistorySlider.jsx'

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '⬡', section: 'Overview' },
  { id: 'register', label: 'Register Parcel', icon: '⊕', section: 'Operations' },
  { id: 'ledger', label: 'Master Ledger', icon: '⊞', section: 'Operations' },
  { id: 'verify', label: 'Verify Deed', icon: '◈', section: 'Operations' },
  { id: 'history', label: '4D History', icon: '⊛', section: 'Operations' },
  { id: 'stego', label: 'Stego Mint', icon: '◉', section: 'Cryptography' },
  { id: 'audit', label: 'Audit Log', icon: '≡', section: 'Governance' },
]

export default function App() {
  const [page, setPage] = useState('dashboard')

  const pageMap = {
    dashboard: <Dashboard onNavigate={setPage} />,
    register: <RegisterParcel />,
    ledger: <LedgerView />,
    verify: <VerifyDeed />,
    history: <GISHistorySlider />,
    stego: <SteganographyMint />,
    audit: <AuditLog />,
  }

  const sections = [...new Set(NAV.map(n => n.section))]
  const isFullscreen = page === 'history'

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">⊛</div>
          <div>
            <div className="header-logo-text">Sovereign Ledger</div>
            <div className="header-subtitle">Digital Public Infrastructure · v2026.1</div>
          </div>
        </div>
        <div className="header-spacer" />
        <span className="header-badge">● System Online</span>
      </header>

      <nav className="sidebar">
        {sections.map(section => (
          <div key={section}>
            <div className="sidebar-section-label">{section}</div>
            {NAV.filter(n => n.section === section).map(item => (
              <button
                key={item.id}
                className={`nav-item ${page === item.id ? 'active' : ''}`}
                onClick={() => setPage(item.id)}
              >
                <span style={{ fontSize: 16, lineHeight: 1, opacity: 0.9 }}>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        ))}
        <div style={{ flex: 1 }} />
        <div style={{ padding: '16px 20px', borderTop: '1px solid var(--ink-border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            <div style={{ fontFamily: 'var(--font-mono)', marginBottom: 2 }}>Zero-Trust Mode</div>
            <div>Dual-Biometric Enabled</div>
          </div>
        </div>
      </nav>

      <main className={isFullscreen ? '' : 'main-content'} style={isFullscreen ? { overflow: 'hidden' } : {}}>
        {pageMap[page]}
      </main>
    </div>
  )
}
