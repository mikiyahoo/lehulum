/* Products & benefits — catalogue, benefit comparison, disclosure wording (FR-06, FR-05) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const TAB = 'products.tab';
  const CONSENT_VERSION = 'IP-CONSENT-v3';
  const STATUSES = ['Draft', 'Pilot', 'Live', 'Paused'];
  const FREQUENCIES = ['Monthly', 'Quarterly'];
  const TERMS = ['6 months', '12 months', '24 months'];

  /* ---------- Small derivations ----------------------------------------- */
  function all() { return D.packages; }
  function pkgById(id) { return D.packages.find(p => p.id === id); }
  function live() { return all().filter(p => p.status === 'Live'); }
  function inPilot() { return all().filter(p => p.status === 'Pilot').length; }
  function drafts() { return all().filter(p => p.status === 'Draft').length; }
  function approvedCount() { return all().filter(p => p.status !== 'Draft').length; }
  function enrolledTotal() { return all().reduce((s, p) => s + (p.enrolled || 0), 0); }
  function benefitLineCount() { return all().reduce((s, p) => s + (p.benefits || []).length, 0); }
  function avgCover() {
    const l = live();
    return l.length ? Math.round(l.reduce((s, p) => s + p.sumAssured, 0) / l.length) : 0;
  }
  function featured() {
    return all().slice().sort((a, b) => (b.enrolled || 0) - (a.enrolled || 0))[0];
  }
  function approval(p) {
    if (p.status === 'Draft') return { label: 'Pending insurer approval', tone: 'warn' };
    if (p.status === 'Paused') return { label: 'Approved · paused', tone: 'warn' };
    if (p.status === 'Pilot') return { label: 'Approved for pilot', tone: 'info' };
    return { label: 'Approved by insurer', tone: 'success' };
  }
  function approvalBadge(p) {
    const a = approval(p);
    return ui.badge(a.label, a.tone);
  }
  function auditFor(id) {
    return D.audit.filter(a => a.entity === id || (a.entity === 'packages' && a.entityId === id));
  }
  function nextTransition(status) {
    if (status === 'Draft') return { next: 'Pilot', label: 'Move to pilot', action: 'Moved package to pilot' };
    if (status === 'Pilot') return { next: 'Live', label: 'Publish live', action: 'Published package live' };
    if (status === 'Live') return { next: 'Paused', label: 'Pause package', action: 'Paused package' };
    return { next: 'Live', label: 'Resume live', action: 'Resumed package' };
  }
  function bumpVersion(v) {
    const m = /^v(\d+)\.(\d+)$/.exec(String(v || ''));
    if (!m) return 'v1.0';
    let major = Number(m[1]), minor = Number(m[2]) + 1;
    if (minor > 9) { major += 1; minor = 0; }
    return 'v' + major + '.' + minor;
  }

  /* ---------- Page head / KPIs ------------------------------------------ */
  function pageHead() {
    return '<div class="page-head">' +
      '<div><h1>Products &amp; benefits</h1><p>' + all().length + ' packages · ' + live().length + ' live, ' +
        inPilot() + ' in pilot, ' + drafts() + ' draft. Versioned terms, benefit limits and the disclosure wording served by the mobile consent screen.</p></div>' +
      '<div class="page-actions">' +
        ui.btn('Export catalogue', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'packages' } }) +
        ui.btn('New package', { icon: 'plus', data: { act: 'products.new' } }) +
      '</div>' +
    '</div>';
  }

  function kpiStrip() {
    return '<div class="grid c4">' +
      ui.kpi({ label: 'Packages live', value: live().length, icon: 'layers', tint: 'red', foot: all().length + ' in catalogue · ' + drafts() + ' draft' }) +
      ui.kpi({ label: 'Members on a package', value: fmt.num(enrolledTotal()), icon: 'users', tint: 'green', foot: 'Live and pilot packages' }) +
      ui.kpi({ label: 'Average cover', value: fmt.money(avgCover(), { decimals: 0 }), unit: 'ETB', icon: 'shield', tint: 'blue', foot: 'Sum assured · live packages' }) +
      ui.kpi({ label: 'Awaiting insurer approval', value: drafts(), icon: 'clock', tint: 'amber', foot: 'Draft wording not served in the app' }) +
    '</div>';
  }

  /* ---------- Package cards --------------------------------------------- */
  function packageCard(p) {
    return '<section class="card">' +
      '<div class="card-head"><div><h3>' + ui.esc(p.name) + ' <span class="badge plain no-dot">' + ui.esc(p.version) + '</span></h3>' +
        '<small>' + ui.esc(p.tagline) + '</small></div>' +
        '<div class="spacer">' + ui.statusBadge(p.status) + '</div></div>' +
      '<div class="card-body">' +
        '<div class="row" style="align-items:baseline;gap:6px"><b style="font-size:23px;letter-spacing:-.5px">' + fmt.etb(p.premium, { decimals: 0 }) + '</b>' +
          '<span class="muted small">' + ui.esc(String(p.frequency || '').toLowerCase()) + '</span></div>' +
        '<div style="margin-top:12px">' + ui.kv([
          ['Sum assured', fmt.etb(p.sumAssured, { decimals: 0 })],
          ['Waiting period', p.waitingPeriod + ' days'],
          ['Grace period', p.gracePeriod + ' days'],
          ['Enrolled', fmt.num(p.enrolled)]
        ], 'tight') + '</div>' +
      '</div>' +
      '<div class="card-foot">' +
        '<span class="note">' + (p.effectiveFrom === '—' ? 'No effective date' : 'Effective ' + fmt.date(p.effectiveFrom)) + '</span>' +
        '<span class="spacer"></span>' +
        ui.btn('Open', { variant: 'ghost', size: 'sm', icon: 'eye', data: { go: 'products', id: p.id } }) +
        ui.btn('Edit', { variant: 'ghost', size: 'sm', icon: 'edit', data: { act: 'products.edit', id: p.id } }) +
      '</div>' +
    '</section>';
  }

  /* ---------- Comparison matrix ----------------------------------------- */
  function comparisonTable() {
    const labels = [];
    all().forEach(p => (p.benefits || []).forEach(b => {
      if (labels.indexOf(b.label) < 0) labels.push(b.label);
    }));
    const columns = [{ label: 'Benefit line' }].concat(all().map(p => ({
      label: ui.esc(p.name) + ' <span class="muted small">' + ui.esc(p.version) + '</span>'
    })));
    const rows = labels.map((label, i) => ({
      key: 'line-' + i,
      cells: [{ html: '<b>' + ui.esc(label) + '</b>' }].concat(all().map(p => {
        const line = (p.benefits || []).find(b => b.label === label);
        return { html: line ? ui.esc(line.value) : '<span class="muted small">Not included</span>' };
      }))
    }));
    return ui.table({ columns: columns, rows: rows, emptyTitle: 'No benefit lines configured' });
  }

  function comparisonCard() {
    return ui.card({
      title: 'Benefit lines across packages',
      sub: 'Limits as shown in the app · compare before editing wording',
      body: comparisonTable(),
      tight: true,
      foot: '<span class="note">Benefit limits travel with the package version members consented to; edits in the package editor only affect new enrollments.</span>'
    });
  }

  /* ---------- Guardrails & disclosure summary ---------------------------- */
  function versionCard() {
    return ui.card({
      title: 'Version control & insurer approval',
      sub: 'Published wording is versioned and approved before release',
      body: ui.listRows(all().map(p => ({
        icon: 'layers',
        title: ui.esc(p.name) + ' · ' + ui.esc(p.version),
        sub: (p.effectiveFrom === '—' ? 'Not yet effective' : 'Effective ' + fmt.date(p.effectiveFrom)) + ' · ' + fmt.num(p.enrolled) + ' enrolled',
        right: '<div class="tag-list" style="justify-content:flex-end">' + ui.statusBadge(p.status) + approvalBadge(p) + '</div>'
      }))),
      foot: ui.callout('Saving configuration appends an audit entry with the previous and new value. Members keep the wording they consented to.', { tone: 'info', icon: 'refresh', title: 'Versioning' })
    });
  }

  function disclosureSummary() {
    const f = featured();
    const effective = all().filter(p => p.effectiveFrom !== '—').map(p => p.effectiveFrom).sort()[0];
    return ui.card({
      title: 'Disclosure & consent',
      sub: 'Used by the mobile consent screen (' + CONSENT_VERSION + ')',
      actions: ui.badge('v3', 'info'),
      body: ui.kv([
        ['Consent version', CONSENT_VERSION],
        ['In force since', effective ? fmt.date(effective) : '—'],
        ['Insurer approval', approvedCount() + ' of ' + all().length + ' packages approved'],
        ['Disclosure fields', 'Cover summary, limits, exclusions, waiting period, claim process, insurer identity']
      ], 'tight') +
      '<div style="margin-top:12px">' + ui.btn('Preview consent text', { variant: 'soft', size: 'sm', icon: 'eye', data: { act: 'products.preview', id: f ? f.id : '' } }) + '</div>' +
      '<div class="note" style="margin-top:8px">Preview shows the ' + (f ? ui.esc(f.name) + ' ' + ui.esc(f.version) : 'live') + ' wording served in the app.</div>'
    });
  }

  /* ---------- Catalogue tab --------------------------------------------- */
  function catalogueTab() {
    const f = P.filters('products.catalogue', {});
    const q = String(f.q || '').trim().toLowerCase();
    const lines = [];
    all().forEach(p => (p.benefits || []).forEach(b => lines.push({ pkg: p, label: b.label, value: b.value })));
    const filtered = lines.filter(r => (f.pkg === 'all' || !f.pkg || r.pkg.id === f.pkg) &&
      (!q || (r.pkg.name + ' ' + r.label + ' ' + r.value).toLowerCase().indexOf(q) >= 0));
    const rows = filtered.map((r, i) => ({
      key: 'cat-' + i,
      cells: [
        { html: ui.cellMain(ui.esc(r.pkg.name), ui.esc(r.pkg.version)) },
        { html: '<b>' + ui.esc(r.label) + '</b>' },
        { html: ui.esc(r.value) },
        { html: ui.statusBadge(r.pkg.status) }
      ]
    }));
    const filtersBar = ui.filters({
      key: 'products.catalogue',
      search: { value: f.q || '', placeholder: 'Search benefit lines…' },
      selects: [{
        key: 'pkg', value: f.pkg || 'all',
        options: [{ value: 'all', label: 'All packages' }].concat(all().map(p => ({ value: p.id, label: p.name + ' · ' + p.version })))
      }],
      right: '<span class="spacer"></span><span class="note">' + filtered.length + ' of ' + lines.length + ' benefit lines</span>'
    });
    return '<div>' + filtersBar + '</div>' +
      '<div style="margin-top:14px">' + ui.card({
        title: 'Benefit catalogue',
        sub: 'Every benefit line and limit across the catalogue',
        body: ui.table({
          columns: [{ label: 'Package' }, { label: 'Benefit line' }, { label: 'Limit / value' }, { label: 'Status' }],
          rows: rows,
          emptyTitle: 'No benefit lines match',
          emptyText: 'Clear the search or choose another package.'
        }),
        tight: true
      }) + '</div>';
  }

  /* ---------- Reward rules tab ------------------------------------------ */
  function rulesTab() {
    const rules = D.rewardRules || [];
    const active = rules.filter(r => r.active).length;
    const issued = rules.reduce((s, r) => s + (r.issued || 0), 0);
    const categories = [];
    rules.forEach(r => { if (categories.indexOf(r.category) < 0) categories.push(r.category); });
    return ui.card({
      title: 'Reward rules live with the rewards module',
      sub: 'Triggers, eligibility, inventory and fulfilment are configured in Rewards & fulfilment',
      body: '<div class="stat-strip">' +
          '<div><small>Rules configured</small><b>' + rules.length + '</b></div>' +
          '<div><small>Active rules</small><b>' + active + '</b></div>' +
          '<div><small>Rewards issued</small><b>' + fmt.num(issued) + '</b></div>' +
          '<div><small>Categories</small><b>' + categories.length + '</b></div>' +
        '</div>' +
        '<div style="margin-top:16px">' + ui.btn('Open reward rules', { icon: 'gift', data: { go: 'rewards' } }) + '</div>',
      foot: ui.callout('Reward rules are not duplicated here. Product packages set what is covered; rewards are earned on contributions, renewals and referrals.', { tone: 'info', icon: 'gift', title: 'Rewards & fulfilment' })
    });
  }

  /* ---------- Detail page ----------------------------------------------- */
  function notFound(id) {
    return '<div class="page-head"><div><h1>Package not found</h1><p>No package matches “' + ui.esc(id || '') + '”. It may have been archived.</p></div>' +
      '<div class="page-actions">' + ui.btn('Back to packages', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'products' } }) + '</div></div>' +
      '<div class="card">' + ui.empty('Nothing at this reference', 'Open the catalogue to choose a package.') + '</div>';
  }

  function benefitsCard(p) {
    const list = p.benefits || [];
    if (!list.length) {
      return ui.card({
        title: 'Benefits and limits',
        sub: 'Shown in the app before consent',
        body: ui.empty('No benefit lines yet', 'Add benefit lines before the package leaves draft.')
      });
    }
    const rows = list.map((b, i) => ({
      key: 'benefit-' + i,
      cells: [{ html: '<b>' + ui.esc(b.label) + '</b>' }, { html: ui.esc(b.value) }]
    }));
    return ui.card({
      title: 'Benefits and limits',
      sub: 'Shown in the app before consent',
      body: ui.table({ columns: [{ label: 'Benefit line' }, { label: 'Limit / value' }], rows: rows }),
      tight: true,
      foot: '<span class="note">' + list.length + ' benefit line' + (list.length === 1 ? '' : 's') + ' · waiting period ' + p.waitingPeriod + ' days</span>'
    });
  }

  function exclusionsCard(p) {
    const list = p.exclusions || [];
    return ui.card({
      title: 'Exclusions',
      sub: 'Not payable under this package',
      body: list.length
        ? ui.listRows(list.map(x => ({ icon: 'x', title: ui.esc(x) })))
        : ui.empty('No exclusions recorded', 'Every package must list exclusions before insurer approval.'),
      tight: !!list.length
    });
  }

  function claimDocsCard(p) {
    const docs = p.claimDocs || [];
    return ui.card({
      title: 'Claim documents',
      sub: 'Requested by the insurer at claim time',
      body: docs.length
        ? ui.listRows(docs.map((d, i) => ({
          icon: 'file',
          title: ui.esc(d),
          right: '<span class="muted small mono">0' + (i + 1) + '</span>'
        })))
        : ui.empty('No claim documents recorded', 'Configure the evidence checklist before publishing.'),
      tight: !!docs.length
    });
  }

  function eligibilityCard(p) {
    const checks = String(p.eligibility || '').split('·').map(s => s.trim()).filter(Boolean);
    return ui.card({
      title: 'Eligibility',
      sub: 'Rules applied at enrollment by the insurer',
      body: (p.eligibility
        ? '<p style="font-size:12.5px;line-height:1.6">' + ui.esc(p.eligibility) + '</p>'
        : '<div class="note">No eligibility rules recorded.</div>') +
        (checks.length
          ? '<div class="tag-list" style="margin-top:10px">' + checks.map(c => '<span class="chip">' + ui.esc(c) + '</span>').join('') + '</div>'
          : '')
    });
  }

  function configCard(p) {
    return ui.card({
      title: 'Package configuration',
      sub: 'Applied to new enrollments',
      body: ui.kv([
        ['Version', '<span class="mono">' + ui.esc(p.version) + '</span>'],
        ['Status', ui.statusBadge(p.status)],
        ['Frequency', ui.esc(p.frequency)],
        ['Cover term', ui.esc(p.coverTerm)],
        ['Renewal', ui.esc(p.renewal)],
        ['Grace period', p.gracePeriod + ' days'],
        ['Commission', ui.esc(p.commission)],
        ['Effective from', p.effectiveFrom === '—' ? 'Not set' : fmt.date(p.effectiveFrom)],
        ['Live since', p.liveSince === '—' ? 'Not live' : fmt.date(p.liveSince)],
        ['Enrolled', fmt.num(p.enrolled)],
        ['Binding', p.binding ? 'Yes · insurer terms locked' : 'No · draft terms'],
        ['Insurer', ui.esc(D.insurer.name)]
      ], 'tight')
    });
  }

  function disclosureCard(p) {
    const a = approval(p);
    return ui.card({
      title: 'Disclosure text',
      sub: 'Used by the mobile consent screen (' + CONSENT_VERSION + ')',
      actions: approvalBadge(p),
      body: ui.kv([
        ['Consent version', CONSENT_VERSION],
        ['Applies to', ui.esc(p.name) + ' ' + ui.esc(p.version)],
        ['Effective date', p.effectiveFrom === '—' ? 'Pending approval' : fmt.date(p.effectiveFrom)],
        ['Insurer approval', a.label],
        ['Disclosure fields', 'Cover summary, limits, exclusions, waiting, claim process, insurer']
      ], 'tight') +
      '<div style="margin-top:12px">' + ui.btn('Preview consent text', { variant: 'soft', size: 'sm', icon: 'eye', data: { act: 'products.preview', id: p.id } }) + '</div>',
      foot: ui.callout('Wording must be approved by ' + ui.esc(D.insurer.name) + ' before the package leaves draft. Members keep the version they consented to.', { tone: 'warn', icon: 'shield', title: 'Insurer approval' })
    });
  }

  function historyCard(p) {
    const items = [
      {
        label: 'Version ' + ui.esc(p.version) + ' configured',
        date: p.effectiveFrom === '—' ? 'Not scheduled' : fmt.date(p.effectiveFrom),
        body: ui.esc(p.frequency) + ' contributions of ' + fmt.etb(p.premium, { decimals: 0 }),
        done: p.effectiveFrom !== '—'
      },
      {
        label: 'Approved for distribution',
        date: p.effectiveFrom === '—' ? 'Pending insurer approval' : fmt.date(p.effectiveFrom),
        body: p.status === 'Draft' ? 'Draft wording cannot be shown in the app.' : 'Disclosure ' + CONSENT_VERSION + ' served in the app.',
        done: p.status !== 'Draft',
        tone: p.status !== 'Draft' ? 'green' : ''
      },
      {
        label: p.liveSince === '—' ? 'Not live' : 'Live since ' + fmt.date(p.liveSince),
        date: fmt.num(p.enrolled) + ' enrolled',
        body: 'Current status · ' + ui.esc(p.status),
        done: p.status === 'Live' || p.status === 'Pilot',
        tone: p.status === 'Live' || p.status === 'Pilot' ? 'green' : ''
      }
    ];
    return ui.card({ title: 'Version history', sub: 'Configuration and approval trail', body: ui.timeline(items) });
  }

  function auditCard(p) {
    const rows = auditFor(p.id);
    return ui.card({
      title: 'Audit trail',
      sub: 'Configuration changes for this package',
      actions: ui.btn('Open audit trail', { variant: 'ghost', size: 'sm', icon: 'book', data: { go: 'audit' } }),
      body: rows.length
        ? ui.table({
          columns: [{ label: 'Time' }, { label: 'Actor' }, { label: 'Action' }, { label: 'Before → after' }],
          rows: rows.slice(0, 8).map((a, i) => ({
            key: 'audit-' + i,
            cells: [
              { html: '<span class="nowrap">' + fmt.dateTime(a.at) + '</span>' },
              { html: ui.esc(a.actor) + '<small class="muted" style="display:block">' + ui.esc(a.role || '') + '</small>' },
              { html: ui.esc(a.action) },
              { html: '<span class="muted">' + ui.esc(a.before) + '</span> → <b>' + ui.esc(a.after) + '</b>' }
            ]
          }))
        })
        : ui.empty('No changes recorded', 'Saving the package creates the first audit entry.'),
      tight: true
    });
  }

  function detail(id) {
    const p = pkgById(id);
    if (!p) return notFound(id);
    const t = nextTransition(p.status);

    const head = '<div class="page-head">' +
      '<div>' +
        '<div class="row wrap" style="gap:8px;margin-bottom:6px">' + ui.statusBadge(p.status) +
          '<span class="badge plain no-dot">' + ui.esc(p.version) + '</span>' + approvalBadge(p) + '</div>' +
        '<h1>' + ui.esc(p.name) + '</h1>' +
        '<p>' + ui.esc(p.tagline) + ' · ' + fmt.etb(p.premium, { decimals: 0 }) + ' ' + ui.esc(String(p.frequency || '').toLowerCase()) +
          ' · ' + (p.effectiveFrom === '—' ? 'not yet effective' : 'effective ' + fmt.date(p.effectiveFrom)) + '</p>' +
      '</div>' +
      '<div class="page-actions">' +
        ui.btn('All packages', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'products' } }) +
        ui.btn('Preview text', { variant: 'ghost', icon: 'book', data: { act: 'products.preview', id: p.id } }) +
        ui.btn(t.label, { variant: 'ghost', icon: p.status === 'Live' ? 'lock' : 'globe', data: { act: 'products.status', id: p.id } }) +
        ui.btn('Edit package', { icon: 'edit', data: { act: 'products.edit', id: p.id } }) +
      '</div>' +
    '</div>';

    const kpis = '<div class="grid c4">' +
      ui.kpi({ label: 'Premium', value: fmt.money(p.premium, { decimals: 0 }), unit: 'ETB', icon: 'wallet', tint: 'red', foot: ui.esc(p.frequency) + ' contribution' }) +
      ui.kpi({ label: 'Sum assured', value: fmt.money(p.sumAssured, { decimals: 0 }), unit: 'ETB', icon: 'shield', tint: 'green', foot: p.binding ? 'Binding cover' : 'Draft terms' }) +
      ui.kpi({ label: 'Waiting period', value: p.waitingPeriod, unit: 'days', icon: 'clock', tint: 'blue', foot: 'From cover start' }) +
      ui.kpi({ label: 'Grace period', value: p.gracePeriod, unit: 'days', icon: 'calendar', tint: 'amber', foot: 'Before lapse' }) +
    '</div>';

    return head + kpis +
      '<div class="grid side" style="margin-top:18px">' +
        '<div class="stack">' + benefitsCard(p) + exclusionsCard(p) + claimDocsCard(p) + eligibilityCard(p) + '</div>' +
        '<div class="stack">' + configCard(p) + disclosureCard(p) + historyCard(p) + '</div>' +
      '</div>' +
      '<div style="margin-top:18px">' + auditCard(p) + '</div>';
  }

  /* ---------- Modal: disclosure preview --------------------------------- */
  function disclosureBody(p) {
    const a = approval(p);
    const benefits = (p.benefits || []).map(b => '<li><b>' + ui.esc(b.label) + '.</b> ' + ui.esc(b.value) + '</li>').join('');
    const exclusions = (p.exclusions || []).map(x => '<li>' + ui.esc(x) + '</li>').join('');
    const docs = (p.claimDocs || []).map(x => ui.esc(x)).join(', ');
    return '<div class="row wrap" style="gap:8px;margin-bottom:12px">' + ui.statusBadge(p.status) + approvalBadge(p) +
        '<span class="badge plain no-dot">' + CONSENT_VERSION + '</span></div>' +
      ui.kv([
        ['Disclosure version', CONSENT_VERSION],
        ['Package', ui.esc(p.name) + ' ' + ui.esc(p.version)],
        ['Effective date', p.effectiveFrom === '—' ? 'Pending approval' : fmt.date(p.effectiveFrom)],
        ['Insurer approval', a.label],
        ['Consent recorded', 'Timestamp, channel, IP and version at acceptance']
      ], 'tight') +
      '<div style="border:1px solid var(--Border);border-radius:12px;padding:14px 16px;margin-top:14px;background:#FCFCFD;font-size:12.5px;line-height:1.6">' +
        '<b>' + ui.esc(D.insurer.product) + ' · ' + ui.esc(p.name) + ' ' + ui.esc(p.version) + '</b>' +
        '<p style="margin-top:8px"><b>Cover summary.</b> ' + fmt.etb(p.sumAssured, { decimals: 0 }) + ' sum assured against loss of income, with a ' +
          p.waitingPeriod + '-day waiting period and a ' + p.gracePeriod + '-day grace period.</p>' +
        (benefits ? '<p style="margin-top:8px"><b>What is covered.</b></p><ul style="margin:6px 0 0 18px">' + benefits + '</ul>' : '') +
        '<p style="margin-top:8px"><b>Premium.</b> ' + fmt.etb(p.premium, { decimals: 0 }) + ' ' + ui.esc(String(p.frequency || '').toLowerCase()) + ', collected through M-PESA.</p>' +
        (exclusions ? '<p style="margin-top:8px"><b>What is not covered.</b></p><ul style="margin:6px 0 0 18px">' + exclusions + '</ul>' : '') +
        '<p style="margin-top:8px"><b>Claim process.</b> Start a claim in the app and upload ' +
          (docs || 'the documents requested by the insurer') + '. The insurer confirms the decision in the app.</p>' +
        '<p style="margin-top:8px"><b>Insurer.</b> ' + ui.esc(D.insurer.name) + ' (' + ui.esc(D.insurer.code) + '), product ' + ui.esc(D.insurer.productCode) + '.</p>' +
        '<p style="margin-top:8px"><b>Consent.</b> By accepting, the member confirms they have read this disclosure. Consent is recorded with a timestamp, channel and version ' + CONSENT_VERSION + '.</p>' +
      '</div>';
  }

  /* ---------- Modal: editor --------------------------------------------- */
  function openEditor(p) {
    const body = '<div class="form-grid">' +
      ui.field({ label: 'Premium (ETB)', id: 'pk-premium', type: 'number', min: 1, value: p.premium, hint: 'Collected by M-PESA each contribution period' }) +
      ui.field({ label: 'Sum assured (ETB)', id: 'pk-sum', type: 'number', min: 1, value: p.sumAssured }) +
      ui.field({ label: 'Waiting period (days)', id: 'pk-wait', type: 'number', min: 0, value: p.waitingPeriod }) +
      ui.field({ label: 'Grace period (days)', id: 'pk-grace', type: 'number', min: 0, value: p.gracePeriod }) +
      ui.field({ label: 'Contribution frequency', id: 'pk-freq', options: FREQUENCIES, value: p.frequency }) +
      ui.field({ label: 'Cover term', id: 'pk-term', options: TERMS, value: p.coverTerm }) +
      ui.field({ label: 'Commission', id: 'pk-comm', value: p.commission, hint: 'Paid to the partner or channel' }) +
      ui.field({
        label: 'Status', id: 'pk-status', options: STATUSES, value: p.status,
        hint: 'Draft and pilot wording is not sold to all members'
      }) +
      '<div class="full">' + ui.field({ label: 'Eligibility', id: 'pk-elig', type: 'textarea', value: p.eligibility, hint: 'Separate rules with ·' }) + '</div>' +
      '<div class="full">' + ui.field({ label: 'Exclusions · one per line', id: 'pk-excl', type: 'textarea', value: (p.exclusions || []).join('\n') }) + '</div>' +
    '</div>' +
    '<div style="margin-top:14px">' + ui.callout('Saving writes an audit entry with the previous and new value. Cover terms changed here bump the package version; existing members keep the wording they consented to.', { tone: 'info', icon: 'refresh', title: 'Versioned change' }) + '</div>';

    P.modal({
      title: 'Edit package · ' + ui.esc(p.name),
      sub: ui.esc(p.version) + ' · changes apply to new enrollments only',
      wide: true,
      body: body,
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Save package', { icon: 'check', data: { act: 'products.save', id: p.id } })
    });
  }

  function openCreate() {
    const body = '<div class="form-grid">' +
      ui.field({ label: 'Package name', id: 'np-name', placeholder: 'e.g. Essential Plus' }) +
      ui.field({ label: 'Tagline', id: 'np-tagline', placeholder: 'What the cover does in one line' }) +
      ui.field({ label: 'Premium (ETB)', id: 'np-premium', type: 'number', min: 1, value: 150 }) +
      ui.field({ label: 'Sum assured (ETB)', id: 'np-sum', type: 'number', min: 1, value: 50000 }) +
      ui.field({ label: 'Waiting period (days)', id: 'np-wait', type: 'number', min: 0, value: 14 }) +
      ui.field({ label: 'Grace period (days)', id: 'np-grace', type: 'number', min: 0, value: 14 }) +
      ui.field({ label: 'Contribution frequency', id: 'np-freq', options: FREQUENCIES, value: 'Monthly' }) +
      ui.field({ label: 'Cover term', id: 'np-term', options: TERMS, value: '12 months' }) +
      ui.field({ label: 'Commission', id: 'np-comm', value: '10%' }) +
      ui.field({ label: 'Status', id: 'np-status', options: ['Draft', 'Pilot', 'Live'], value: 'Draft', hint: 'Start in draft until the insurer approves the wording' }) +
      '<div class="full">' + ui.field({ label: 'Eligibility', id: 'np-elig', type: 'textarea', value: 'Age 18–65 · valid Fayda ID · active M-PESA wallet', hint: 'Separate rules with ·' }) + '</div>' +
      '<div class="full">' + ui.field({ label: 'Exclusions · one per line', id: 'np-excl', type: 'textarea', value: 'Pre-existing conditions in first 6 months\nSelf-inflicted injury\nWar and civil unrest' }) + '</div>' +
    '</div>' +
    '<div style="margin-top:14px">' + ui.callout('New packages start without benefit lines or claim documents. Add them after saving, then submit for insurer approval before publishing.', { tone: 'info', icon: 'info', title: 'Draft only' }) + '</div>';

    P.modal({
      title: 'New package',
      sub: 'Draft a package. Disclosure wording is not served to the app until approval.',
      wide: true,
      body: body,
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Create draft', { icon: 'plus', data: { act: 'products.create' } })
    });
  }

  function fieldReader(el) {
    const root = el && el.closest ? el.closest('.modal-wrap') : null;
    return function (id) {
      const node = root ? root.querySelector('#' + id) : null;
      return node ? String(node.value).trim() : '';
    };
  }

  function applyStatus(p, t) {
    const changes = { status: t.next };
    if (t.next === 'Live' || t.next === 'Pilot') {
      if (p.effectiveFrom === '—') changes.effectiveFrom = D.TODAY;
      if (p.liveSince === '—') changes.liveSince = D.TODAY;
      changes.binding = true;
    }
    if (t.next === 'Paused' || t.next === 'Draft') changes.binding = false;
    P.closeModal();
    P.store.patch('packages', p.id, changes, {
      action: t.action,
      beforeKey: 'status',
      afterKey: 'status',
      after: t.next,
      note: p.name + ' · ' + p.status + ' → ' + t.next
    });
  }

  /* ---------- View entries ----------------------------------------------- */
  function renderList() {
    const tab = P.tab(TAB, 'packages');
    const tabs = ui.tabs([
      { key: 'packages', label: 'Packages', count: all().length },
      { key: 'catalogue', label: 'Benefit catalogue', count: benefitLineCount() },
      { key: 'rules', label: 'Reward rules' }
    ], tab, TAB);
    return pageHead() + kpiStrip() +
      '<div style="margin-top:20px">' + tabs + '</div>' +
      '<div style="margin-top:16px">' +
        (tab === 'catalogue' ? catalogueTab() : tab === 'rules' ? rulesTab() : packagesTab()) +
      '</div>';
  }

  function packagesTab() {
    return '<div class="grid c2">' + all().map(packageCard).join('') + '</div>' +
      '<div style="margin-top:18px">' + comparisonCard() + '</div>' +
      '<div class="grid side" style="margin-top:18px">' + versionCard() + disclosureSummary() + '</div>';
  }

  function render(ctx) {
    if (ctx && ctx.id) return detail(ctx.id);
    return renderList();
  }

  P.views.products = { title: 'Products & benefits', render };

  /* ---------- Actions ----------------------------------------------------- */
  P.action('products.edit', function (d) {
    const p = pkgById(d.id);
    if (p) openEditor(p);
  });

  P.action('products.new', function () { openCreate(); });

  P.action('products.save', function (d, el) {
    const p = pkgById(d.id);
    if (!p) return;
    const read = fieldReader(el);
    const premium = Number(read('pk-premium'));
    const sumAssured = Number(read('pk-sum'));
    const waiting = Number(read('pk-wait'));
    const grace = Number(read('pk-grace'));
    if (!isFinite(premium) || premium <= 0) { P.toast('Enter a premium greater than zero', 'err'); return; }
    if (!isFinite(sumAssured) || sumAssured <= 0) { P.toast('Enter a sum assured greater than zero', 'err'); return; }
    if (!isFinite(waiting) || waiting < 0) { P.toast('Waiting period must be zero or more days', 'err'); return; }
    if (!isFinite(grace) || grace < 0) { P.toast('Grace period must be zero or more days', 'err'); return; }

    const desired = {
      premium: premium,
      sumAssured: sumAssured,
      waitingPeriod: waiting,
      gracePeriod: grace,
      frequency: read('pk-freq'),
      coverTerm: read('pk-term'),
      status: read('pk-status'),
      commission: read('pk-comm'),
      eligibility: read('pk-elig'),
      exclusions: read('pk-excl').split('\n').map(s => s.trim()).filter(Boolean)
    };
    const labels = {
      premium: 'premium', sumAssured: 'sum assured', waitingPeriod: 'waiting period', gracePeriod: 'grace period',
      frequency: 'frequency', coverTerm: 'cover term', status: 'status', commission: 'commission',
      eligibility: 'eligibility', exclusions: 'exclusions'
    };
    const order = ['status', 'premium', 'sumAssured', 'waitingPeriod', 'gracePeriod', 'frequency', 'coverTerm', 'commission', 'eligibility', 'exclusions'];
    const changes = {};
    const changed = [];
    order.forEach(k => {
      const next = desired[k];
      const prev = p[k];
      let differs;
      if (k === 'exclusions') differs = JSON.stringify(next) !== JSON.stringify(prev || []);
      else if (typeof next === 'number') differs = Number(next) !== Number(prev);
      else differs = String(next) !== String(prev === undefined || prev === null ? '' : prev);
      if (differs) { changes[k] = next; changed.push(labels[k]); }
    });
    if (!changed.length) { P.toast('No changes to save', 'err'); return; }

    const termKeys = ['premium', 'sumAssured', 'waitingPeriod', 'gracePeriod', 'frequency', 'coverTerm', 'eligibility', 'exclusions'];
    const termChanged = Object.keys(changes).some(k => termKeys.indexOf(k) >= 0);
    if (termChanged) changes.version = bumpVersion(p.version);

    /* Keep derived fields coherent with an explicit status change. */
    if (changes.status) {
      if (changes.status === 'Pilot' || changes.status === 'Live') {
        if (p.effectiveFrom === '—') changes.effectiveFrom = D.TODAY;
        if (changes.status === 'Live' && p.liveSince === '—') changes.liveSince = D.TODAY;
        changes.binding = true;
      } else {
        changes.binding = false;
      }
    }

    let primary = null;
    order.forEach(k => { if (!primary && Object.prototype.hasOwnProperty.call(changes, k)) primary = k; });
    if (!primary) primary = 'version';

    P.closeModal();
    P.store.patch('packages', p.id, changes, {
      action: 'Updated package configuration',
      beforeKey: primary,
      afterKey: primary,
      after: changes[primary],
      note: p.name + ' saved · ' + changed.slice(0, 3).join(', ') + (changed.length > 3 ? ' +' + (changed.length - 3) + ' more' : '')
    });
  });

  P.action('products.create', function (d, el) {
    const read = fieldReader(el);
    const name = read('np-name');
    if (!name) { P.toast('Enter a package name', 'err'); return; }
    const premium = Number(read('np-premium'));
    const sumAssured = Number(read('np-sum'));
    const waiting = Number(read('np-wait'));
    const grace = Number(read('np-grace'));
    if (!isFinite(premium) || premium <= 0) { P.toast('Enter a premium greater than zero', 'err'); return; }
    if (!isFinite(sumAssured) || sumAssured <= 0) { P.toast('Enter a sum assured greater than zero', 'err'); return; }
    if (!isFinite(waiting) || waiting < 0) { P.toast('Waiting period must be zero or more days', 'err'); return; }
    if (!isFinite(grace) || grace < 0) { P.toast('Grace period must be zero or more days', 'err'); return; }

    const status = read('np-status') || 'Draft';
    const frequency = read('np-freq') || 'Monthly';
    const isDraft = status === 'Draft';
    const id = 'PKG-' + String(900 + all().length + 1);
    const record = {
      id: id,
      name: name,
      tagline: read('np-tagline') || 'New income protection package',
      version: 'v0.1',
      status: status,
      premium: premium,
      frequency: frequency,
      sumAssured: sumAssured,
      waitingPeriod: waiting,
      coverTerm: read('np-term') || '12 months',
      renewal: 'Automatic · ' + frequency.toLowerCase() + ' contributions',
      gracePeriod: grace,
      commission: read('np-comm') || '10%',
      effectiveFrom: isDraft ? '—' : D.TODAY,
      liveSince: isDraft ? '—' : D.TODAY,
      enrolled: 0,
      binding: !isDraft,
      benefits: [],
      exclusions: read('np-excl').split('\n').map(s => s.trim()).filter(Boolean),
      claimDocs: [],
      eligibility: read('np-elig')
    };
    P.closeModal();
    P.store.add('packages', record, { action: 'Created package', note: name + ' created as ' + status.toLowerCase() });
    P.go('products', id);
  });

  P.action('products.status', function (d) {
    const p = pkgById(d.id);
    if (!p) return;
    const t = nextTransition(p.status);
    if (t.next !== 'Paused') { applyStatus(p, t); return; }
    P.modal({
      title: 'Pause ' + ui.esc(p.name) + '?',
      sub: 'New enrollments stop immediately. Existing cover continues on the terms members consented to.',
      body: ui.kv([
        ['Package', ui.esc(p.name) + ' ' + ui.esc(p.version)],
        ['Enrolled members', fmt.num(p.enrolled)],
        ['Current status', ui.statusBadge(p.status)]
      ], 'tight') +
      '<div style="margin-top:14px">' + ui.callout('Pausing hides the package from the app and blocks new enrollments. Resuming is available from the package page; both actions are audited.', { tone: 'warn', icon: 'alert', title: 'Affects new enrollments' }) + '</div>',
      footer: ui.btn('Keep live', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Pause package', { variant: 'danger', icon: 'lock', data: { act: 'products.pause', id: p.id } })
    });
  });

  P.action('products.pause', function (d) {
    const p = pkgById(d.id);
    if (!p) return;
    applyStatus(p, nextTransition(p.status));
  });

  P.action('products.preview', function (d) {
    const p = pkgById(d.id) || featured();
    if (!p) return;
    P.modal({
      title: 'Disclosure text · ' + ui.esc(p.name),
      sub: 'Used by the mobile consent screen (' + CONSENT_VERSION + ') · ' + ui.esc(p.version),
      wide: true,
      body: disclosureBody(p),
      footer: ui.btn('Close', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Open package', { variant: 'ghost', icon: 'layers', data: { act: 'products.open', id: p.id } })
    });
  });

  P.action('products.open', function (d) {
    P.closeModal();
    P.go('products', d.id);
  });
})();
