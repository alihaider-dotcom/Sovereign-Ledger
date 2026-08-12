module.exports = function registerGisHistoryRoutes(app, dbAll, dbGet) {

  app.get('/api/gis/snapshot', (req, res) => {
    const { timestamp } = req.query;
    if (!timestamp) return res.status(400).json({ error: 'timestamp required' });
    const parcels = dbAll(
      'SELECT * FROM parcels WHERE created_at <= ? ORDER BY block_number ASC',
      [timestamp]
    );
    const enriched = parcels.map(p => {
      const amendments = dbAll(
        'SELECT * FROM amendment_blocks WHERE original_parcel_id = ? AND amended_at <= ? ORDER BY amendment_number ASC',
        [p.id, timestamp]
      );
      let state = { ...p };
      for (const a of amendments) {
        try { const nv = JSON.parse(a.new_values); state = { ...state, ...nv, _amended: true, _amendment_reason: a.reason }; } catch {}
      }
      return { ...state, _amendment_count: amendments.length };
    });
    res.json({ parcels: enriched, timestamp, count: enriched.length });
  });

  app.get('/api/gis/parcel-timeline/:id', (req, res) => {
    const parcel = dbGet('SELECT * FROM parcels WHERE id = ?', [req.params.id]);
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
    const amendments = dbAll(
      'SELECT * FROM amendment_blocks WHERE original_parcel_id = ? ORDER BY amendment_number ASC',
      [req.params.id]
    );
    const auditEntries = dbAll(
      'SELECT * FROM audit_log WHERE parcel_id = ? ORDER BY timestamp ASC',
      [req.params.id]
    );
    const timeline = [
      { type: 'REGISTRATION', date: parcel.created_at, block_number: parcel.block_number, deed_number: parcel.deed_number, owner_name: parcel.owner_name, coordinates: parcel.coordinates, description: 'Initial registration — Block #' + parcel.block_number },
      ...amendments.map(a => ({ type: 'AMENDMENT', date: a.amended_at, amendment_number: a.amendment_number, amended_by: a.amended_by, reason: a.reason, description: 'Amendment #' + a.amendment_number + ': ' + a.reason })),
      ...auditEntries.map(e => ({ type: 'AUDIT', date: e.timestamp, action: e.action, actor: e.actor, description: e.action.replace(/_/g, ' ') })),
    ].sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json({ parcel, timeline });
  });

  app.get('/api/gis/date-range', (req, res) => {
    const earliest = dbGet('SELECT MIN(created_at) as min_date FROM parcels');
    const latest = dbGet('SELECT MAX(created_at) as max_date FROM parcels');
    const total = dbGet('SELECT COUNT(*) as count FROM parcels');
    res.json({
      min_date: earliest?.min_date || new Date().toISOString(),
      max_date: latest?.max_date || new Date().toISOString(),
      total_parcels: total?.count || 0,
    });
  });

};
