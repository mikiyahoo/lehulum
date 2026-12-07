/* Payments & reconciliation — ledger, exception queue, failed debits (FR-08, NFR reconciliation) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const PER = 15;
  const RECON_CYCLE = '03 Dec 2026';
  const RECON_DATE = '2026-12-03';
  let lastTab = null;
  let lastRun = null;

  /* ---------- helpers ---------------------------------------------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function nowStamp() {
    const d = new Date();
    return D.TODAY + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function daysBetween(fromIso, toIso) {
    const a = new Date(String(fromIso).slice(0, 10) + 'T00:00:00');
    const b = new Date(String(toIso).slice(0, 10) + 'T00:00:00');
    if (isNaN(a) || isNaN(b)) return 0;
    return Math.round((b - a) / 86400000);
  }

  function fieldValue(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function filters() {
    const f = P.filters('payments');
    const defs = { q: '', partner: '', channel: '', status: '', month: '' };
    Object.keys(defs).forEach(function (k) { if (f[k] === undefined) f[k] = defs[k]; });
    return f;
  }

  function payment(id) {
    return D.payments.find(function (p) { return p.id === id; }) || null;
  }

  function partnerName(id) {
    if (!id) return 'Individual';
    const p = D.partners.find(function (x) { return x.id === id; });
    return p ? p.short : 'Individual';
  }

  function goLink(view, id, label) {
    return '<a class="link" href="#/' + view + '/' + encodeURIComponent(id) + '" data-act="payments.go" data-view="' +
      view + '" data-id="' + ui.esc(id) + '">' + ui.esc(label) + '</a>';
  }

  function monthKey(p) {
    const raw = p.paidAt && p.paidAt !== '—' ? p.paidAt : p.dueDate;
    return String(raw || '').slice(0, 7);
  }

  function monthLabel(key) {
    const d = new Date(key + '-01T00:00:00');
    if (isNaN(d)) return key;
    return d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  }

  function partnerOptions() {
    const seen = {};
    D.payments.forEach(function (p) { if (p.partnerId) seen[p.partnerId] = partnerName(p.partnerId); });
    const opts = [{ value: '', label: 'All partners' }];
    Object.keys(seen).sort(function (a, b) { return seen[a].localeCompare(seen[b]); }).forEach(function (id) {
      opts.push({ value: id, label: seen[id] });
    });
    if (D.payments.some(function (p) { return !p.partnerId; })) opts.push({ value: 'none', label: 'Individual' });
    return opts;
  }

  function monthOptions() {
    const seen = {};
    D.payments.forEach(function (p) { const k = monthKey(p); if (k) seen[k] = 1; });
    const opts = [{ value: '', label: 'All months' }];
    Object.keys(seen).sort().reverse().forEach(function (k) {
      opts.push({ value: k, label: monthLabel(k) });
    });
    return opts;
  }

  function nextMpesaRef() {
    const max = D.payments.reduce(function (m, p) {
      const v = parseInt(String(p.mpesaRef || '').replace(/[^0-9]/g, ''), 10);
      return Math.max(m, isNaN(v) ? 0 : v);
    }, 0);
    return 'Q' + (max + 1);
  }

  function recon() {
    const total = D.payments.length;
    const matched = D.payments.filter(function (p) { return p.status === 'Matched'; });
    const exceptions = D.payments.filter(function (p) { return p.status === 'Unmatched' || p.status === 'Reversed'; });
    const failed = D.payments.filter(function (p) { return p.status === 'Failed'; });
    return {
      total: total,
      matched: matched.length,
      exceptions: exceptions.length,
      failed: failed.length,
      collected: matched.reduce(function (s, p) { return s + Number(p.amount || 0); }, 0),
      rate: total ? Math.round((matched.length / total) * 100) : 0
    };
  }

  function avgCollectionDays() {
    const vals = D.payments.filter(function (p) {
      return p.status === 'Matched' && p.paidAt && p.paidAt !== '—' && p.dueDate && p.dueDate !== '—';
    }).map(function (p) {
      return daysBetween(p.dueDate, p.paidAt);
    });
    if (!vals.length) return 0;
    const avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    return Math.max(0, Math.round(avg * 10) / 10);
  }

  function filteredPayments(tab) {
    const f = filters();
    const q = String(f.q || '').trim().toLowerCase();
    return D.payments.filter(function (p) {
      if (tab === 'exceptions' && p.status !== 'Unmatched' && p.status !== 'Reversed') return false;
      if (tab === 'failed' && p.status !== 'Failed') return false;
      if (f.partner && (p.partnerId || 'none') !== f.partner) return false;
      if (f.channel && p.channel !== f.channel) return false;
      if (tab === 'ledger' && f.status && p.status !== f.status) return false;
      if (f.month && monthKey(p) !== f.month) return false;
      if (!q) return true;
      return [p.id, p.mpesaRef, p.memberName, p.memberId, p.policyId, p.status, p.channel, p.note, p.reconciledBy]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) {
      const da = String(a.paidAt && a.paidAt !== '—' ? a.paidAt : a.dueDate);
      const db = String(b.paidAt && b.paidAt !== '—' ? b.paidAt : b.dueDate);
      if (da !== db) return da < db ? 1 : -1;
      return String(a.id) < String(b.id) ? 1 : -1;
    });
  }

  /* ---------- page ------------------------------------------------------- */
  function pageHead(r) {
    return '<div class="page-head">' +
      '<div><h1>Payments &amp; reconciliation</h1><p>' + fmt.num(r.total) + ' M-PESA records · ' +
      fmt.etb(r.collected, { decimals: 0 }) + ' matched to policy references · cycle ' + RECON_CYCLE +
      '. Exceptions and failed debits are worked from this queue.</p></div>' +
      '<div class="page-actions">' +
      ui.btn('Export ledger', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'payments' } }) +
      ui.btn('Run reconciliation', { icon: 'refresh', data: { act: 'payments.recon' } }) +
      '</div></div>';
  }

  function kpiStrip(r) {
    const avg = avgCollectionDays();
    return '<div class="grid c5">' +
      ui.kpi({
        label: 'Collected · matched', value: fmt.compact(r.collected), unit: 'ETB', icon: 'wallet', tint: 'green',
        foot: fmt.num(r.matched) + ' matched receipts'
      }) +
      ui.kpi({
        label: 'Match rate', value: r.rate, unit: '%', icon: 'checkCircle', tint: 'blue',
        foot: fmt.num(r.matched) + ' of ' + fmt.num(r.total) + ' records'
      }) +
      ui.kpi({
        label: 'Exceptions', value: fmt.num(r.exceptions), icon: 'alert', tint: 'amber',
        foot: 'Unmatched and reversed receipts'
      }) +
      ui.kpi({
        label: 'Failed debits', value: fmt.num(r.failed), icon: 'x', tint: 'red',
        foot: 'Attempts that did not collect'
      }) +
      ui.kpi({
        label: 'Avg collection', value: avg.toFixed(1), unit: 'days', icon: 'clock', tint: 'violet',
        foot: 'Due date to M-PESA value date'
      }) +
      '</div>';
  }

  function tabItems(r) {
    return [
      { key: 'ledger', label: 'Ledger', count: r.total },
      { key: 'exceptions', label: 'Exceptions', count: r.exceptions },
      { key: 'failed', label: 'Failed', count: r.failed }
    ];
  }

  function ledgerCard(r, tab) {
    const f = filters();
    const all = filteredPayments(tab);
    const pages = Math.max(1, Math.ceil(all.length / PER));
    const page = Math.min(Math.max(1, Number(f.page) || 1), pages);
    f.page = page;
    const slice = all.slice((page - 1) * PER, page * PER);

    const titles = { ledger: 'Payment ledger', exceptions: 'Exception queue', failed: 'Failed debits' };
    const subs = {
      ledger: 'All M-PESA receipts and how they reconcile to policies',
      exceptions: 'Unmatched and reversed receipts that need a decision',
      failed: 'Debits that did not collect and may be retried'
    };

    let rowsHtml = '';
    if (!slice.length) {
      rowsHtml = '<tr><td colspan="6">' + ui.empty('No payments match these filters',
        tab === 'ledger' ? 'Adjust the search, partner, channel, status or month.' : 'Nothing outstanding in this queue.') + '</td></tr>';
    } else {
      rowsHtml = slice.map(function (p) {
        const reconLabel = p.reconciledBy === 'auto' ? 'Auto-matched' : (p.reconciledBy === '—' ? 'Awaiting decision' : p.reconciledBy);
        return '<tr class="clickable" data-act="payments.open" data-id="' + ui.esc(p.id) + '">' +
          '<td>' + ui.cellMain(ui.esc(p.id), ui.esc(p.mpesaRef === '—' ? 'No M-PESA ref' : p.mpesaRef)) + '</td>' +
          '<td>' + ui.cellMain(ui.esc(p.memberName), ui.esc(p.policyId || 'No policy linked'), { avatar: p.memberName }) + '</td>' +
          '<td class="right"><b>' + fmt.etb(p.amount, { decimals: 0 }) + '</b></td>' +
          '<td><b>' + fmt.date(p.dueDate) + '</b><small class="muted" style="display:block">' +
          (p.paidAt === '—' ? 'not paid' : 'paid ' + fmt.date(p.paidAt)) + '</small></td>' +
          '<td>' + ui.badge(p.channel, 'neutral') + '<small class="muted" style="display:block;margin-top:3px">' +
          ui.esc(reconLabel) + '</small></td>' +
          '<td>' + ui.statusBadge(p.status) + '</td>' +
          '</tr>';
      }).join('');
    }

    const table = '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Payment / ref</th><th>Member / policy</th><th class="right">Amount</th>' +
      '<th>Due / paid</th><th>Channel / recon</th><th>Status</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';

    const selects = [
      { key: 'partner', value: f.partner, options: partnerOptions() },
      {
        key: 'channel', value: f.channel,
        options: [{ value: '', label: 'All channels' }].concat(['App', 'USSD', 'Assisted'].map(function (c) { return { value: c, label: c }; }))
      }
    ];
    if (tab === 'ledger') {
      selects.push({
        key: 'status', value: f.status,
        options: [{ value: '', label: 'All statuses' }].concat(['Matched', 'Unmatched', 'Failed', 'Reversed'].map(function (s) { return { value: s, label: s }; }))
      });
    }
    selects.push({ key: 'month', value: f.month, options: monthOptions() });

    const intro = tab === 'exceptions'
      ? ui.callout(fmt.num(all.length) + ' receipts are unmatched or reversed. Match each receipt to the right policy or mark it reversed with a reason.',
        { tone: 'warn', icon: 'alert', title: 'Exception queue' })
      : tab === 'failed'
        ? ui.callout(fmt.num(all.length) + ' debits did not collect. Retry once the member wallet is funded, or reverse the record.',
          { tone: 'warn', icon: 'refresh', title: 'Failed debits' })
        : '';

    return '<section class="card">' +
      '<div class="card-head"><div><h3>' + titles[tab] + '</h3><small>' + subs[tab] + '</small></div>' +
        '<div class="spacer">' + ui.badge(fmt.num(all.length) + ' records', tab === 'ledger' ? 'neutral' : 'warn') + '</div></div>' +
      '<div style="padding:0 6px">' + ui.tabs(tabItems(r), tab, 'payments.tab') + '</div>' +
      '<div class="card-body" style="padding-bottom:0">' +
        ui.filters({
          key: 'payments',
          search: { value: f.q, placeholder: 'Search payment, member or M-PESA ref…' },
          selects: selects
        }) +
        (intro ? '<div style="margin-top:12px">' + intro + '</div>' : '') +
      '</div>' +
      '<div style="margin-top:12px">' + table + '</div>' +
      '<div style="padding:4px 18px 10px">' + ui.pager({ total: all.length, page: page, per: PER, key: 'payments' }) + '</div>' +
      '<div class="card-foot"><span class="note">Amounts in ETB. Manual matches and reversals are attributed to finance.ops and written to the audit trail.</span></div>' +
      '</section>';
  }

  function reconCard(r) {
    const last = lastRun ? fmt.dateTime(lastRun.at) : fmt.dateTime(RECON_DATE + ' 09:30');
    return '<section class="card">' +
      '<div class="card-head"><div><h3>Reconciliation</h3><small>Cycle ' + RECON_CYCLE + ' · daily M-PESA settlement</small></div>' +
        '<div class="spacer">' + ui.badge('Cycle open', 'info') + '</div></div>' +
      '<div class="card-body">' +
        '<div class="stat-strip">' +
          '<div><small>Records</small><b>' + fmt.num(r.total) + '</b></div>' +
          '<div><small>Matched</small><b>' + fmt.num(r.matched) + '</b></div>' +
          '<div><small>Exceptions</small><b>' + fmt.num(r.exceptions) + '</b></div>' +
        '</div>' +
        '<div style="margin-top:16px">' +
          '<div class="row" style="margin-bottom:6px"><span class="small muted">Match rate</span><span class="spacer"></span><b style="font-size:12.5px">' + r.rate + '%</b></div>' +
          ui.progress(r.rate, 'green') +
        '</div>' +
        '<hr class="hr" style="margin:14px 0">' +
        ui.kv([
          ['Cycle date', '<b>' + RECON_CYCLE + '</b>'],
          ['Collected', fmt.etb(r.collected)],
          ['Failed debits', fmt.num(r.failed)],
          ['Statement', 'All cycles · CSV']
        ], 'tight') +
        '<p class="note" style="margin-top:12px">A reconciliation run writes an audit entry and leaves the exception queue for finance ops. The statement is generated from the same ledger.</p>' +
      '</div>' +
      '<div class="card-foot"><span class="note">Last run ' + last + '</span><span class="spacer"></span>' +
        ui.btn('Statement', { variant: 'ghost', size: 'sm', icon: 'download', data: { act: 'export.csv', entity: 'payments' } }) +
      '</div>' +
      '</section>';
  }

  function channelCard() {
    const matched = D.payments.filter(function (p) { return p.status === 'Matched'; });
    const total = matched.reduce(function (s, p) { return s + Number(p.amount || 0); }, 0) || 1;
    const rows = ['App', 'USSD', 'Assisted'].map(function (ch) {
      const list = matched.filter(function (p) { return p.channel === ch; });
      const sum = list.reduce(function (s, p) { return s + Number(p.amount || 0); }, 0);
      return '<div style="padding:7px 0">' +
        '<div class="row"><b style="font-size:12.5px">' + ch + '</b><span class="spacer muted small">' +
        fmt.num(list.length) + ' payments · ' + fmt.etb(sum, { decimals: 0 }) + '</span></div>' +
        '<div style="margin-top:5px">' + ui.progress((sum / total) * 100) + '</div></div>';
    }).join('');
    return ui.card({
      title: 'Collections by channel',
      sub: 'Matched contributions · all cycles',
      body: rows + '<p class="note" style="margin-top:10px">Auto-matching uses the policy reference on the M-PESA C2B confirmation; manual matches are attributed to finance.ops.</p>'
    });
  }

  function render() {
    const tabState = P.tab('payments.tab', 'ledger');
    const tab = ['ledger', 'exceptions', 'failed'].indexOf(tabState) >= 0 ? tabState : 'ledger';
    if (lastTab !== tab) {
      filters().page = 1;
      lastTab = tab;
    }
    const r = recon();
    return pageHead(r) + kpiStrip(r) +
      '<div class="grid side" style="margin-top:18px">' +
      ledgerCard(r, tab) +
      '<div class="stack">' + reconCard(r) + channelCard() + '</div>' +
      '</div>';
  }

  /* ---------- payment drawer -------------------------------------------- */
  function paymentBody(p) {
    const member = D.members.find(function (m) { return m.id === p.memberId; });
    const policy = D.policies.find(function (x) { return x.id === p.policyId; });
    const policyLink = policy ? goLink('policies', policy.id, policy.id) : '<span class="muted">No policy linked</span>';
    const memberLink = member ? goLink('members', member.id, member.name) : ui.esc(p.memberName);
    const note = p.note ? ui.esc(p.note) : '<span class="muted">No reconciliation note recorded.</span>';

    let html = '<div class="row" style="align-items:flex-start">' +
      '<div><div style="font-size:28px;font-weight:700;letter-spacing:-.8px">' + fmt.etb(p.amount) + '</div>' +
      '<div class="note">' + ui.esc(p.channel) + ' · due ' + fmt.date(p.dueDate) +
      (p.paidAt !== '—' ? ' · paid ' + fmt.dateTime(p.paidAt) : ' · no receipt') + '</div></div>' +
      '<span class="spacer"></span>' + ui.statusBadge(p.status) + '</div>';

    html += '<div style="margin-top:16px">' + ui.kv([
      ['M-PESA reference', p.mpesaRef === '—' ? '<span class="muted">Not issued</span>' : '<b>' + ui.esc(p.mpesaRef) + '</b>'],
      ['Paid at', p.paidAt === '—' ? '<span class="muted">No receipt</span>' : fmt.dateTime(p.paidAt)],
      ['Channel', ui.esc(p.channel)],
      ['Reconciled by', p.reconciledBy === 'auto' ? 'Auto-matched' : (p.reconciledBy === '—' ? '<span class="muted">Awaiting decision</span>' : ui.esc(p.reconciledBy))],
      ['Policy', policyLink + (policy ? ' <span class="muted small">· ' + ui.esc(policy.status) + ' · ' + fmt.etb(policy.premium, { decimals: 0 }) + ' / month</span>' : '')],
      ['Member', memberLink + (member ? ' <span class="muted small">· ' + ui.esc(member.phone) + '</span>' : '')],
      ['Partner', ui.esc(partnerName(p.partnerId))],
      ['Reconciliation note', '<span class="small">' + note + '</span>']
    ], 'tight') + '</div>';

    if (p.status === 'Unmatched') {
      html += ui.callout('The M-PESA receipt has no policy reference. Match it to the right policy or mark it reversed with a reason.', { tone: 'warn', icon: 'alert', title: 'Exception' });
    } else if (p.status === 'Reversed') {
      html += ui.callout('A reversal is on file. Re-matching is allowed only when the reversal was raised in error; both actions are audited.', { tone: 'warn', icon: 'swap', title: 'Reversed contribution' });
    } else if (p.status === 'Failed') {
      html += ui.callout('No receipt was issued. Retry once the member confirms wallet balance, or reverse the debit record.', { tone: 'warn', icon: 'alert', title: 'Failed debit' });
    } else {
      html += ui.callout('Receipt is matched to a policy reference. Reversals and notes stay on the record for audit.', { tone: 'success', icon: 'checkCircle', title: 'Reconciled' });
    }
    return html;
  }

  function paymentActions(p) {
    const out = [];
    if (p.status === 'Unmatched' || p.status === 'Reversed') {
      out.push(ui.btn('Match to policy', { variant: 'soft', size: 'sm', icon: 'swap', data: { act: 'payments.match', id: p.id } }));
    }
    if (p.status === 'Failed') {
      out.push(ui.btn('Retry debit', { size: 'sm', icon: 'refresh', data: { act: 'payments.retry', id: p.id } }));
    }
    if (p.status !== 'Reversed') {
      out.push(ui.btn('Mark reversed', { variant: 'ghost', size: 'sm', icon: 'x', data: { act: 'payments.reverse', id: p.id } }));
    }
    out.push(ui.btn('Add note', { variant: 'ghost', size: 'sm', icon: 'edit', data: { act: 'payments.note', id: p.id } }));
    out.push('<span class="spacer"></span>');
    out.push(ui.btn('Open policy', { variant: 'ghost', size: 'sm', icon: 'external', data: { act: 'payments.go', view: 'policies', id: p.policyId || '' } }));
    return out.join('');
  }

  function openPayment(id) {
    const p = payment(id);
    if (!p) return;
    P.drawer({
      title: ui.esc(p.id),
      sub: ui.esc(p.memberName) + ' · ' + ui.esc(p.policyId || 'No policy linked') + ' · ' + fmt.etb(p.amount),
      body: paymentBody(p),
      footer: '<div class="btn-row" style="width:100%">' + paymentActions(p) + '</div>'
    });
  }

  /* ---------- actions ---------------------------------------------------- */
  P.action('payments.open', function (d) {
    if (d.id) openPayment(d.id);
  });

  P.action('payments.go', function (d) {
    if (!d.view) return;
    P.closeDrawer();
    P.closeModal();
    P.go(d.view, d.id ? d.id : undefined);
  });

  P.action('payments.match', function (d) {
    const p = payment(d.id);
    if (!p) return;
    const ordered = D.policies.slice().sort(function (a, b) {
      const ra = a.status === 'Active' ? 0 : (a.status === 'Grace period' ? 1 : 2);
      const rb = b.status === 'Active' ? 0 : (b.status === 'Grace period' ? 1 : 2);
      return ra - rb || a.memberName.localeCompare(b.memberName);
    });
    const opts = ordered.map(function (x) {
      return { value: x.id, label: x.id + ' · ' + x.memberName + ' · ' + x.packageName };
    });
    const selected = D.policies.some(function (x) { return x.id === p.policyId; }) ? p.policyId : (opts[0] ? opts[0].value : '');
    P.modal({
      title: 'Match payment to policy',
      sub: ui.esc(p.id) + ' · ' + fmt.etb(p.amount) + ' · M-PESA ' + ui.esc(p.mpesaRef),
      body: ui.callout(p.status === 'Reversed'
        ? 'This receipt is marked reversed. Matching it again reopens the contribution and is logged as a finance action.'
        : 'Match only when the M-PESA receipt belongs to the selected policy. The action is attributed to finance.ops and written to the audit trail.',
        { tone: 'info', icon: 'info', title: 'Reconciliation control' }) +
        '<div class="stack" style="gap:12px;margin-top:12px">' +
        ui.field({ label: 'Policy', id: 'pay-match-policy', options: opts, value: selected, hint: 'Active policies are listed first.' }) +
        ui.field({ label: 'Reconciliation note', id: 'pay-match-note', type: 'textarea', placeholder: 'Optional context for the insurer record…' }) +
        '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Match payment', { icon: 'check', data: { act: 'payments.confirmMatch', id: p.id } })
    });
  });

  P.action('payments.confirmMatch', function (d) {
    const p = payment(d.id);
    if (!p) { P.closeModal(); return; }
    const target = D.policies.find(function (x) { return x.id === fieldValue('pay-match-policy'); });
    if (!target) { P.toast('Select a policy to match', 'err'); return; }
    const note = fieldValue('pay-match-note');
    const previous = p.note;
    const wasReversed = p.status === 'Reversed';
    P.closeModal();
    P.store.patch('payments', p.id, {
      status: 'Matched',
      reconciledBy: 'finance.ops',
      policyId: target.id,
      memberId: target.memberId,
      memberName: target.memberName,
      partnerId: target.partnerId,
      note: [previous, note || (wasReversed
        ? 'Reversed receipt re-matched to ' + target.id + ' by finance.ops.'
        : 'Manually matched to ' + target.id + ' by finance.ops.')].filter(Boolean).join(' · ')
    }, {
      action: 'Matched payment manually',
      beforeKey: 'status', afterKey: 'status', after: 'Matched',
      silent: true
    });
    openPayment(p.id);
    P.toast('Matched ' + p.id + ' to ' + target.id);
  });

  P.action('payments.retry', function (d) {
    const p = payment(d.id);
    if (!p) return;
    P.modal({
      title: 'Retry failed debit',
      sub: ui.esc(p.id) + ' · ' + fmt.etb(p.amount) + ' · ' + ui.esc(p.memberName),
      body: ui.callout('A new request-to-pay is sent for ' + fmt.etb(p.amount) +
        ' and a fresh M-PESA receipt is attached on success. The member wallet must be funded.',
        { tone: 'warn', icon: 'refresh', title: 'Debit retry' }) +
        '<div class="stack" style="gap:12px;margin-top:12px">' +
        ui.field({
          label: 'Retry reason', id: 'pay-retry-reason',
          options: ['Wallet topped up', 'Insufficient balance resolved', 'Transient M-PESA timeout', 'Member confirmed funds are available']
        }) +
        ui.field({ label: 'Note', id: 'pay-retry-note', type: 'textarea', placeholder: 'Optional context…' }) +
        '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Confirm retry', { icon: 'refresh', data: { act: 'payments.confirmRetry', id: p.id } })
    });
  });

  P.action('payments.confirmRetry', function (d) {
    const p = payment(d.id);
    if (!p) { P.closeModal(); return; }
    const reason = fieldValue('pay-retry-reason') || 'Wallet topped up';
    const note = fieldValue('pay-retry-note');
    P.closeModal();
    const ref = nextMpesaRef();
    P.store.patch('payments', p.id, {
      status: 'Matched',
      mpesaRef: ref,
      paidAt: nowStamp(),
      reconciledBy: 'auto',
      note: [p.note, 'Debit retried: ' + reason + (note ? ' · ' + note : '')].filter(Boolean).join(' · ')
    }, {
      action: 'Retried failed debit',
      beforeKey: 'status', afterKey: 'status', after: 'Matched',
      silent: true
    });
    openPayment(p.id);
    P.toast('Debit retried · matched with ' + ref);
  });

  P.action('payments.reverse', function (d) {
    const p = payment(d.id);
    if (!p) return;
    P.modal({
      title: 'Mark payment reversed',
      sub: ui.esc(p.id) + ' · ' + fmt.etb(p.amount) + ' · M-PESA ' + ui.esc(p.mpesaRef),
      body: ui.callout('The record stays in the ledger with its M-PESA reference. The reversal reason is written to the audit trail and shown to finance ops.',
        { tone: 'warn', icon: 'swap', title: 'Reversal control' }) +
        '<div class="stack" style="gap:12px;margin-top:12px">' +
        ui.field({
          label: 'Reason', id: 'pay-reverse-reason',
          options: ['Duplicate debit', 'Member dispute', 'M-PESA reversal received', 'Incorrect amount', 'Fraud suspicion']
        }) +
        ui.field({ label: 'Note', id: 'pay-reverse-note', type: 'textarea', placeholder: 'Optional context…' }) +
        '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Mark reversed', { variant: 'danger', icon: 'x', data: { act: 'payments.confirmReverse', id: p.id } })
    });
  });

  P.action('payments.confirmReverse', function (d) {
    const p = payment(d.id);
    if (!p) { P.closeModal(); return; }
    const reason = fieldValue('pay-reverse-reason') || 'M-PESA reversal received';
    const note = fieldValue('pay-reverse-note');
    P.closeModal();
    P.store.patch('payments', p.id, {
      status: 'Reversed',
      reconciledBy: 'finance.ops',
      note: [p.note, 'Reversed: ' + reason + (note ? ' · ' + note : '')].filter(Boolean).join(' · ')
    }, {
      action: 'Marked payment reversed',
      beforeKey: 'status', afterKey: 'status', after: 'Reversed',
      silent: true
    });
    openPayment(p.id);
    P.toast('Payment marked reversed · finance.ops');
  });

  P.action('payments.note', function (d) {
    const p = payment(d.id);
    if (!p) return;
    P.modal({
      title: 'Add reconciliation note',
      sub: ui.esc(p.id) + ' · ' + fmt.etb(p.amount) + ' · ' + ui.esc(p.status),
      body: '<div class="stack" style="gap:12px">' +
        (p.note ? '<div class="callout"><b>Current note</b>' + ui.esc(p.note) + '</div>' : '') +
        ui.field({ label: 'Note', id: 'pay-note', type: 'textarea', placeholder: 'What did finance ops find?' }) +
        '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Save note', { icon: 'check', data: { act: 'payments.saveNote', id: p.id } })
    });
  });

  P.action('payments.saveNote', function (d) {
    const p = payment(d.id);
    if (!p) { P.closeModal(); return; }
    const text = fieldValue('pay-note');
    if (!text) { P.toast('Enter a note first', 'err'); return; }
    P.closeModal();
    P.store.patch('payments', p.id, {
      note: [p.note, text].filter(Boolean).join(' · ')
    }, { action: 'Added reconciliation note', silent: true });
    openPayment(p.id);
    P.toast('Note added to ' + p.id);
  });

  P.action('payments.recon', function () {
    const r = recon();
    lastRun = { at: nowStamp(), records: r.total, exceptions: r.exceptions };
    P.store.log('Reconciliation run completed', 'RECON-2026-12-04', fmt.num(r.total) + ' records', '—', r.exceptions + ' exceptions');
    P.render();
    P.toast('Reconciliation complete · ' + fmt.num(r.total) + ' records, ' + r.exceptions + ' exceptions');
  });

  P.views.payments = { title: 'Payments & recon', render };
})();
