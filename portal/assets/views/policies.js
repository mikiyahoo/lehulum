/* Policies & cover — register, coverage detail and lifecycle actions (FR-09, FR-10) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const PER = 12;
  const STATUSES = ['Active', 'Grace period', 'Lapsed', 'Cancelled', 'Pending activation'];
  const RANK = { Active: 0, 'Grace period': 1, Lapsed: 2, 'Pending activation': 3, Cancelled: 4 };

  const LIFECYCLE = {
    renew: {
      title: 'Renew cover', confirm: 'Renew cover', icon: 'refresh', tone: 'info',
      intro: 'Extend cover by 12 months from the current renewal date. Premium and package stay unchanged and the member is notified.',
      reasons: ['Automatic annual renewal', 'Member requested renewal', 'Insurer renewal campaign', 'Arrears cleared']
    },
    grace: {
      title: 'Move to grace period', confirm: 'Move to grace', icon: 'clock', tone: 'warn',
      intro: 'Open the package grace window for a missed contribution. Cover continues during grace, but the member is at risk of a lapse if payment is not received.',
      reasons: ['Contribution not received', 'M-PESA debit failed', 'Wallet balance insufficient', 'Member requested deferral']
    },
    lapse: {
      title: 'Lapse policy', confirm: 'Lapse cover', icon: 'alert', tone: 'warn',
      intro: 'End cover after the grace window without payment. The member can be reinstated once arrears are cleared.',
      reasons: ['Grace period expired', 'Consecutive missed contributions', 'Member unreachable', 'Insurer instructed lapse']
    },
    reinstate: {
      title: 'Reinstate policy', confirm: 'Reinstate cover', icon: 'checkCircle', tone: 'success',
      intro: 'Restore cover once arrears are cleared. The member is notified and the next contribution is scheduled.',
      reasons: ['Arrears paid in full', 'Insurer goodwill reinstatement', 'Exception approved by operations', 'Member retained after call']
    },
    cancel: {
      title: 'Cancel policy', confirm: 'Cancel cover', icon: 'x', tone: 'warn',
      intro: 'Cancel cover at the member or insurer request. No further contributions will be collected and the member app reflects the cancellation.',
      reasons: ['Member request', 'Non-payment', 'Fraud or eligibility failure', 'Partner exit', 'Duplicate cover']
    }
  };

  /* ---------- helpers ---------------------------------------------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function addDays(iso, n) {
    const d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
    if (isNaN(d)) return '—';
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function addMonths(iso, n) {
    const d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
    if (isNaN(d)) return '—';
    d.setMonth(d.getMonth() + n);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function daysBetween(fromIso, toIso) {
    const a = new Date(String(fromIso).slice(0, 10) + 'T00:00:00');
    const b = new Date(String(toIso).slice(0, 10) + 'T00:00:00');
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.round((b - a) / 86400000);
  }

  function nowStamp() {
    const d = new Date();
    return D.TODAY + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function nextNotificationId() {
    const max = D.notifications.reduce(function (m, n) {
      const v = parseInt(String(n.id || '').replace(/[^0-9]/g, ''), 10);
      return Math.max(m, isNaN(v) ? 0 : v);
    }, 0);
    return 'NT-' + (max + 1);
  }

  function fieldValue(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function filters() {
    const f = P.filters('policies');
    const defs = { q: '', partner: '', status: '', package: '' };
    Object.keys(defs).forEach(function (k) { if (f[k] === undefined) f[k] = defs[k]; });
    return f;
  }

  function policy(id) {
    return D.policies.find(function (p) { return p.id === id; }) || null;
  }

  function pkg(p) {
    return D.packages.find(function (x) { return x.id === p.packageId; }) || null;
  }

  function partnerName(id) {
    if (!id) return 'Individual';
    const p = D.partners.find(function (x) { return x.id === id; });
    return p ? p.short : 'Individual';
  }

  function goLink(view, id, label) {
    return '<a class="link" href="#/' + view + '/' + encodeURIComponent(id) + '" data-go="' + view +
      '" data-id="' + ui.esc(id) + '">' + ui.esc(label) + '</a>';
  }

  function partnerOptions() {
    const seen = {};
    D.policies.forEach(function (p) { if (p.partnerId) seen[p.partnerId] = partnerName(p.partnerId); });
    const opts = [{ value: '', label: 'All partners' }];
    Object.keys(seen).sort(function (a, b) { return seen[a].localeCompare(seen[b]); }).forEach(function (id) {
      opts.push({ value: id, label: seen[id] });
    });
    if (D.policies.some(function (p) { return !p.partnerId; })) opts.push({ value: 'none', label: 'Individual' });
    return opts;
  }

  function packageOptions() {
    const seen = {};
    D.policies.forEach(function (p) { seen[p.packageId] = p.packageName; });
    const opts = [{ value: '', label: 'All packages' }];
    Object.keys(seen).forEach(function (id) { opts.push({ value: id, label: seen[id] }); });
    return opts;
  }

  function statusBadge(status) {
    return status === 'Pending activation' ? ui.badge(status, 'info') : ui.statusBadge(status);
  }

  function autoBadge(on) {
    return on ? ui.badge('On', 'success') : ui.badge('Off', 'neutral');
  }

  function contributionRows(p) {
    return D.payments.filter(function (x) { return x.policyId === p.id; }).sort(function (a, b) {
      if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? 1 : -1;
      return String(a.id) < String(b.id) ? 1 : -1;
    });
  }

  function counts() {
    const all = D.policies;
    const active = all.filter(function (p) { return p.status === 'Active'; });
    const grace = all.filter(function (p) { return p.status === 'Grace period'; });
    const lapsed = all.filter(function (p) { return p.status === 'Lapsed'; });
    const auto = all.filter(function (p) { return p.autoPay; }).length;
    const inForce = all.filter(function (p) { return p.status === 'Active' || p.status === 'Grace period'; });
    return {
      total: all.length, active: active.length, grace: grace.length, lapsed: lapsed.length,
      auto: auto, autoPct: all.length ? Math.round((auto / all.length) * 100) : 0,
      inForce: inForce.length,
      sumAssured: inForce.reduce(function (s, p) { return s + Number(p.sumAssured || 0); }, 0)
    };
  }

  function filteredPolicies() {
    const f = filters();
    const q = String(f.q || '').trim().toLowerCase();
    return D.policies.filter(function (p) {
      if (f.partner && (p.partnerId || 'none') !== f.partner) return false;
      if (f.status && p.status !== f.status) return false;
      if (f.package && p.packageId !== f.package) return false;
      if (!q) return true;
      return [p.id, p.memberName, p.memberId, p.packageName, partnerName(p.partnerId), p.status, p.note]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) {
      const ra = RANK[a.status] === undefined ? 9 : RANK[a.status];
      const rb = RANK[b.status] === undefined ? 9 : RANK[b.status];
      if (ra !== rb) return ra - rb;
      if (a.nextDue !== b.nextDue) {
        if (a.nextDue === '—') return 1;
        if (b.nextDue === '—') return -1;
        return a.nextDue < b.nextDue ? -1 : 1;
      }
      return a.memberName.localeCompare(b.memberName);
    });
  }

  /* ---------- list ------------------------------------------------------- */
  function kpiStrip() {
    const c = counts();
    return '<div class="grid c5">' +
      ui.kpi({
        label: 'Active cover', value: fmt.num(c.active), icon: 'shield', tint: 'green',
        foot: (c.total ? Math.round((c.active / c.total) * 100) : 0) + '% of policies in good standing'
      }) +
      ui.kpi({
        label: 'In grace period', value: fmt.num(c.grace), icon: 'clock', tint: 'amber',
        foot: 'Cover continues while in grace'
      }) +
      ui.kpi({
        label: 'Lapsed', value: fmt.num(c.lapsed), icon: 'alert', tint: 'red',
        foot: 'Eligible for reinstatement review'
      }) +
      ui.kpi({
        label: 'Auto-pay share', value: c.autoPct, unit: '%', icon: 'refresh', tint: 'blue',
        foot: fmt.num(c.auto) + ' of ' + fmt.num(c.total) + ' policies'
      }) +
      ui.kpi({
        label: 'Sum assured · in force', value: fmt.compact(c.sumAssured), unit: 'ETB', icon: 'layers', tint: 'violet',
        foot: fmt.num(c.inForce) + ' active and in-grace policies'
      }) +
      '</div>';
  }

  function listView() {
    const f = filters();
    const c = counts();
    const all = filteredPolicies();
    const pages = Math.max(1, Math.ceil(all.length / PER));
    const page = Math.min(Math.max(1, Number(f.page) || 1), pages);
    f.page = page;
    const slice = all.slice((page - 1) * PER, page * PER);
    const partnerSet = {};
    D.policies.forEach(function (p) { partnerSet[p.partnerId || 'none'] = 1; });

    let rowsHtml = '';
    if (!slice.length) {
      rowsHtml = '<tr><td colspan="7">' + ui.empty('No policies match these filters', 'Try a different partner, package or status, or clear the search.') + '</td></tr>';
    } else {
      rowsHtml = slice.map(function (p) {
        const pv = pkg(p);
        return '<tr class="clickable" data-go="policies" data-id="' + ui.esc(p.id) + '">' +
          '<td>' + ui.cellMain(ui.esc(p.id), 'Started ' + fmt.date(p.start)) + '</td>' +
          '<td>' + ui.cellMain(ui.esc(p.memberName), ui.esc(partnerName(p.partnerId)), { avatar: p.memberName }) + '</td>' +
          '<td>' + ui.cellMain(ui.esc(p.packageName), ui.esc(pv ? pv.version + ' · ' + p.channel : p.channel)) + '</td>' +
          '<td class="right"><b>' + fmt.etb(p.premium, { decimals: 0 }) + '</b></td>' +
          '<td>' + (p.nextDue === '—'
            ? '<span class="muted">Not scheduled</span>'
            : '<b>' + fmt.date(p.nextDue) + '</b><small class="muted" style="display:block">' + fmt.rel(p.nextDue) + '</small>') + '</td>' +
          '<td>' + autoBadge(p.autoPay) + '</td>' +
          '<td>' + statusBadge(p.status) + '</td>' +
          '</tr>';
      }).join('');
    }

    const table = '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Policy</th><th>Member</th><th>Package</th><th class="right">Premium</th><th>Next due</th><th>Auto-pay</th><th>Status</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';

    return '<div class="page-head">' +
      '<div><h1>Policies &amp; cover</h1><p>' + fmt.num(c.total) + ' policies across ' + fmt.num(Object.keys(partnerSet).length) +
      ' partner groups. Status, contributions and lifecycle actions in one register — cover states are set by ' + ui.esc(D.insurer.name) + '.</p></div>' +
      '<div class="page-actions">' +
      ui.btn('Export register', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'policies' } }) +
      ui.btn('Open payments', { icon: 'wallet', data: { go: 'payments' } }) +
      '</div></div>' +
      kpiStrip() +
      '<section class="card" style="margin-top:18px">' +
        '<div class="card-head"><div><h3>Policy register</h3><small>' + fmt.num(all.length) + ' of ' + fmt.num(c.total) +
          ' policies · ' + fmt.num(c.active) + ' active · ' + fmt.num(c.grace) + ' in grace</small></div>' +
          '<div class="spacer">' + ui.badge(f.status || 'All statuses', f.status ? 'brand' : 'neutral') + '</div></div>' +
        '<div class="card-body" style="padding-bottom:0">' +
          ui.filters({
            key: 'policies',
            search: { value: f.q, placeholder: 'Search policy, member or package…' },
            selects: [
              { key: 'partner', value: f.partner, options: partnerOptions() },
              { key: 'status', value: f.status, options: [{ value: '', label: 'All statuses' }].concat(STATUSES.map(function (s) { return { value: s, label: s }; })) },
              { key: 'package', value: f.package, options: packageOptions() }
            ]
          }) +
        '</div>' +
        '<div style="margin-top:12px">' + table + '</div>' +
        '<div style="padding:4px 18px 10px">' + ui.pager({ total: all.length, page: page, per: PER, key: 'policies' }) + '</div>' +
        '<div class="card-foot"><span class="note">Cover states are authoritative from ' + ui.esc(D.insurer.name) +
          '. This register mirrors the insurer and only records approved lifecycle changes.</span></div>' +
      '</section>';
  }

  /* ---------- detail ----------------------------------------------------- */
  function coverageCard(p) {
    const pv = pkg(p);
    const graceDays = pv && pv.gracePeriod ? pv.gracePeriod : 14;
    const graceLeft = p.graceEnds && p.graceEnds !== '—' ? daysBetween(D.TODAY, p.graceEnds) : null;

    const kv = [
      ['Policy reference', '<b>' + ui.esc(p.id) + '</b>'],
      ['Member', goLink('members', p.memberId, p.memberName) + ' <span class="muted small">· ' + ui.esc(p.memberId) + '</span>'],
      ['Partner', ui.esc(partnerName(p.partnerId))],
      ['Package', ui.esc(p.packageName) + (pv ? ' <span class="muted small">· ' + ui.esc(pv.version) + '</span>' : '')],
      ['Sum assured', '<b>' + fmt.etb(p.sumAssured, { decimals: 0 }) + '</b>'],
      ['Premium', fmt.etb(p.premium) + ' <span class="muted small">/ month</span>'],
      ['Next due', p.nextDue === '—'
        ? '<span class="muted">Not scheduled</span>'
        : '<b>' + fmt.date(p.nextDue) + '</b> <span class="muted small">· ' + fmt.rel(p.nextDue) + '</span>'],
      ['Renewal date', p.renewalDate === '—' ? '<span class="muted">—</span>' : fmt.date(p.renewalDate)],
      ['Cover started', fmt.date(p.start)],
      ['Paid to date', p.paidToDate && p.paidToDate !== '—' ? ui.esc(p.paidToDate) : '<span class="muted">No contribution received</span>']
    ];
    if (p.status === 'Grace period' && p.graceEnds !== '—') {
      kv.push(['Grace ends', '<b>' + fmt.date(p.graceEnds) + '</b> <span class="muted small">· ' +
        (graceLeft > 0 ? graceLeft + ' days left' : 'window ended') + '</span>']);
    }

    const autoRow = '<div class="row" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--Border-Soft)">' +
      '<div><b style="font-size:13px">Auto-pay</b><small class="note" style="display:block">' +
      (p.autoPay ? 'Monthly contribution is debited from the member wallet.' : 'Member pays manually each cycle.') +
      '</small></div><span class="spacer"></span>' +
      '<button type="button" class="chip ' + (p.autoPay ? 'on' : '') + '" title="Toggle auto-pay" aria-pressed="' + (p.autoPay ? 'true' : 'false') +
      '" data-act="policies.toggleAutoPay" data-id="' + ui.esc(p.id) + '">' + (p.autoPay ? 'On' : 'Off') + '</button>' +
      '</div>';

    return ui.card({
      title: 'Coverage',
      sub: 'Authoritative insurer status · as at ' + fmt.dateTime(D.TODAY + ' 09:30'),
      actions: statusBadge(p.status) + ' ' + ui.badge('Insurer-sourced', 'neutral'),
      body: ui.kv(kv, 'tight') + autoRow,
      foot: ui.callout('Cover state comes from ' + ui.esc(D.insurer.name) +
        '. Changes here are recorded against the policy, written to the audit trail and communicated to the member; the app mirrors this status.',
        { tone: 'info', icon: 'shield', title: 'Insurer-defined cover' })
    });
  }

  function contributionsCard(p) {
    const list = contributionRows(p);
    const matched = list.filter(function (x) { return x.status === 'Matched'; });
    const matchedSum = matched.reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
    const rows = list.map(function (x) {
      return {
        key: x.id,
        cells: [
          { html: '<b>' + ui.esc(x.mpesaRef) + '</b>' },
          { html: fmt.etb(x.amount, { decimals: 0 }) },
          {
            html: '<b>' + fmt.date(x.dueDate) + '</b><small class="muted" style="display:block">' +
              (x.paidAt === '—' ? 'not paid' : 'paid ' + fmt.date(x.paidAt)) + '</small>'
          },
          { html: ui.esc(x.channel) },
          { html: ui.statusBadge(x.status) },
          { html: ui.esc(x.reconciledBy === 'auto' ? 'Auto' : x.reconciledBy) },
          { html: ui.btn('Open', { variant: 'quiet', size: 'sm', data: { act: 'payments.open', id: x.id } }) }
        ]
      };
    });

    return ui.card({
      title: 'Contribution history',
      sub: fmt.num(list.length) + ' M-PESA receipts · ' + fmt.etb(matchedSum) + ' matched',
      actions: ui.badge(fmt.num(matched.length) + ' matched', matched.length ? 'success' : 'neutral'),
      body: ui.table({
        columns: [
          { label: 'M-PESA ref' }, { label: 'Amount', align: 'right' }, { label: 'Due / paid' },
          { label: 'Channel' }, { label: 'Status' }, { label: 'Reconciled by' }, { label: '' }
        ],
        rows: rows,
        emptyTitle: 'No contributions yet',
        emptyText: 'This policy has no M-PESA receipts. Payments appear here once a contribution is collected.'
      }),
      tight: true,
      foot: '<span class="note">' + fmt.num(matched.length) + ' matched contributions · ' +
        fmt.etb(matchedSum) + ' collected against this policy. Failed or unmatched receipts stay in the payments exception queue.</span>' +
        '<span class="spacer"></span>' +
        ui.btn('Open ledger', { variant: 'ghost', size: 'sm', icon: 'wallet', data: { go: 'payments' } })
    });
  }

  function lifecycleCard(p) {
    const pv = pkg(p);
    const graceDays = pv && pv.gracePeriod ? pv.gracePeriod : 14;
    const actions = [
      { kind: 'renew', label: 'Renew', icon: 'refresh', desc: 'Extend cover by 12 months from the renewal date.' },
      { kind: 'grace', label: 'Move to grace', icon: 'clock', desc: 'Open the package grace window for a missed contribution.' },
      { kind: 'lapse', label: 'Lapse', icon: 'alert', desc: 'End cover after the grace window without payment.' },
      { kind: 'reinstate', label: 'Reinstate', icon: 'checkCircle', desc: 'Restore cover once arrears are cleared.' },
      { kind: 'cancel', label: 'Cancel', icon: 'x', desc: 'Cancel cover at the member or insurer request.' }
    ];
    const listHtml = actions.map(function (a) {
      return '<div class="list-row"><span class="li-ic">' + ui.icon(a.icon) + '</span>' +
        '<div class="li-main"><b>' + a.label + '</b><small>' + a.desc + '</small></div>' +
        '<div class="li-right">' +
        ui.btn(a.label, { variant: 'ghost', size: 'sm', data: { act: 'policies.lifecycle', kind: a.kind, id: p.id } }) +
        '</div></div>';
    }).join('');

    return ui.card({
      title: 'Lifecycle',
      sub: 'Insurer-defined transitions · every action notifies the member',
      body: '<div class="list">' + listHtml + '</div>' +
        '<p class="note" style="margin-top:8px">Current status: <b>' + ui.esc(p.status) +
        '</b>. Each transition asks for a reason, writes an audit entry and queues a notification.</p>' +
        (p.note ? '<p class="note" style="margin-top:6px"><b>Policy note:</b> ' + ui.esc(p.note) + '</p>' : ''),
      foot: ui.callout('Grace period for ' + ui.esc(p.packageName) + ' is <b>' + graceDays +
        ' days</b> and is configured on the package. The insurer rule runs from the missed due date; this panel records the resulting status.',
        { tone: 'warn', icon: 'clock', title: 'Governing rule' })
    });
  }

  function packageCard(p) {
    const pv = pkg(p);
    if (!pv) {
      return ui.card({ title: 'Package rules', body: ui.empty('Package unavailable', 'The linked package could not be found.') });
    }
    return ui.card({
      title: 'Package rules',
      sub: ui.esc(pv.name) + ' · ' + ui.esc(pv.version) + ' · effective ' + fmt.date(pv.effectiveFrom),
      actions: ui.statusBadge(pv.status),
      body: ui.kv([
        ['Grace period', '<b>' + pv.gracePeriod + ' days</b>'],
        ['Waiting period', pv.waitingPeriod + ' days'],
        ['Cover term', ui.esc(pv.coverTerm)],
        ['Renewal', ui.esc(pv.renewal)],
        ['Premium', fmt.etb(pv.premium) + ' · ' + ui.esc(pv.frequency)],
        ['Eligibility', '<span class="small">' + ui.esc(pv.eligibility) + '</span>']
      ], 'tight'),
      foot: '<span class="note">Grace period and renewal rules are product configuration owned by the insurer and versioned with the package.</span>'
    });
  }

  function consentCard(p) {
    const consent = D.consents.find(function (c) { return c.policyId === p.id; }) ||
      D.consents.find(function (c) { return c.memberId === p.memberId; });
    return ui.card({
      title: 'Consent record',
      sub: 'Captured before enrollment · ' + (consent ? ui.esc(consent.version) : 'IP-CONSENT-v3'),
      actions: ui.badge('Immutable', 'neutral'),
      body: consent ? ui.kv([
        ['Recorded at', fmt.dateTime(consent.at)],
        ['Channel', ui.esc(consent.channel)],
        ['Basis', ui.esc(consent.basis)],
        ['Version', ui.esc(consent.version)],
        ['IP address', ui.esc(consent.ip)],
        ['Disclosures', '<span class="small">' + ui.esc(consent.disclosures) + '</span>']
      ], 'tight') : ui.empty('No consent record', 'Consent is captured before enrollment.'),
      foot: '<span class="note">Consent is immutable and covers the package summary, exclusions, waiting period, claim process and insurer identity.</span>'
    });
  }

  function timelineCard(p) {
    const pv = pkg(p);
    const graceDays = pv && pv.gracePeriod ? pv.gracePeriod : 14;
    const consent = D.consents.find(function (c) { return c.policyId === p.id; }) ||
      D.consents.find(function (c) { return c.memberId === p.memberId; });
    const items = [];

    items.push({ label: 'Policy started', date: fmt.date(p.start), body: 'Cover began under ' + ui.esc(p.packageName) + '.', done: true });
    if (consent) {
      items.push({ label: 'Consent recorded', date: fmt.dateTime(consent.at), body: ui.esc(consent.channel) + ' · ' + ui.esc(consent.version), done: true, tone: 'green' });
    }
    if (p.status === 'Grace period' && p.graceEnds !== '—') {
      items.push({
        label: 'Grace period active',
        date: fmt.date(addDays(p.graceEnds, -graceDays)),
        body: 'Ends ' + fmt.date(p.graceEnds) + ' under the ' + graceDays + '-day package rule.',
        done: true
      });
    }
    if (p.status === 'Lapsed') {
      items.push({ label: 'Cover lapsed', body: 'Contributions missed; reinstatement is available once arrears are cleared.', done: true });
    }
    if (p.status === 'Cancelled') {
      items.push({ label: 'Cover cancelled', body: 'No further contributions will be collected.', done: true });
    }
    if (p.status === 'Pending activation') {
      items.push({ label: 'Awaiting insurer activation', body: 'Policy reference issued; cover starts when the insurer confirms.', done: false });
    }

    D.audit.filter(function (a) { return a.entity === 'policies' && a.entityId === p.id; })
      .slice(0, 4).reverse().forEach(function (a) {
        items.push({
          label: ui.esc(a.action),
          date: fmt.dateTime(a.at),
          body: ui.esc(a.actor) + ' · ' + ui.esc(a.before) + ' → ' + ui.esc(a.after),
          done: true
        });
      });

    if (p.renewalDate !== '—' && p.status !== 'Cancelled' && p.status !== 'Lapsed') {
      items.push({ label: 'Renewal due', date: fmt.date(p.renewalDate), body: 'Automatic renewal on monthly contributions.', done: false });
    }

    return ui.card({
      title: 'Lifecycle timeline',
      sub: 'Policy events and administrative actions',
      body: ui.timeline(items)
    });
  }

  function detailView(p) {
    const pv = pkg(p);
    return '<div class="page-head">' +
      '<div><h1>' + ui.esc(p.id) + '</h1><p>' + statusBadge(p.status) + ' <span style="margin-left:6px">' +
      ui.esc(p.memberName) + ' · ' + ui.esc(p.packageName) + (pv ? ' ' + ui.esc(pv.version) : '') + ' · ' +
      ui.esc(partnerName(p.partnerId)) + ' · started ' + fmt.date(p.start) + '</span></p></div>' +
      '<div class="page-actions">' +
      ui.btn('All policies', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'policies' } }) +
      ui.btn('View member', { variant: 'ghost', icon: 'users', data: { go: 'members', id: p.memberId } }) +
      ui.btn('Open payments', { icon: 'wallet', data: { go: 'payments' } }) +
      '</div></div>' +
      '<div class="grid side">' +
      '<div class="stack">' + coverageCard(p) + contributionsCard(p) + '</div>' +
      '<div class="stack">' + lifecycleCard(p) + packageCard(p) + consentCard(p) + timelineCard(p) + '</div>' +
      '</div>';
  }

  function notFound(id) {
    return '<div class="page-head"><div><h1>Policy not found</h1><p>No policy matches “' + ui.esc(id) +
      '”. Check the reference or open the register.</p></div>' +
      '<div class="page-actions">' + ui.btn('All policies', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'policies' } }) + '</div></div>' +
      ui.card({ body: ui.empty('Nothing at this reference', 'Use the policy register or the global search to find a policy.') });
  }

  function render(ctx) {
    ctx = ctx || {};
    if (ctx.id) {
      const p = policy(ctx.id);
      return p ? detailView(p) : notFound(ctx.id);
    }
    return listView();
  }

  /* ---------- actions ---------------------------------------------------- */
  P.action('policies.toggleAutoPay', function (d) {
    const p = policy(d.id);
    if (!p) return;
    const next = !p.autoPay;
    P.store.patch('policies', p.id, { autoPay: next }, {
      action: next ? 'Enabled policy auto-pay' : 'Disabled policy auto-pay',
      beforeKey: 'autoPay', afterKey: 'autoPay', after: next,
      note: (next ? 'Auto-pay enabled for ' : 'Auto-pay disabled for ') + p.id
    });
  });

  P.action('policies.lifecycle', function (d) {
    const p = policy(d.id);
    const cfg = LIFECYCLE[d.kind];
    if (!p || !cfg) return;
    P.modal({
      title: cfg.title,
      sub: ui.esc(p.id) + ' · ' + ui.esc(p.memberName) + ' · current status ' + ui.esc(p.status),
      body: ui.callout(cfg.intro, { tone: cfg.tone, icon: cfg.icon, title: 'Insurer-defined rule' }) +
        '<div class="stack" style="gap:12px;margin-top:12px">' +
        ui.field({ label: 'Reason', id: 'lc-reason', options: cfg.reasons }) +
        ui.field({ label: 'Note for the audit trail', id: 'lc-note', type: 'textarea', placeholder: 'Optional context for the insurer record…' }) +
        '</div>' +
        '<p class="note" style="margin-top:10px">On confirmation the policy status is updated, an audit entry is written and a notification is queued to the member.</p>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn(cfg.confirm, { icon: 'check', variant: d.kind === 'cancel' || d.kind === 'lapse' ? 'danger' : '', data: { act: 'policies.confirmLifecycle', id: p.id, kind: d.kind } })
    });
  });

  P.action('policies.confirmLifecycle', function (d) {
    const p = policy(d.id);
    const cfg = LIFECYCLE[d.kind];
    if (!p || !cfg) { P.closeModal(); return; }
    const reason = fieldValue('lc-reason') || cfg.reasons[0];
    const note = fieldValue('lc-note');
    P.closeModal();

    const pv = pkg(p);
    const graceDays = pv && pv.gracePeriod ? pv.gracePeriod : 14;
    const today = D.TODAY;
    let changes, action, title, body, toast;

    if (d.kind === 'renew') {
      const base = p.renewalDate && p.renewalDate !== '—' ? p.renewalDate : today;
      const renewalDate = addMonths(base, 12);
      changes = { status: 'Active', renewalDate: renewalDate, graceEnds: '—' };
      if (!p.nextDue || p.nextDue === '—') changes.nextDue = addDays(today, 30);
      action = 'Renewed policy';
      title = 'Cover renewed';
      body = 'Your income protection cover has been renewed to ' + fmt.date(renewalDate) +
        '. Premium is unchanged at ' + fmt.etb(p.premium) + ' per month.';
      toast = 'Policy renewed to ' + fmt.date(renewalDate);
    } else if (d.kind === 'grace') {
      const base = p.nextDue && p.nextDue !== '—' && p.nextDue <= today ? p.nextDue : today;
      const graceEnds = addDays(base, graceDays);
      changes = { status: 'Grace period', graceEnds: graceEnds };
      action = 'Moved policy to grace';
      title = 'Cover in grace period';
      body = 'Your contribution is overdue. Cover continues until ' + fmt.date(graceEnds) +
        ' under the ' + graceDays + '-day grace rule. Pay now to avoid a lapse.';
      toast = 'Policy moved to grace · ends ' + fmt.date(graceEnds);
    } else if (d.kind === 'lapse') {
      changes = { status: 'Lapsed', graceEnds: '—', renewalDate: '—' };
      action = 'Lapsed policy';
      title = 'Cover lapsed';
      body = 'Your policy lapsed on ' + fmt.date(today) + ' after missed contributions. Reinstate once arrears are cleared.';
      toast = 'Policy lapsed · member notified';
    } else if (d.kind === 'reinstate') {
      const nextDue = (!p.nextDue || p.nextDue === '—' || p.nextDue < today) ? addDays(today, 30) : p.nextDue;
      changes = { status: 'Active', graceEnds: '—', nextDue: nextDue };
      action = 'Reinstated policy';
      title = 'Cover reinstated';
      body = 'Your cover is active again from ' + fmt.date(today) + '. The next contribution is due on ' + fmt.date(nextDue) + '.';
      toast = 'Policy reinstated · cover active';
    } else {
      changes = { status: 'Cancelled', graceEnds: '—', renewalDate: '—', nextDue: '—' };
      action = 'Cancelled policy';
      title = 'Cover cancelled';
      body = 'Your policy was cancelled on ' + fmt.date(today) + '. No further contributions will be collected.';
      toast = 'Policy cancelled · member notified';
    }

    P.store.patch('policies', p.id, changes, {
      action: action,
      beforeKey: 'status', afterKey: 'status', after: changes.status,
      silent: true
    });
    P.store.add('notifications', {
      id: nextNotificationId(),
      type: 'Policy',
      audience: p.memberName,
      title: title,
      body: body,
      channel: 'SMS + App',
      sent: nowStamp(),
      status: 'Sent',
      reach: 1,
      note: reason + (note ? ' · ' + note : '') + ' · ' + p.id
    }, { silent: true, action: 'Queued policy notification' });
    P.toast(toast);
  });

  P.views.policies = { title: 'Policies & cover', render };
})();
