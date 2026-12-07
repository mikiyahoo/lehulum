/* Enrollments — underwriting queue and decisions (FR-04, FR-05, FR-07) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const TAB = 'enrollments.tab';
  const PER = 5;
  const CONSENT_VERSION = 'IP-CONSENT-v3';
  const RESPONSE_HOURS = 48;

  const TABS = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending review', status: 'Pending review' },
    { key: 'info', label: 'Info requested', status: 'Info requested' },
    { key: 'approved', label: 'Approved', status: 'Approved' },
    { key: 'declined', label: 'Declined', status: 'Declined' }
  ];

  const REASONS = [
    { value: '', label: 'Select a reason…' },
    { value: 'Identity could not be verified', label: 'Identity could not be verified' },
    { value: 'Income evidence insufficient', label: 'Income evidence insufficient' },
    { value: 'Age or occupation outside eligibility', label: 'Age or occupation outside eligibility' },
    { value: 'Duplicate application', label: 'Duplicate application' },
    { value: 'Insurer eligibility rule not met', label: 'Insurer eligibility rule not met' }
  ];

  /* ---------- Lookups & helpers ----------------------------------------- */
  function all() { return D.enrollments; }
  function byId(id) { return all().find(e => e.id === id); }
  function memberOf(e) { return D.members.find(m => m.id === (e && e.memberId)) || null; }
  function pkgOf(e) { return D.packages.find(p => p.id === (e && e.packageId)) || {}; }
  function partnerOf(e) { return D.partners.find(p => p.id === (e && e.partnerId)) || null; }
  function consentOf(e) { return D.consents.find(c => c.memberId === (e && e.memberId)) || null; }
  function isOpen(e) { return e.status === 'Pending review' || e.status === 'Info requested'; }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function parseStamp(iso) { return new Date(String(iso || '').replace(' ', 'T')); }
  function isoStamp(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  /* The demo clock is fixed at 04 Dec 2026 09:30; stamps keep that date with the wall-clock time. */
  function nowStamp() {
    const d = new Date();
    return D.TODAY + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function addHours(iso, hours) {
    const d = parseStamp(iso);
    d.setHours(d.getHours() + hours);
    return isoStamp(d);
  }
  function hoursBetween(fromIso, toIso) {
    const from = parseStamp(fromIso), to = parseStamp(toIso);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) return null;
    return (to - from) / 3600000;
  }

  function slaText(e) {
    if (!isOpen(e)) return 'Closed';
    const h = Number(e.sla) || 0;
    if (h <= 0) return 'Breached';
    return h + 'h left';
  }
  function slaBadge(e) {
    if (!isOpen(e)) return '<span class="muted small">Closed</span>';
    const h = Number(e.sla) || 0;
    if (h <= 0) return ui.badge('Breached', 'danger');
    return ui.badge(h + 'h left', h <= 4 ? 'warn' : 'info');
  }
  function riskBadge(risk) {
    const tone = risk === 'High' ? 'danger' : risk === 'Medium' ? 'warn' : 'success';
    return ui.badge(risk || '—', tone);
  }
  function auditFor(id) {
    return D.audit.filter(a => a.entity === id || (a.entity === 'enrollments' && a.entityId === id));
  }
  function decisionAudit(e) {
    const rows = auditFor(e.id).filter(a => /approv|declin|request/i.test(String(a.action || '')));
    return rows.length ? rows[0] : null;
  }
  function decisionAt(e) {
    if (e.decidedAt) return e.decidedAt;
    const a = decisionAudit(e);
    return a ? a.at : null;
  }
  function decisionActor(e) {
    const a = decisionAudit(e);
    return e.decidedBy || (a ? a.actor : null);
  }
  function decisionHours(e) {
    const at = decisionAt(e);
    if (!at) return null;
    const h = hoursBetween(e.submitted, at);
    return h === null || isNaN(h) || h < 0 ? null : h;
  }
  function avgDecision() {
    const values = [];
    all().forEach(e => {
      const h = decisionHours(e);
      if (h !== null) values.push(h);
    });
    if (!values.length) return null;
    const avg = values.reduce((s, h) => s + h, 0) / values.length;
    return { text: avg < 48 ? Math.round(avg) + 'h' : (avg / 24).toFixed(1) + 'd', n: values.length };
  }
  function approvedRecent(days) {
    return all().filter(e => {
      if (e.status !== 'Approved') return false;
      const h = hoursBetween(e.submitted, D.TODAY + ' 09:30');
      return h !== null && h >= 0 && h <= days * 24;
    }).length;
  }
  function responseDue(e) {
    if (e.responseDue) return e.responseDue;
    const at = decisionAt(e);
    return at ? addHours(at, RESPONSE_HOURS) : null;
  }

  /* ---------- Filtering -------------------------------------------------- */
  function tabCounts() {
    const counts = { all: all().length };
    TABS.forEach(t => {
      if (t.status) counts[t.key] = all().filter(e => e.status === t.status).length;
    });
    return counts;
  }

  function filtered(f, tabKey) {
    const active = TABS.find(t => t.key === tabKey);
    const status = active ? active.status : null;
    const q = String(f.q || '').trim().toLowerCase();
    return all().filter(e => {
      if (status && e.status !== status) return false;
      if (f.partner && f.partner !== 'all') {
        const partnerOk = f.partner === 'individual' ? e.partnerId === null : e.partnerId === f.partner;
        if (!partnerOk) return false;
      }
      if (f.package && f.package !== 'all' && e.packageId !== f.package) return false;
      if (f.kyc && f.kyc !== 'all' && e.kyc !== f.kyc) return false;
      if (q) {
        const m = memberOf(e) || {};
        const hay = (e.id + ' ' + (e.insurerRef || '') + ' ' + (m.name || '') + ' ' + (m.phone || '') + ' ' + (e.owner || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  /* ---------- List ------------------------------------------------------- */
  function pageHead() {
    const pending = all().filter(e => e.status === 'Pending review').length;
    return '<div class="page-head">' +
      '<div><h1>Enrollments</h1><p>' + all().length + ' applications · ' + pending + ' awaiting an underwriting decision. Approve, request information or decline with a reason — every decision writes to the member record.</p></div>' +
      '<div class="page-actions">' +
        ui.btn('Export queue', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'enrollments' } }) +
        ui.btn('Product configuration', { variant: 'ghost', icon: 'layers', data: { go: 'products' } }) +
      '</div>' +
    '</div>';
  }

  function kpiStrip() {
    const pending = all().filter(e => e.status === 'Pending review').length;
    const info = all().filter(e => e.status === 'Info requested').length;
    const avg = avgDecision();
    return '<div class="grid c4">' +
      ui.kpi({ label: 'Pending review', value: pending, icon: 'clipboard', tint: 'amber', foot: 'Awaiting an insurer decision' }) +
      ui.kpi({ label: 'Info requested', value: info, icon: 'clock', tint: 'blue', foot: '48-hour member response window' }) +
      ui.kpi({ label: 'Approved · last 30 days', value: approvedRecent(30), icon: 'checkCircle', tint: 'green', foot: 'Includes auto-approved applications' }) +
      ui.kpi({
        label: 'Avg decision time', value: avg ? avg.text : '—', icon: 'trending', tint: 'violet',
        foot: avg ? avg.n + ' decision' + (avg.n === 1 ? '' : 's') + ' on record' : 'No decisions logged yet'
      }) +
    '</div>';
  }

  function list() {
    const tab = P.tab(TAB, 'all');
    const f = P.filters('enrollments', {});
    const matches = filtered(f, tab);
    const pages = Math.max(1, Math.ceil(matches.length / PER));
    const page = Math.min(Math.max(1, Number(f.page) || 1), pages);
    const paged = matches.slice((page - 1) * PER, page * PER);
    const counts = tabCounts();

    const tabs = ui.tabs(TABS.map(t => ({ key: t.key, label: t.label, count: counts[t.key] })), tab, TAB);

    const partnerOptions = [{ value: 'all', label: 'All partners' }, { value: 'individual', label: 'Individual registration' }]
      .concat(D.partners.map(p => ({ value: p.id, label: p.short })));
    const packageOptions = [{ value: 'all', label: 'All packages' }]
      .concat(D.packages.map(p => ({ value: p.id, label: p.name })));
    const kycOptions = [
      { value: 'all', label: 'All KYC states' },
      { value: 'Verified', label: 'Verified' },
      { value: 'Referral', label: 'Referral' },
      { value: 'Failed', label: 'Failed' },
      { value: 'Not started', label: 'Not started' }
    ];
    const filtersBar = ui.filters({
      key: 'enrollments',
      search: { value: f.q || '', placeholder: 'Search enrollments…' },
      selects: [
        { key: 'partner', value: f.partner || 'all', options: partnerOptions },
        { key: 'package', value: f.package || 'all', options: packageOptions },
        { key: 'kyc', value: f.kyc || 'all', options: kycOptions }
      ],
      right: '<span class="spacer"></span><span class="note">' + matches.length + ' matching</span>'
    });

    const rows = paged.map(e => {
      const m = memberOf(e) || {};
      const pkg = pkgOf(e);
      const partner = partnerOf(e);
      return {
        key: e.id,
        cells: [
          {
            html: '<b class="mono">' + ui.esc(e.id) + '</b>' +
              '<small class="muted" style="display:block">' + ui.esc(e.insurerRef || '—') + '</small>'
          },
          { html: ui.cellMain(ui.esc(m.name || '—'), ui.esc(m.phone || ''), { avatar: m.name || '?' }) },
          { html: partner ? ui.esc(partner.short) : '<span class="muted small">Individual</span>' },
          {
            html: ui.esc(pkg.name || '—') +
              '<small class="muted" style="display:block">' + ui.esc(pkg.version || '') + '</small>'
          },
          {
            html: fmt.date(e.submitted) +
              (e.submitted && e.submitted.indexOf(' ') > 0
                ? '<small class="muted" style="display:block">' + ui.esc(e.submitted.split(' ')[1]) + '</small>'
                : '')
          },
          { html: ui.statusBadge(e.kyc) },
          { html: slaBadge(e) },
          { html: riskBadge(e.risk) },
          { html: ui.statusBadge(e.status) }
        ]
      };
    });

    const table = ui.table({
      columns: [
        { label: 'Enrollment' }, { label: 'Member' }, { label: 'Partner' }, { label: 'Package' },
        { label: 'Submitted' }, { label: 'KYC' }, { label: 'SLA' }, { label: 'Risk' }, { label: 'Status' }
      ],
      rows: rows,
      onRow: true,
      emptyTitle: 'No enrollments match',
      emptyText: 'Adjust the tab or filters to see the underwriting queue.'
    });

    return pageHead() + kpiStrip() +
      '<div style="margin-top:20px">' + tabs + '</div>' +
      '<div style="margin-top:14px">' + filtersBar + '</div>' +
      '<section class="card" style="margin-top:14px">' +
        '<div class="card-head"><div><h3>Underwriting queue</h3>' +
          '<small>' + matches.length + ' application' + (matches.length === 1 ? '' : 's') + ' · decisions update the enrollment and the member record</small></div>' +
          '<div class="spacer">' + ui.badge('SLA countdown', 'neutral') + '</div></div>' +
        '<div class="card-body tight">' + table + '</div>' +
        '<div class="card-foot">' + ui.pager({ total: matches.length, page: page, per: PER, key: 'enrollments' }) + '</div>' +
      '</section>' +
      '<div style="margin-top:14px">' + ui.callout('Approving activates cover on the member and their pending policy. An information request sets a 48-hour response window and keeps the member Application pending. A decline also keeps the member Application pending, with the reason in the member note.', { tone: 'info', icon: 'info', title: 'Decision rules' }) + '</div>';
  }

  /* ---------- Detail ----------------------------------------------------- */
  function timelineItems(e, m, consent) {
    const items = [];
    items.push({
      label: 'Enrollment submitted',
      date: fmt.dateTime(e.submitted),
      body: 'Insurer reference ' + ui.esc(e.insurerRef || '—'),
      done: true
    });
    items.push({
      label: 'Consent captured',
      date: e.consent ? fmt.dateTime(e.consent) : 'Not captured',
      body: consent
        ? CONSENT_VERSION + ' · ' + ui.esc(consent.channel) + ' · ' + ui.esc(consent.ip)
        : 'Consent is required before enrollment',
      done: !!e.consent
    });
    const kycBody = e.kyc === 'Verified'
      ? 'Fayda match and eligibility rules passed.'
      : e.kyc === 'Referral'
        ? 'Referred for manual review — identity or document discrepancy.'
        : e.kyc === 'Failed'
          ? 'Identity check failed; the record must be corrected before approval.'
          : 'No identity check on file.';
    items.push({
      label: 'Identity & eligibility check',
      date: 'KYC ' + ui.esc(e.kyc) + ' · risk ' + ui.esc(e.risk || '—'),
      body: kycBody,
      done: e.kyc === 'Verified',
      tone: e.kyc === 'Verified' ? 'green' : ''
    });

    if (e.status === 'Info requested') {
      const at = decisionAt(e);
      const due = responseDue(e);
      items.push({
        label: 'Information requested',
        date: at ? fmt.dateTime(at) : '—',
        body: ui.esc(e.note || 'More information requested from the member.'),
        done: false
      });
      if (due) {
        items.push({
          label: 'Member response due',
          date: fmt.dateTime(due),
          body: RESPONSE_HOURS + '-hour window from the request',
          done: false
        });
      }
    }

    if (e.status === 'Approved' || e.status === 'Declined') {
      const at = decisionAt(e);
      const actor = decisionActor(e);
      items.push({
        label: 'Decision · ' + ui.esc(e.status),
        date: at ? fmt.dateTime(at) : '—',
        body: (actor ? 'By ' + ui.esc(actor) + ' · ' : '') + ui.esc(e.declineReason || e.note || ''),
        done: e.status === 'Approved',
        tone: e.status === 'Approved' ? 'green' : ''
      });
    }

    if (e.status === 'Pending review') {
      items.push({
        label: 'Awaiting a decision',
        date: 'SLA ' + slaText(e),
        body: 'Owner ' + ui.esc(e.owner || '—') + ' · member ' + ui.esc(m.status || '—'),
        done: false
      });
    }
    return items;
  }

  function decisionPanel(e, m) {
    if (!isOpen(e)) {
      const actor = decisionActor(e);
      return ui.card({
        title: 'Decision',
        sub: 'Recorded in the audit trail',
        body: ui.kv([
          ['Decision', ui.statusBadge(e.status)],
          ['Decided at', decisionAt(e) ? fmt.dateTime(decisionAt(e)) : '—'],
          ['Decided by', actor ? ui.esc(actor) : '—'],
          ['Reason / note', ui.esc(e.declineReason || e.note || '—')],
          ['Member status', ui.statusBadge(m.status || '—')]
        ], 'tight') +
        '<div style="margin-top:12px">' + (e.status === 'Approved'
          ? ui.callout('Cover is active and the policy is no longer pending activation. The member record was updated with the decision.', { tone: 'success', icon: 'checkCircle', title: 'Approved' })
          : ui.callout('The member remains Application pending and the reason is on the member record. The app shows the decision on the enrollment status screen.', { tone: 'warn', icon: 'alert', title: 'Declined' })) + '</div>'
      });
    }
    return ui.card({
      title: 'Decision',
      sub: 'One decision updates the enrollment, the member and the pending policy',
      body: ui.kv([
        ['Current status', ui.statusBadge(e.status)],
        ['Member status', ui.statusBadge(m.status || '—')],
        ['SLA', slaBadge(e)],
        ['Owner', ui.esc(e.owner || 'Unassigned')]
      ], 'tight') +
      '<div style="margin-top:12px">' + ui.callout('Approving sets the member Active and activates the pending policy. Requesting information opens a 48-hour response window. Declining keeps the member Application pending with the reason in the member note.', { tone: 'info', icon: 'info', title: 'What each decision writes' }) + '</div>',
      foot: '<div class="btn-row">' +
        ui.btn('Approve enrollment', { icon: 'check', data: { act: 'enrollments.approve', id: e.id } }) +
        ui.btn('Request information', { variant: 'ghost', icon: 'mail', data: { act: 'enrollments.info', id: e.id } }) +
        ui.btn('Decline', { variant: 'ghost', icon: 'x', data: { act: 'enrollments.decline', id: e.id } }) +
      '</div>'
    });
  }

  function detail(id) {
    const e = byId(id);
    if (!e) {
      return '<div class="page-head"><div><h1>Enrollment not found</h1><p>No application matches “' + ui.esc(id || '') + '”. It may have been archived.</p></div>' +
        '<div class="page-actions">' + ui.btn('Back to queue', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'enrollments' } }) + '</div></div>' +
        '<div class="card">' + ui.empty('Nothing at this reference', 'Open the queue to find the application.') + '</div>';
    }

    const m = memberOf(e) || {};
    const pkg = pkgOf(e);
    const partner = partnerOf(e);
    const consent = consentOf(e);
    const open = isOpen(e);

    const head = '<div class="page-head">' +
      '<div>' +
        '<div class="row wrap" style="gap:8px;margin-bottom:6px">' + ui.statusBadge(e.status) + riskBadge(e.risk) +
          '<span class="badge plain no-dot">' + ui.esc(e.insurerRef || '—') + '</span></div>' +
        '<h1>' + ui.esc(m.name || e.id) + '</h1>' +
        '<p>Enrollment <b class="mono">' + ui.esc(e.id) + '</b> · ' + ui.esc(pkg.name || '—') + ' ' + ui.esc(pkg.version || '') +
          ' · submitted ' + fmt.dateTime(e.submitted) + ' · ' + ui.esc(e.owner || 'Unassigned') + '</p>' +
      '</div>' +
      '<div class="page-actions">' +
        ui.btn('Back to queue', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'enrollments' } }) +
        ui.btn('Open member', { variant: 'ghost', icon: 'users', data: { act: 'enrollments.member', id: e.id } }) +
        (open ? ui.btn('Request information', { variant: 'ghost', icon: 'mail', data: { act: 'enrollments.info', id: e.id } }) : '') +
        (open ? ui.btn('Decline', { variant: 'ghost', icon: 'x', data: { act: 'enrollments.decline', id: e.id } }) : '') +
        (open ? ui.btn('Approve', { icon: 'check', data: { act: 'enrollments.approve', id: e.id } }) : '') +
      '</div>' +
    '</div>';

    const summary = ui.card({
      title: 'Application',
      sub: 'Member, cover and submission details',
      body: '<div class="stat-strip">' +
          '<div><small>Risk</small><b>' + riskBadge(e.risk) + '</b></div>' +
          '<div><small>KYC</small><b>' + ui.statusBadge(e.kyc) + '</b></div>' +
          '<div><small>SLA</small><b>' + slaBadge(e) + '</b></div>' +
          '<div><small>Premium</small><b>' + fmt.etb(pkg.premium, { decimals: 0 }) + '</b></div>' +
        '</div>' +
        '<hr class="hr" style="margin:14px 0">' +
        ui.kv([
          ['Member', ui.esc(m.name || '—') + (m.phone ? '<small class="muted" style="display:block">' + ui.esc(m.phone) + '</small>' : '')],
          ['Partner', partner ? ui.esc(partner.name) : 'Individual registration'],
          ['Group', ui.esc(m.groupName || '—')],
          ['Occupation', ui.esc(m.occupation || '—')],
          ['Package', ui.esc(pkg.name || '—') + ' ' + ui.esc(pkg.version || '')],
          ['Member since', m.joined ? fmt.date(m.joined) : '—'],
          ['Submitted', fmt.dateTime(e.submitted)],
          ['Insurer reference', ui.esc(e.insurerRef || '—')]
        ], 'tight')
    });

    const kycCard = ui.card({
      title: 'Identity check & consent',
      sub: 'KYC outcome and timestamped consent before enrollment',
      body: '<div class="row" style="justify-content:space-between">' +
          '<div><small class="muted">KYC result</small><div style="margin-top:4px">' + ui.statusBadge(e.kyc) + '</div></div>' +
          '<div style="text-align:right"><small class="muted">Risk level</small><div style="margin-top:4px">' + riskBadge(e.risk) + '</div></div>' +
        '</div>' +
        '<hr class="hr" style="margin:14px 0">' +
        ui.kv([
          ['Consent at', e.consent ? fmt.dateTime(e.consent) : '—'],
          ['Consent version', CONSENT_VERSION],
          ['Channel', consent ? ui.esc(consent.channel) : ui.esc(m.consentBy || '—')],
          ['IP address', consent ? ui.esc(consent.ip) : '—'],
          ['Disclosures', consent ? ui.esc(consent.disclosures) : '—']
        ], 'tight') +
        '<div style="margin-top:12px">' + (e.kyc === 'Verified'
          ? ui.callout('Fayda identity matched and the eligibility rules passed. No retry is required.', { tone: 'success', icon: 'checkCircle', title: 'Pass' })
          : e.kyc === 'Referral'
            ? ui.callout('Referred for manual review. Resolve the identity discrepancy with the member before deciding.', { tone: 'warn', icon: 'alert', title: 'Referral' })
            : e.kyc === 'Failed'
              ? ui.callout('Identity check failed. The member cannot be approved until the record is corrected.', { tone: 'warn', icon: 'alert', title: 'Fail' })
              : ui.callout('No identity check on file. Run the eligibility check before deciding.', { tone: 'info', icon: 'info', title: 'Not started' })) + '</div>'
    });

    const packageCard = ui.card({
      title: 'Package & premium',
      sub: 'Terms the member consented to',
      actions: ui.btn('Open package', { variant: 'ghost', size: 'sm', icon: 'layers', data: { go: 'products', id: e.packageId } }),
      body: ui.kv([
        ['Package', ui.esc(pkg.name || '—') + ' ' + ui.esc(pkg.version || '')],
        ['Premium', fmt.etb(pkg.premium, { decimals: 0 }) + ' · ' + ui.esc(String(pkg.frequency || '—').toLowerCase())],
        ['Sum assured', fmt.etb(pkg.sumAssured, { decimals: 0 })],
        ['Waiting period', (pkg.waitingPeriod || 0) + ' days'],
        ['Grace period', (pkg.gracePeriod || 0) + ' days'],
        ['Benefit lines', (pkg.benefits || []).length],
        ['Insurer', ui.esc(D.insurer.name)]
      ], 'tight')
    });

    const riskCard = ui.card({
      title: 'Risk & underwriting note',
      sub: ui.esc(e.owner || 'Unassigned'),
      body: '<div class="row" style="justify-content:space-between"><span class="small muted">Risk level</span>' + riskBadge(e.risk) + '</div>' +
        '<div style="margin-top:10px;font-size:12.5px;line-height:1.6">' + ui.esc(e.note || 'No underwriting note recorded.') + '</div>' +
        '<hr class="hr" style="margin:14px 0">' +
        ui.kv([
          ['Insurer reference', ui.esc(e.insurerRef || '—')],
          ['Owner', ui.esc(e.owner || '—')],
          ['SLA', slaBadge(e)]
        ], 'tight')
    });

    const timelineCard = ui.card({
      title: 'Decision timeline',
      sub: 'Submission, consent, checks and the decision',
      body: ui.timeline(timelineItems(e, m, consent))
    });

    const memberCard = ui.card({
      title: 'Linked member',
      sub: ui.esc(m.id || '—'),
      actions: ui.btn('Open profile', { variant: 'ghost', size: 'sm', icon: 'users', data: { act: 'enrollments.member', id: e.id } }),
      body: '<div class="row" style="gap:10px">' + ui.av(m.name || '?') +
          '<div style="min-width:0"><b style="display:block;font-size:13px">' + ui.esc(m.name || '—') + '</b>' +
          '<small class="muted">' + (m.policyId ? 'Policy ' + ui.esc(m.policyId) : 'No policy yet') + '</small></div>' +
          '<span class="spacer"></span>' + ui.statusBadge(m.status || '—') +
        '</div>' +
        '<div class="note" style="margin-top:10px">' + ui.esc(m.note || 'No member note.') + '</div>' +
        (m.policyId ? '<div style="margin-top:10px">' + ui.btn('Open policy', { variant: 'ghost', size: 'sm', icon: 'shield', data: { go: 'policies', id: m.policyId } }) + '</div>' : '')
    });

    const auditRows = auditFor(e.id).slice(0, 6);
    const auditCard = ui.card({
      title: 'Audit trail',
      sub: 'Enrollment and decision events',
      body: auditRows.length
        ? ui.listRows(auditRows.map(a => ({
          icon: 'book',
          title: ui.esc(a.action),
          sub: ui.esc(a.actor) + ' · ' + fmt.dateTime(a.at),
          right: '<span class="small muted">' + ui.esc(a.before) + ' → </span><b class="small">' + ui.esc(a.after) + '</b>'
        })))
        : ui.empty('No audit entries', 'Decisions appear here with actor and timestamp.'),
      tight: true
    });

    return head +
      '<div class="grid side" style="margin-top:18px">' +
        '<div class="stack">' + summary + decisionPanel(e, m) + kycCard + packageCard + '</div>' +
        '<div class="stack">' + riskCard + timelineCard + memberCard + auditCard + '</div>' +
      '</div>';
  }

  /* ---------- Actions ----------------------------------------------------- */
  P.action('enrollments.member', function (d) {
    const e = byId(d.id);
    if (!e) return;
    P.go('members', e.memberId);
  });

  P.action('enrollments.approve', function (d) {
    const e = byId(d.id);
    if (!e) return;
    const m = memberOf(e) || {};
    const pkg = pkgOf(e);
    P.modal({
      title: 'Approve ' + ui.esc(e.id) + '?',
      sub: 'This activates cover for ' + ui.esc(m.name || 'the member') + ' and updates the member record.',
      body: ui.kv([
        ['Member', ui.esc(m.name || '—') + ' · ' + ui.esc(m.phone || '—')],
        ['Package', ui.esc(pkg.name || '—') + ' ' + ui.esc(pkg.version || '')],
        ['Premium', fmt.etb(pkg.premium, { decimals: 0 }) + ' ' + ui.esc(String(pkg.frequency || '').toLowerCase())],
        ['KYC', ui.statusBadge(e.kyc)],
        ['Risk', riskBadge(e.risk)]
      ], 'tight') +
      '<div style="margin-top:14px">' + ui.callout('Approving sets the member to Active and activates the pending policy. The first contribution follows the agreed M-PESA schedule.', { tone: 'info', icon: 'checkCircle', title: 'What happens next' }) + '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Approve enrollment', { icon: 'check', data: { act: 'enrollments.approve.confirm', id: e.id } })
    });
  });

  P.action('enrollments.approve.confirm', function (d) {
    const e = byId(d.id);
    if (!e) return;
    const m = memberOf(e);
    const pkg = pkgOf(e) || {};
    const stamp = nowStamp();
    const summary = 'Approved by ' + P.state.user.name + ' on ' + fmt.date(D.TODAY) +
      '. Cover active under ' + (pkg.name || 'the package') + ' ' + (pkg.version || '') + '.';
    P.closeModal();
    P.store.patch('enrollments', e.id, {
      status: 'Approved', sla: 0, decidedAt: stamp, decidedBy: P.state.user.name, note: summary
    }, { action: 'Approved enrollment', beforeKey: 'status', afterKey: 'status', after: 'Approved', silent: true });
    if (m) {
      if (m.policyId && D.policies.some(p => p.id === m.policyId && p.status === 'Pending activation')) {
        P.store.patch('policies', m.policyId, { status: 'Active' }, {
          action: 'Activated policy on enrollment approval',
          beforeKey: 'status', afterKey: 'status', after: 'Active', silent: true
        });
      }
      P.store.patch('members', m.id, {
        status: 'Active',
        note: 'Enrollment ' + e.id + ' approved on ' + fmt.date(D.TODAY) + ' — cover active under ' +
          (pkg.name || 'package') + ' ' + (pkg.version || '') + '.'
      }, {
        action: 'Activated member cover',
        beforeKey: 'status', afterKey: 'status', after: 'Active',
        note: 'Enrollment approved · member cover activated'
      });
    } else {
      P.toast('Enrollment approved · linked member not found');
    }
  });

  P.action('enrollments.info', function (d) {
    const e = byId(d.id);
    if (!e) return;
    const due = addHours(nowStamp(), RESPONSE_HOURS);
    P.modal({
      title: 'Request information · ' + ui.esc(e.id),
      sub: 'The member has ' + RESPONSE_HOURS + ' hours to respond through the app or USSD.',
      body: '<div class="form-grid">' +
          '<div class="full">' + ui.field({
            label: 'What do you need from the member?', id: 'enr-note', type: 'textarea', value: '',
            placeholder: 'e.g. Re-take the Fayda selfie in daylight and confirm your year of birth.'
          }) + '</div>' +
        '</div>' +
        '<div style="margin-top:14px">' + ui.callout('Response window closes ' + fmt.dateTime(due) +
          '. The member stays Application pending while the request is open.', { tone: 'warn', icon: 'clock', title: RESPONSE_HOURS + '-hour response window' }) + '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Send request', { icon: 'mail', data: { act: 'enrollments.info.confirm', id: e.id } })
    });
  });

  P.action('enrollments.info.confirm', function (d, el) {
    const e = byId(d.id);
    if (!e) return;
    const root = el && el.closest ? el.closest('.modal-wrap') : null;
    const node = root ? root.querySelector('#enr-note') : null;
    const text = node ? String(node.value).trim() : '';
    if (!text) { P.toast('Describe the information needed', 'err'); return; }
    const m = memberOf(e);
    const stamp = nowStamp();
    const due = addHours(stamp, RESPONSE_HOURS);
    const request = text.replace(/[.\s]+$/, '');
    const memberNote = 'Information requested for ' + e.id + ' on ' + fmt.date(D.TODAY) + ': ' + request +
      '. Response due ' + fmt.dateTime(due) + '.';
    P.closeModal();
    P.store.patch('enrollments', e.id, {
      status: 'Info requested', sla: RESPONSE_HOURS, responseDue: due, decidedAt: stamp, decidedBy: P.state.user.name,
      note: 'Information requested: ' + text + ' · member has ' + RESPONSE_HOURS + 'h to respond (due ' + fmt.dateTime(due) + ').'
    }, { action: 'Requested information', beforeKey: 'status', afterKey: 'status', after: 'Info requested', silent: true });
    if (m) {
      P.store.patch('members', m.id, {
        status: 'Application pending',
        note: memberNote
      }, {
        action: 'Requested member information',
        beforeKey: 'note', afterKey: 'note', after: memberNote,
        note: 'Information requested · ' + RESPONSE_HOURS + 'h response window'
      });
    } else {
      P.toast('Information requested');
    }
  });

  P.action('enrollments.decline', function (d) {
    const e = byId(d.id);
    if (!e) return;
    const m = memberOf(e) || {};
    P.modal({
      title: 'Decline ' + ui.esc(e.id) + '?',
      sub: 'The member stays Application pending with the reason on file. This cannot be undone from this view.',
      body: '<div class="form-grid">' +
          '<div class="full">' + ui.field({ label: 'Reason for decline', id: 'enr-reason', options: REASONS, value: '' }) + '</div>' +
          '<div class="full">' + ui.field({
            label: 'Note to the member (optional)', id: 'enr-note', type: 'textarea', value: '',
            placeholder: 'Explain the decision and any next step, e.g. re-apply with a corrected Fayda ID.'
          }) + '</div>' +
        '</div>' +
        '<div style="margin-top:14px">' + ui.callout('Declining records ' + ui.esc(m.name || 'the member') +
          ' as Application pending and keeps the reason in the member note. The app shows the reason on the enrollment status screen.', { tone: 'warn', icon: 'alert', title: 'Destructive decision' }) + '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Decline enrollment', { variant: 'danger', icon: 'x', data: { act: 'enrollments.decline.confirm', id: e.id } })
    });
  });

  P.action('enrollments.decline.confirm', function (d, el) {
    const e = byId(d.id);
    if (!e) return;
    const root = el && el.closest ? el.closest('.modal-wrap') : null;
    const reasonNode = root ? root.querySelector('#enr-reason') : null;
    const noteNode = root ? root.querySelector('#enr-note') : null;
    const reason = reasonNode ? String(reasonNode.value).trim() : '';
    const extra = noteNode ? String(noteNode.value).trim() : '';
    if (!reason) { P.toast('Select a reason before declining', 'err'); return; }
    const m = memberOf(e);
    const stamp = nowStamp();
    const summary = 'Declined: ' + reason + (extra ? ' · ' + extra : '');
    const tail = extra ? '. ' + extra.replace(/[.\s]+$/, '') + '.' : '.';
    const memberNote = 'Enrollment ' + e.id + ' declined on ' + fmt.date(D.TODAY) + ': ' + reason + tail;
    P.closeModal();
    P.store.patch('enrollments', e.id, {
      status: 'Declined', sla: 0, declineReason: reason, decidedAt: stamp, decidedBy: P.state.user.name, note: summary
    }, { action: 'Declined enrollment', beforeKey: 'status', afterKey: 'status', after: 'Declined', silent: true });
    if (m) {
      P.store.patch('members', m.id, {
        status: 'Application pending',
        note: memberNote
      }, {
        action: 'Declined member enrollment',
        beforeKey: 'note', afterKey: 'note', after: memberNote,
        note: 'Enrollment declined · member remains application pending'
      });
    } else {
      P.toast('Enrollment declined');
    }
  });

  /* ---------- View entries ----------------------------------------------- */
  function render(ctx) {
    if (ctx && ctx.id) return detail(ctx.id);
    return list();
  }

  function mount(root) {
    if (!root || !root.querySelectorAll) return;
    const rows = root.querySelectorAll('tr[data-row]');
    Array.prototype.forEach.call(rows, function (row) {
      row.addEventListener('click', function () {
        const id = row.getAttribute('data-row');
        if (id) P.go('enrollments', id);
      });
    });
  }

  P.views.enrollments = { title: 'Enrollments', render, mount };
})();
