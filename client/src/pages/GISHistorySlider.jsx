import { useState, useEffect, useRef, useCallback } from 'react'

// ─── Color palette per parcel (consistent across time) ───────────────────────
const PARCEL_COLORS = [
  '#C9A84C', '#3B82F6', '#2ECC71', '#E74C3C', '#9B59B6',
  '#F39C12', '#1ABC9C', '#E91E63', '#00BCD4', '#FF5722',
]
function parcelColor(index, opacity = 1) {
  const hex = PARCEL_COLORS[index % PARCEL_COLORS.length]
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${opacity})`
}

// ─── Timeline scrubber component ─────────────────────────────────────────────
function TimelineScrubber({ minDate, maxDate, value, onChange, events }) {
  const trackRef = useRef(null)
  const dragging = useRef(false)

  const dateToPercent = (date) => {
    const min = new Date(minDate).getTime()
    const max = new Date(maxDate).getTime()
    const val = new Date(date).getTime()
    if (max === min) return 100
    return Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100))
  }

  const percentToDate = useCallback((pct) => {
    const min = new Date(minDate).getTime()
    const max = new Date(maxDate).getTime()
    return new Date(min + (pct / 100) * (max - min)).toISOString()
  }, [minDate, maxDate])

  const handleTrackClick = (e) => {
    const rect = trackRef.current.getBoundingClientRect()
    const pct = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))
    onChange(percentToDate(pct))
  }

  const handleMouseDown = (e) => {
    dragging.current = true
    e.preventDefault()
  }

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current || !trackRef.current) return
      const rect = trackRef.current.getBoundingClientRect()
      const pct = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))
      onChange(percentToDate(pct))
    }
    const onUp = () => { dragging.current = false }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [percentToDate, onChange])

  const currentPct = dateToPercent(value)

  return (
    <div style={{ padding: '0 8px' }}>
      {/* Track */}
      <div
        ref={trackRef}
        onClick={handleTrackClick}
        style={{
          position: 'relative', height: 6, background: 'var(--ink-border)',
          borderRadius: 3, cursor: 'pointer', margin: '20px 0 8px',
        }}
      >
        {/* Fill */}
        <div style={{
          position: 'absolute', left: 0, top: 0, height: '100%',
          width: `${currentPct}%`, background: 'var(--gold)',
          borderRadius: 3, transition: 'width 0.05s',
        }} />

        {/* Event dots */}
        {events.map((ev, i) => (
          <div
            key={i}
            title={`${ev.type}: ${new Date(ev.date).toLocaleDateString()}`}
            style={{
              position: 'absolute', top: '50%', transform: 'translate(-50%, -50%)',
              left: `${dateToPercent(ev.date)}%`,
              width: 8, height: 8, borderRadius: '50%',
              background: ev.type === 'REGISTRATION' ? 'var(--green)' : ev.type === 'AMENDMENT' ? 'var(--amber)' : 'var(--blue)',
              border: '1px solid var(--ink)',
              zIndex: 2, pointerEvents: 'none',
            }}
          />
        ))}

        {/* Thumb */}
        <div
          onMouseDown={handleMouseDown}
          style={{
            position: 'absolute', top: '50%', transform: 'translate(-50%, -50%)',
            left: `${currentPct}%`,
            width: 18, height: 18, borderRadius: '50%',
            background: 'var(--gold)', border: '2px solid var(--ink)',
            cursor: 'grab', zIndex: 3,
            boxShadow: '0 0 0 3px rgba(201,168,76,0.3)',
            transition: dragging.current ? 'none' : 'left 0.05s',
          }}
        />
      </div>

      {/* Date labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)' }}>
        <span>{new Date(minDate).toLocaleDateString()}</span>
        <span style={{ color: 'var(--gold-light)', fontWeight: 500, fontSize: 12 }}>
          📅 {new Date(value).toLocaleString()}
        </span>
        <span>Now</span>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 8, fontSize: 10, color: 'var(--text-muted)' }}>
        {[['var(--green)', 'Registration'], ['var(--amber)', 'Amendment'], ['var(--blue)', 'Audit Event']].map(([color, label]) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Parcel history panel (right sidebar) ────────────────────────────────────
function ParcelHistoryPanel({ parcelId, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!parcelId) return
    setLoading(true)
    fetch(`/api/gis/parcel-timeline/${parcelId}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [parcelId])

  const typeStyle = {
    REGISTRATION: { bg: 'var(--green-dim)', color: 'var(--green)', icon: '⊕' },
    AMENDMENT: { bg: 'rgba(245,158,11,0.15)', color: 'var(--amber)', icon: '⊟' },
    AUDIT: { bg: 'var(--blue-dim)', color: 'var(--blue)', icon: '≡' },
  }

  return (
    <div style={{
      width: 320, background: 'var(--ink-surface)', borderLeft: '1px solid var(--ink-border)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--ink-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--gold-light)' }}>
          Parcel Timeline
        </div>
        <button className="btn btn-ghost" style={{ padding: '3px 8px', fontSize: 12 }} onClick={onClose}>✕</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
            <div className="spinner" style={{ margin: '0 auto 8px' }} />
            Loading timeline...
          </div>
        ) : data ? (
          <>
            {/* Parcel summary */}
            <div style={{ background: 'var(--ink)', borderRadius: 6, padding: 12, marginBottom: 16, border: '1px solid var(--ink-border)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Current State</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gold-light)', marginBottom: 4 }}>{data.parcel.deed_number}</div>
              <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{data.parcel.owner_name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{data.parcel.district}, {data.parcel.province}</div>
              <div style={{ marginTop: 6 }}>
                <span className={`badge badge-${data.parcel.status}`}>{data.parcel.status}</span>
              </div>
            </div>

            {/* Timeline events */}
            <div style={{ position: 'relative' }}>
              {/* Vertical line */}
              <div style={{ position: 'absolute', left: 14, top: 0, bottom: 0, width: 1, background: 'var(--ink-border)' }} />

              {data.timeline.map((event, i) => {
                const style = typeStyle[event.type] || typeStyle.AUDIT
                return (
                  <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 14, position: 'relative' }}>
                    {/* Icon */}
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                      background: style.bg, color: style.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 600, zIndex: 1,
                      border: `1px solid ${style.color}`,
                    }}>
                      {style.icon}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, paddingTop: 2 }}>
                      <div style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 500, marginBottom: 2 }}>
                        {event.description}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {new Date(event.date).toLocaleString()}
                      </div>
                      {event.type === 'AMENDMENT' && (
                        <div style={{ fontSize: 10, color: 'var(--amber)', marginTop: 2 }}>
                          By: {event.amended_by}
                        </div>
                      )}
                      {event.type === 'AUDIT' && (
                        <div style={{ fontSize: 10, color: 'var(--blue)', marginTop: 2 }}>
                          {event.actor}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Failed to load timeline.</div>
        )}
      </div>
    </div>
  )
}

// ─── Main 4D GIS History Page ─────────────────────────────────────────────────
export default function GISHistorySlider() {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const layersRef = useRef({}) // parcelId → leaflet layer

  const [dateRange, setDateRange] = useState(null)
  const [currentTime, setCurrentTime] = useState(new Date().toISOString())
  const [snapshot, setSnapshot] = useState([])
  const [allEvents, setAllEvents] = useState([])
  const [selectedParcelId, setSelectedParcelId] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playSpeed, setPlaySpeed] = useState(1000)
  const playRef = useRef(null)
  const [stats, setStats] = useState({ total: 0, amendments: 0 })
  const [mapReady, setMapReady] = useState(false)

  // Fetch date range on mount
  useEffect(() => {
    fetch('/api/gis/date-range')
      .then(r => r.json())
      .then(d => {
        setDateRange(d)
        // Start slider at present
        setCurrentTime(new Date().toISOString())

        // Collect all timeline events for the scrubber dots
        fetch('/api/parcels')
          .then(r => r.json())
          .then(pd => {
            const events = (pd.parcels || []).map(p => ({
              type: 'REGISTRATION', date: p.created_at, parcel_id: p.id,
            }))
            setAllEvents(events)
          })
      })
  }, [])

  // Init Leaflet map
  useEffect(() => {
    if (mapInstanceRef.current || !mapRef.current) return

    import('leaflet').then(L => {
      const map = L.map(mapRef.current, { zoomControl: true }).setView([30.3753, 69.3451], 5)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map)

      mapInstanceRef.current = map
      setMapReady(true)
    })

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  // Fetch snapshot whenever time changes
  useEffect(() => {
    if (!currentTime) return
    fetch(`/api/gis/snapshot?timestamp=${encodeURIComponent(currentTime)}`)
      .then(r => r.json())
      .then(d => {
        setSnapshot(d.parcels || [])
        setStats({
          total: d.count || 0,
          amendments: (d.parcels || []).filter(p => p._amendment_count > 0).length,
        })
      })
  }, [currentTime])

  // Update map layers when snapshot changes
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return

    import('leaflet').then(L => {
      const map = mapInstanceRef.current
      const currentIds = new Set(snapshot.map(p => p.id))

      // Remove layers for parcels no longer in snapshot
      for (const [id, layer] of Object.entries(layersRef.current)) {
        if (!currentIds.has(id)) {
          map.removeLayer(layer)
          delete layersRef.current[id]
        }
      }

      // Add/update layers for current snapshot
      snapshot.forEach((parcel, index) => {
        try {
          const coords = JSON.parse(parcel.coordinates)
          const latLngs = coords.map(c => [c.lat, c.lng])
          const color = parcelColor(index)
          const isAmended = parcel._amendment_count > 0
          const isSelected = parcel.id === selectedParcelId

          if (layersRef.current[parcel.id]) {
            map.removeLayer(layersRef.current[parcel.id])
          }

          const polygon = L.polygon(latLngs, {
            color: isSelected ? '#ffffff' : color,
            fillColor: color,
            fillOpacity: isSelected ? 0.5 : 0.25,
            weight: isSelected ? 3 : isAmended ? 2 : 1.5,
            dashArray: isAmended ? '6 3' : null,
          })

          // Popup
          polygon.bindPopup(`
            <div style="font-family:system-ui;font-size:13px;min-width:180px">
              <div style="font-weight:600;margin-bottom:4px;color:#C9A84C">${parcel.deed_number}</div>
              <div><strong>Owner:</strong> ${parcel.owner_name}</div>
              <div><strong>District:</strong> ${parcel.district}, ${parcel.province}</div>
              <div><strong>Block:</strong> #${parcel.block_number}</div>
              ${isAmended ? `<div style="color:#F59E0B;margin-top:4px">⚠ ${parcel._amendment_count} amendment(s)</div>` : ''}
              <div style="margin-top:6px;font-size:11px;color:#888">Registered: ${new Date(parcel.created_at).toLocaleDateString()}</div>
            </div>
          `)

          polygon.on('click', () => setSelectedParcelId(parcel.id))

          polygon.addTo(map)
          layersRef.current[parcel.id] = polygon
        } catch {}
      })
    })
  }, [snapshot, mapReady, selectedParcelId])

  // Playback controls
  const startPlay = () => {
    if (!dateRange) return
    setIsPlaying(true)
    const minMs = new Date(dateRange.min_date).getTime()
    const maxMs = new Date(dateRange.max_date || new Date()).getTime()
    const totalMs = Math.max(maxMs - minMs, 1)
    const stepMs = totalMs / 200 // 200 steps

    let current = new Date(currentTime).getTime()
    if (current >= maxMs) current = minMs

    playRef.current = setInterval(() => {
      current += stepMs
      if (current >= maxMs) {
        current = maxMs
        stopPlay()
      }
      setCurrentTime(new Date(current).toISOString())
    }, playSpeed / 10)
  }

  const stopPlay = () => {
    setIsPlaying(false)
    if (playRef.current) { clearInterval(playRef.current); playRef.current = null }
  }

  useEffect(() => () => stopPlay(), [])

  const jumpToNow = () => {
    stopPlay()
    setCurrentTime(new Date().toISOString())
  }

  const jumpToStart = () => {
    stopPlay()
    if (dateRange) setCurrentTime(dateRange.min_date)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 56px)', margin: '-28px -32px', overflow: 'hidden' }}>

      {/* Top bar */}
      <div style={{
        background: 'var(--ink-mid)', borderBottom: '1px solid var(--ink-border)',
        padding: '12px 24px', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 12 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text-primary)' }}>
              4D GIS History Slider
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Scroll through the complete land ownership timeline — drag the slider or press Play
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', alignItems: 'center' }}>
            {/* Stats */}
            {[
              { label: 'Parcels at this time', value: stats.total },
              { label: 'With amendments', value: stats.amendments },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center', background: 'var(--ink-surface)', border: '1px solid var(--ink-border)', borderRadius: 6, padding: '6px 14px' }}>
                <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1 }}>{s.value}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}

            {/* Playback controls */}
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginLeft: 8 }}>
              <button className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: 13 }} onClick={jumpToStart} title="Jump to first record">⏮</button>
              <button
                className={`btn ${isPlaying ? 'btn-danger' : 'btn-primary'}`}
                style={{ padding: '6px 14px', fontSize: 13, minWidth: 70 }}
                onClick={isPlaying ? stopPlay : startPlay}
              >
                {isPlaying ? '⏹ Stop' : '▶ Play'}
              </button>
              <button className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: 13 }} onClick={jumpToNow} title="Jump to now">⏭</button>

              <select
                value={playSpeed}
                onChange={e => setPlaySpeed(Number(e.target.value))}
                style={{ padding: '6px 8px', fontSize: 11, width: 90 }}
              >
                <option value={2000}>Slow</option>
                <option value={1000}>Normal</option>
                <option value={400}>Fast</option>
                <option value={100}>Turbo</option>
              </select>
            </div>
          </div>
        </div>

        {/* Timeline scrubber */}
        {dateRange ? (
          <TimelineScrubber
            minDate={dateRange.min_date}
            maxDate={new Date().toISOString()}
            value={currentTime}
            onChange={setCurrentTime}
            events={allEvents}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: '12px 0', fontSize: 12, color: 'var(--text-muted)' }}>
            {dateRange === null
              ? <><span className="spinner" style={{ marginRight: 8 }} />Loading timeline...</>
              : 'No parcels registered yet. Register some parcels first to see the history slider in action.'}
          </div>
        )}
      </div>

      {/* Map + sidebar */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Map */}
        <div style={{ flex: 1, position: 'relative' }}>
          <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

          {/* Legend overlay */}
          <div style={{
            position: 'absolute', bottom: 20, left: 20, zIndex: 1000,
            background: 'rgba(13,15,20,0.9)', border: '1px solid var(--ink-border)',
            borderRadius: 8, padding: '10px 14px', fontSize: 11,
          }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: 10 }}>Legend</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 24, height: 3, background: 'var(--gold)', borderRadius: 2 }} />
                <span style={{ color: 'var(--text-secondary)' }}>Active parcel</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 24, height: 3, background: 'var(--amber)', borderRadius: 2, backgroundImage: 'repeating-linear-gradient(90deg, var(--amber) 0 4px, transparent 4px 7px)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>Amended parcel</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 24, height: 3, background: '#ffffff', borderRadius: 2 }} />
                <span style={{ color: 'var(--text-secondary)' }}>Selected parcel</span>
              </div>
            </div>
            {snapshot.length === 0 && (
              <div style={{ marginTop: 8, color: 'var(--text-muted)', maxWidth: 160, lineHeight: 1.4 }}>
                No parcels at this point in time. Move the slider forward.
              </div>
            )}
          </div>

          {/* Time badge overlay */}
          <div style={{
            position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)',
            zIndex: 1000, background: 'rgba(13,15,20,0.88)',
            border: '1px solid var(--gold-dim)', borderRadius: 20,
            padding: '5px 14px', fontSize: 12, color: 'var(--gold-light)',
            fontFamily: 'var(--font-mono)', pointerEvents: 'none',
          }}>
            {new Date(currentTime).toLocaleString()} · {stats.total} parcel{stats.total !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Parcel history sidebar */}
        {selectedParcelId && (
          <ParcelHistoryPanel
            parcelId={selectedParcelId}
            onClose={() => setSelectedParcelId(null)}
          />
        )}
      </div>

      {/* Bottom: parcel list at current time */}
      {snapshot.length > 0 && (
        <div style={{
          background: 'var(--ink-mid)', borderTop: '1px solid var(--ink-border)',
          padding: '8px 24px', flexShrink: 0, overflowX: 'auto',
        }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0 }}>
              Parcels at this time:
            </span>
            {snapshot.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setSelectedParcelId(p.id)}
                style={{
                  flexShrink: 0, padding: '4px 10px', borderRadius: 4, border: '1px solid',
                  borderColor: selectedParcelId === p.id ? 'white' : parcelColor(i),
                  background: selectedParcelId === p.id ? parcelColor(i, 0.3) : parcelColor(i, 0.1),
                  color: parcelColor(i), cursor: 'pointer',
                  fontSize: 11, fontFamily: 'var(--font-mono)',
                  transition: 'all 0.15s',
                }}
              >
                {p.deed_number}
                {p._amendment_count > 0 && <span style={{ marginLeft: 4, color: 'var(--amber)' }}>⚠</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
