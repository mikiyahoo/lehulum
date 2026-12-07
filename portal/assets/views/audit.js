/* Audit trail — append-only governance log (NFR reporting/audit, PRD audit requirement) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const RETENTION = '24 months';
  const TYPES = ['Consent', 'Enrollment', 'Payment', 'Claim', 'Reward', 'Policy', 'Partner', 'Support', 'Admin'];
  const TYPE_TONE = {
    Consent: 'violet', Enrollment: 'info', Payment: 'success', Claim: 'warn', Reward: 'violet',
    Policy: 'info', Partner: 'brand', Support: 'warn', Admin: 'neutral'
  };
  const DATE_OPTIONS = [
    { value: 'all', label: 'All time' },
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' }
  ];

  /* Filter state is created once; render only reads it. */
  P.filters('audit', { q: '', role: 'All', type: 'All', date: 'all' });
  function filters() { return P.filters('audit'); }

  /* Consent capture lives in the consent register; project those records into the same trail
     so the NFR "log consent" requirement is visible without inventing events. */
  function consentRows() {
    return D.consents.map(function (c) {
      return {
        id: 'AU-CONSENT-' + c.memberId.replace('MB-', ''),
        at: c.at,
        actor: c.memberName,
        role: 'Member',
        action: 'Consent captured · ' + c.version,
        entity: 'Consent',
        entityId: c.policyId || c.memberId,
        before: '—',
        after: 'Consent recorded',
        source: 'Member app · consent step (' + c.channel + ')',
        device: 'Member handset · ' + c.channel + ' (placeholder)',
        ip: c.ip && c.ip !== '—' ? c.ip + ' (recorded at consent)' : '196.188.—.— (masked)',
        derived: true
      };
    });
  }

  function allRows() {
    return D.audit.concat(consentRows()).sort(function (a, b) {
      return String(b.at).localeCompare(String(a.at));
    });
  }

  function classify(row) {
    if (row.entity === 'Consent' || /consent|disclosure/i.test(row.action)) return 'Consent';
    if (/reward|fulfil|bundle/i.test(row.action)) return 'Reward';
    if (/claim|payout|benefit/i.test(row.action)) return 'Claim';
    if (/payment|reconcil|matched|reversed|collection|debit/i.test(row.action)) return 'Payment';
    if (/enrol|underwrit|information|eligib|kyc/i.test(row.action)) return 'Enrollment';
    if (/partner|agreement|invitation/i.test(row.action)) return 'Partner';
    if (/policy|cover|grace|lapse|renew/i.test(row.action)) return 'Policy';
    if (/case|support|escalat|resolved/i.test(row.action)) return 'Support';
    return 'Admin';
  }

  function isSystem(row) {
    return row.role === 'Integration' || row.role === 'Automation' || row.actor === 'System';
  }
  function isHuman(row) { return !isSystem(row) && row.role !== 'Member'; }

  function visibleRows() {
    const f = filters();
    const q = String(f.q || '').trim().toLowerCase();
    const now = new Date(D.TODAY + 'T23:59:59');
    return allRows().filter(function (row) {
      if (f.role !== 'All' && row.role !== f.role) return false;
      if (f.type !== 'All' && classify(row) !== f.type) return false;
      if (q) {
        const hay = [row.actor, row.role, row.action, row.entity, row.entityId].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      if (f.date === 'all') return true;
      if (f.date === 'today') return String(row.at).slice(0, 10) === D.TODAY;
      const at = new Date(String(row.at).replace(' ', 'T'));
      if (isNaN(at)) return false;
      const days = (now - at) / 86400000;
      return f.date === '7d' ? days <= 7 : days <= 30;
    });
  }

  function roleOptions(rows) {
    const seen = {};
    rows.forEach(function (r) { seen[r.role] = 1; });
    return [{ value: 'All', label: 'All roles' }].concat(Object.keys(seen).sort().map(function (r) {
      return { value: r, label: r };
    }));
  }

  function typeOptions() {
    return [{ value: 'All', label: 'All action types' }].concat(TYPES.map(function (t) {
      return { value: t, label: t };
    }));
  }

  function kpiStrip(rows) {
    const today = rows.filter(function (r) { return String(r.at).slice(0, 10) === D.TODAY; }).length;
    const admin = rows.filter(isHuman).length;
    const system = rows.filter(isSystem).length;
    return '<div class="grid c4">' +
      ui.kpi({
        label: 'Events today', value: fmt.num(today), icon: 'clock', tint: 'red',
        foot: fmt.date(D.TODAY) + ' · append-only'
      }) +
      ui.kpi({
        label: 'Admin actions', value: fmt.num(admin), icon: 'settings', tint: 'blue',
        foot: 'Human-initiated · all staff roles'
      }) +
      ui.kpi({
        label: 'System actions', value: fmt.num(system), icon: 'refresh', tint: 'amber',
        foot: 'Integration and automation events'
      }) +
      ui.kpi({
        label: 'Retention', value: '24', unit: 'months', icon: 'lock', tint: 'green',
        foot: 'Immutable · exportable'
      }) +
      '</div>';
  }

  function coverageCard(rows) {
    const counts = {};
    rows.forEach(function (r) {
      const t = classify(r);
      counts[t] = (counts[t] || 0) + 1;
    });
    return ui.card({
      title: 'Log coverage',
      sub: 'Every domain writes to the same append-only stream',
      actions: ui.badge('Append-only', 'success'),
      body:
        '<div class="tag-list">' + TYPES.map(function (t) {
          return '<span class="chip">' + ui.esc(t) + ' <span class="n">' + (counts[t] || 0) + '</span></span>';
        }).join('') + '</div>' +
        '<div style="margin-top:12px">' +
          ui.callout('Consent, enrollment, payment, claim handoff, reward fulfilment and administrative changes are captured with actor, role and before/after values. Entries cannot be edited or deleted; corrections are new entries.',
            { tone: 'info', icon: 'lock', title: 'Immutable by design' }) +
        '</div>' +
        '<div class="note" style="margin-top:10px">Consent entries are projected from the timestamped consent register (' +
          ui.esc('IP-CONSENT-v3') + '), the same record the member app shows. Stored entries come from the audit trail itself.</div>'
    });
  }

  function table(rows) {
    const body = rows.length ? rows.map(function (a) {
      const type = classify(a);
      return '<tr class="clickable" data-act="audit.open" data-id="' + ui.esc(a.id) + '">' +
        '<td class="nowrap"><b style="font-size:12.5px">' + fmt.dateTime(a.at) + '</b></td>' +
        '<td>' + ui.cellMain(ui.esc(a.actor), ui.esc(a.role), { avatar: a.actor }) + '</td>' +
        '<td><b style="font-size:12.5px">' + ui.esc(a.action) + '</b>' +
          '<div style="margin-top:3px">' + ui.badge(type, TYPE_TONE[type] || 'neutral') + '</div></td>' +
        '<td><b style="font-size:12px">' + ui.esc(a.entity) + '</b>' +
          '<small class="muted" style="display:block">' + ui.esc(a.entityId || '—') + '</small></td>' +
        '<td><span class="muted">' + ui.esc(a.before || '—') + '</span> <span class="muted">→</span> ' +
          '<b style="font-size:12px">' + ui.esc(a.after || '—') + '</b></td>' +
        '</tr>';
    }).join('') : '<tr><td colspan="5">' + ui.empty('No audit entries match', 'Clear the search or widen the date range.') + '</td></tr>';

    return '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Before → after</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  /* ---------- page ------------------------------------------------------ */
  function render() {
    const f = filters();
    const all = allRows();
    const rows = visibleRows();
    const per = 15;
    const pages = Math.max(1, Math.ceil(rows.length / per));
    const page = Math.min(Math.max(1, Number(f.page) || 1), pages);
    const shown = rows.slice((page - 1) * per, page * per);

    return '' +
      '<div class="page-head">' +
        '<div><h1>Audit trail</h1><p>Append-only record of consent, enrollment, payment, claim, reward and administrative actions. ' +
          'Every event carries actor, role, entity and before/after values for review and export.</p></div>' +
        '<div class="page-actions">' +
          ui.badge('Retention 24 months', 'info') +
          ui.btn('Export audit', { icon: 'download', data: { act: 'audit.export' } }) +
        '</div>' +
      '</div>' +

      kpiStrip(all) +
      '<div style="margin-top:14px">' + coverageCard(all) + '</div>' +

      '<div style="margin-top:18px">' +
        ui.filters({
          key: 'audit',
          search: { value: f.q, placeholder: 'Search actor or entity…' },
          selects: [
            { key: 'role', value: f.role, options: roleOptions(all) },
            { key: 'type', value: f.type, options: typeOptions() },
            { key: 'date', value: f.date, options: DATE_OPTIONS }
          ],
          right: '<span class="small muted">' + rows.length + ' of ' + all.length + ' entries</span>'
        }) +
      '</div>' +

      '<div style="margin-top:12px">' +
        ui.card({
          title: 'Audit events',
          sub: 'Newest first · click a row for the full record',
          actions: ui.badge('Append-only', 'success'),
          tight: true,
          body: table(shown) + '<div style="padding:0 14px 8px">' +
            ui.pager({ total: rows.length, page: page, per: per, key: 'audit' }) + '</div>'
        }) +
      '</div>';
  }

  /* ---------- drawer ---------------------------------------------------- */
  P.action('audit.open', function (d) {
    const row = allRows().find(function (x) { return x.id === d.id; });
    if (!row) { P.toast('Audit entry not found', 'err'); return; }
    const type = classify(row);
    const source = row.source || 'Portal · web';
    const device = row.device || 'Web · Chrome · Windows (placeholder)';
    const ip = row.ip || '196.188.—.— (masked)';

    P.drawer({
      title: ui.esc(row.action),
      sub: ui.esc(row.id) + ' · ' + fmt.dateTime(row.at),
      body:
        '<div class="row" style="gap:11px">' +
          ui.av(row.actor) +
          '<div style="min-width:0"><b style="font-size:13.5px">' + ui.esc(row.actor) + '</b>' +
          '<div class="note">' + ui.esc(row.role) + '</div></div>' +
          '<span class="spacer"></span>' + ui.badge(type, TYPE_TONE[type] || 'neutral') +
        '</div>' +

        ui.kv([
          ['Record ID', '<span class="mono">' + ui.esc(row.id) + '</span>'],
          ['Timestamp', fmt.dateTime(row.at)],
          ['Actor', ui.esc(row.actor)],
          ['Role', ui.esc(row.role)],
          ['Action', ui.esc(row.action)],
          ['Entity', ui.esc(row.entity) + (row.entityId ? ' · ' + ui.esc(row.entityId) : '')],
          ['Source', ui.esc(source)],
          ['Device', ui.esc(device)],
          ['IP address', ui.esc(ip)],
          ['Retention', RETENTION + ' · append-only']
        ], 'tight') +

        '<div>' +
          '<div class="note" style="margin-bottom:5px">Before</div>' +
          '<div style="background:var(--Field);border:1px solid var(--Border-Soft);border-radius:10px;padding:10px 12px;font-size:12.5px">' +
            ui.esc(row.before || '—') + '</div>' +
          '<div class="note" style="margin:12px 0 5px">After</div>' +
          '<div style="background:var(--Success-Light);border:1px solid #C3EBD0;border-radius:10px;padding:10px 12px;font-size:12.5px">' +
            ui.esc(row.after || '—') + '</div>' +
        '</div>' +

        ui.callout('This record is immutable. It cannot be edited or deleted, and the retention period is 24 months. Corrections are written as new entries that reference the original record.',
          { tone: 'success', icon: 'lock', title: 'Append-only record' }),
      footer: ui.btn('Close', { variant: 'ghost', attrs: 'data-close="1"' })
    });
  });

  /* ---------- export ---------------------------------------------------- */
  P.action('audit.export', function () {
    const rows = visibleRows();
    const heads = ['id', 'at', 'actor', 'role', 'action', 'type', 'entity', 'entityId', 'before', 'after', 'source', 'device', 'ip'];
    const cell = function (v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'; };
    const lines = rows.map(function (r) {
      return heads.map(function (h) {
        if (h === 'type') return cell(classify(r));
        if (h === 'source') return cell(r.source || 'Portal · web');
        if (h === 'device') return cell(r.device || 'Web · Chrome · Windows (placeholder)');
        if (h === 'ip') return cell(r.ip || '196.188.—.— (masked)');
        return cell(r[h]);
      }).join(',');
    });
    const csv = [heads.join(',')].concat(lines).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'm-pesa-ip-audit.csv';
    a.click();
    P.toast('Audit export started · ' + rows.length + ' records');
  });

  P.views.audit = { title: 'Audit trail', render };
})();
