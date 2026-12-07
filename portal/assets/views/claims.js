/* Claims — evidence, RFI, decision and payout workflow (FR-11, FR-12, FR-13) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;
  const esc = ui.esc;

  const TAB_KEY = 'claims.tab';
  const FILTER_KEY = 'claims';
  const PER_PAGE = 8;
  const TODAY_LABEL = fmt.date(D.TODAY);
  const CLOSED = ['Paid', 'Declined'];
  const DECIDED = ['Approved', 'Paid', 'Declined'];
  const COVER_BLOCK = ['Grace period', 'Lapsed', 'Cancelled'];
  const STATUS_TABS = ['Submitted', 'Under review', 'Info requested', 'On hold', 'Approved', 'Paid', 'Declined'];
  const DECLINE_REASONS = [
    'Waiting period not served',
    'Pre-existing condition excluded',
    'Insufficient medical evidence',
    'Cover not in force at incident date',
    'Event outside policy terms',
    'Duplicate claim',
    'Other'
  ];
  const EVIDENCE_COPY = {
    Requested: 'Requested from member — awaiting upload',
    Received: 'Received — awaiting assessor verification',
    Verified: 'Verified by the assessor',
    Insufficient: 'Insufficient — request a replacement'
  };

  function findClaim(id) {
    return D.claims.find(function (c) { return c.id === id; }) || null;
  }
  function policyFor(c) {
    return D.policies.find(function (p) { return p.id === c.policyId; }) || null;
  }
  function partnerFor(c) {
    return D.partners.find(function (p) { return p.id === c.partnerId; }) || null;
  }
  function memberFor(c) {
    return D.members.find(function (m) { return m.id === c.memberId; }) || null;
  }
  function isClosed(c) {
    return CLOSED.indexOf(c.status) >= 0;
  }
  function coverIssue(c) {
    const pol = policyFor(c);
    return pol && COVER_BLOCK.indexOf(pol.status) >= 0 ? pol : null;
  }
  function paymentsFor(c) {
    return D.payments.filter(function (p) { return p.policyId === c.policyId; })
      .slice()
      .sort(function (a, b) { return String(b.paidAt).localeCompare(String(a.paidAt)); });
  }
  function copyTimeline(c) {
    return c.timeline.map(function (t) { return Object.assign({}, t); });
  }
  function evidenceStats(c) {
    const total = c.evidence.length;
    const verified = c.evidence.filter(function (e) { return e.status === 'Verified'; }).length;
    return { total: total, verified: verified, pct: total ? Math.round((verified / total) * 100) : 0 };
  }
  function stallCount() {
    return D.claims.filter(function (c) {
      return c.timeline.some(function (t) { return String(t.date).toLowerCase().indexOf('over sla') >= 0; });
    });
  }

  /* ------------------------------------------------------------------ list */
  function listRender() {
    const tab = P.tab(TAB_KEY, 'all');
    const f = P.filters(FILTER_KEY, { q: '', type: '', partner: '', page: 1 });
    const q = String(f.q || '').trim().toLowerCase();

    const filtered = D.claims.filter(function (c) {
      if (tab !== 'all' && c.status !== tab) return false;
      if (f.type && c.type !== f.type) return false;
      if (f.partner && c.partnerId !== f.partner) return false;
      if (!q) return true;
      return (c.id + ' ' + c.memberName + ' ' + c.insurerRef + ' ' + c.type + ' ' + c.assessor).toLowerCase().indexOf(q) >= 0;
    });

    const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const page = Math.max(1, Math.min(Number(f.page) || 1, pages));
    const slice = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    const open = D.claims.filter(function (c) { return !isClosed(c); }).length;
    const awaiting = D.claims.filter(function (c) {
      return c.status === 'Info requested' || c.evidence.some(function (e) { return e.status === 'Requested'; });
    }).length;
    const settled = D.claims.filter(function (c) { return c.status === 'Declined'; }).length;
    const decided = D.claims.filter(function (c) { return DECIDED.indexOf(c.status) >= 0; }).length;
    const paidTotal = D.claims.reduce(function (s, c) {
      return s + (c.payout && c.payout.status === 'Paid' ? Number(c.payout.amount) || 0 : 0);
    }, 0);
    const paidCount = D.claims.filter(function (c) { return c.payout && c.payout.status === 'Paid'; }).length;
    const stalls = stallCount();

    const tabs = [{ key: 'all', label: 'All', count: D.claims.length }].concat(STATUS_TABS.map(function (s) {
      return { key: s, label: s, count: D.claims.filter(function (c) { return c.status === s; }).length };
    }));

    const types = [];
    D.claims.forEach(function (c) { if (types.indexOf(c.type) < 0) types.push(c.type); });
    const partners = D.partners.filter(function (p) {
      return D.claims.some(function (c) { return c.partnerId === p.id; });
    }).map(function (p) { return { value: p.id, label: p.short }; });

    let rows = '';
    slice.forEach(function (c) {
      const pol = policyFor(c);
      const blocked = !!coverIssue(c);
      rows += '<tr class="clickable" data-go="claims" data-id="' + esc(c.id) + '">' +
        '<td>' + ui.cellMain('<span class="mono">' + esc(c.id) + '</span>', esc(c.insurerRef)) + '</td>' +
        '<td>' + ui.cellMain(esc(c.memberName), esc('Policy ' + c.policyId + (pol ? ' · ' + pol.status : '')), { avatar: c.memberName, avatarCls: blocked ? 'amber' : '' }) + '</td>' +
        '<td>' + ui.badge(c.type, c.type === 'Accident' ? 'warn' : 'info') + '</td>' +
        '<td class="nowrap">' + esc(fmt.date(c.incident)) + '</td>' +
        '<td class="nowrap"><span class="small muted">' + esc(fmt.date(c.reported)) + '</span></td>' +
        '<td class="right nowrap">' + (c.benefit ? esc(fmt.etb(c.benefit, { decimals: 0 })) : '<span class="muted">—</span>') + '</td>' +
        '<td>' + ui.statusBadge(c.status) + '</td>' +
        '<td><span class="small muted">' + esc(c.assessor) + '</span></td>' +
        '</tr>';
    });
    if (!slice.length) {
      rows = '<tr><td colspan="8">' + ui.empty('No claims match these filters', 'Clear the search or switch tab to see the full register.') + '</td></tr>';
    }

    const slaNote = stalls.length
      ? 'Claim ' + esc(stalls[0].id) + ' is past the 5-day insurer decision SLA. Open the claim to escalate or record a decision.'
      : 'All open claims are inside the 5-day insurer decision service level.';

    return '' +
      '<div class="page-head">' +
        '<div><h1>Claims</h1><p>' + D.claims.length + ' claims in the register · ' + open + ' open and ' + awaiting + ' awaiting information. Evidence, insurer RFIs, decisions and wallet payouts in one workflow.</p></div>' +
        '<div class="page-actions">' +
          ui.btn('Export claims', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'claims' } }) +
          ui.btn('Information queue', { icon: 'filter', data: { act: 'claims.infoQueue' } }) +
        '</div>' +
      '</div>' +

      '<div class="grid c5">' +
        ui.kpi({ label: 'Open claims', value: String(open), icon: 'file', tint: 'amber', foot: 'Not yet paid or declined' }) +
        ui.kpi({ label: 'Awaiting information', value: String(awaiting), icon: 'alert', tint: 'red', foot: 'RFI or documents outstanding' }) +
        ui.kpi({ label: 'Avg decision time', value: '4.2', unit: 'days', icon: 'clock', tint: 'blue', foot: 'Rolling 30 days · SLA 5 days' }) +
        ui.kpi({ label: 'Paid to members · MTD', value: fmt.money(paidTotal, { decimals: 0 }), unit: 'ETB', icon: 'swap', tint: 'green', foot: paidCount + ' payouts reconciled' }) +
        ui.kpi({ label: 'Declined', value: String(settled), icon: 'x', tint: 'violet', foot: settled + ' of ' + decided + ' decisions' }) +
      '</div>' +

      '<section class="card" style="margin-top:18px">' +
        '<div class="card-head"><div><h3>Claim register</h3><small>Select a claim to open the evidence, RFI, decision and payout desk.</small></div>' +
          '<div class="spacer">' + ui.badge(filtered.length + ' shown', 'plain') + '</div></div>' +
        '<div style="padding:8px 18px 0">' + ui.tabs(tabs, tab, TAB_KEY) + '</div>' +
        '<div style="padding:12px 14px 4px">' +
          ui.filters({
            key: FILTER_KEY,
            search: { value: f.q, placeholder: 'Search claim or member…' },
            selects: [
              { key: 'type', value: f.type, options: [{ value: '', label: 'All claim types' }].concat(types) },
              { key: 'partner', value: f.partner, options: [{ value: '', label: 'All partners' }].concat(partners) }
            ]
          }) +
        '</div>' +
        '<div class="table-wrap"><table class="tbl">' +
          '<thead><tr><th>Claim</th><th>Member</th><th>Type</th><th>Incident</th><th>Reported</th><th class="right">Benefit</th><th>Status</th><th>Assessor</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table></div>' +
        '<div style="padding:0 14px 6px">' + ui.pager({ total: filtered.length, page: page, per: PER_PAGE, key: FILTER_KEY }) + '</div>' +
        '<div class="card-foot">' + ui.callout(slaNote, { tone: 'warn', icon: 'clock', title: 'Service level' }) + '</div>' +
      '</section>';
  }

  /* ---------------------------------------------------------------- detail */
  function notFound(id) {
    return '' +
      '<div class="page-head"><div><h1>Claim not found</h1><p>No claim matches ' + esc(id) + '. It may have been closed or the reference is incomplete.</p></div>' +
        '<div class="page-actions">' + ui.btn('All claims', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'claims' } }) + '</div></div>' +
      ui.empty('Nothing at this reference', 'Open the claim register to pick a claim.');
  }

  function coverWarning(c, pol) {
    if (!pol) return '';
    const grace = pol.status === 'Grace period' && pol.graceEnds && pol.graceEnds !== '—'
      ? ' Grace period ends ' + fmt.date(pol.graceEnds) + '.'
      : '';
    return ui.callout(
      'Policy <b>' + esc(pol.id) + '</b> is <b>' + esc(pol.status) + '</b>.' + esc(grace) +
      ' Approval is blocked until the contribution is settled or cover is reinstated. Keep the claim on hold, or decline it with a cover reason.',
      { tone: 'warn', icon: 'alert', title: 'Cover not in force — approval blocked' }
    );
  }

  function overviewCard(c) {
    const pol = policyFor(c);
    const member = memberFor(c);
    const partner = partnerFor(c);
    const blocked = coverIssue(c);
    const claimed = c.benefit ? fmt.etb(c.benefit, { decimals: 0 }) : '—';
    const decision = c.decisionNote || (c.status === 'Paid' ? 'Paid to member wallet' : c.status === 'Approved' ? 'Approved — awaiting payout queue' : 'Pending insurer decision');
    const showCoverIssue = blocked && DECIDED.indexOf(c.status) < 0;

    return ui.card({
      title: 'Claim summary',
      sub: esc(c.id) + ' · insurer ref ' + esc(c.insurerRef),
      actions: ui.statusBadge(c.status),
      body: '' +
        '<div class="row" style="align-items:flex-start;gap:12px">' +
          ui.av(c.memberName, { cls: 'lg' }) +
          '<div style="min-width:0"><b style="font-size:15px">' + esc(c.memberName) + '</b>' +
            '<div class="small muted">' + esc(c.type) + ' · incident ' + esc(fmt.date(c.incident)) + ' · reported ' + esc(fmt.dateTime(c.reported)) + '</div>' +
            '<div class="small muted">' + esc(member ? member.phone : '—') + ' · ' + esc(partner ? partner.short : 'Individual') + '</div>' +
          '</div>' +
          '<span class="spacer"></span>' +
          '<div style="text-align:right"><b style="font-size:16px">' + esc(claimed) + '</b><small class="muted" style="display:block">benefit claimed</small></div>' +
        '</div>' +
        '<div style="margin-top:16px">' +
          '<div class="row" style="margin-bottom:5px"><span class="small muted">Claim progress</span><span class="spacer small" style="font-weight:700">' + (Number(c.progress) || 0) + '%</span></div>' +
          ui.progress(c.progress, c.status === 'Paid' || c.status === 'Approved' ? 'green' : c.status === 'On hold' ? 'amber' : '') +
        '</div>' +
        '<div class="hr" style="margin:16px 0"></div>' +
        ui.kv([
          ['Policy', esc(c.policyId) + (pol ? ' · ' + ui.statusBadge(pol.status) : '')],
          ['Cover', pol ? esc(pol.packageName) + ' · sum assured ' + esc(fmt.etb(pol.sumAssured, { decimals: 0 })) : '<span class="muted">No policy linked</span>'],
          ['Assessor', esc(c.assessor)],
          ['Insurer reference', '<span class="mono">' + esc(c.insurerRef) + '</span>'],
          ['Incident date', esc(fmt.date(c.incident))],
          ['Reported', esc(fmt.dateTime(c.reported))],
          ['Benefit claimed', esc(claimed)],
          ['Decision', esc(decision)]
        ]) +
        '<p class="note" style="margin-top:14px">' + esc(c.description) + '</p>' +
        (showCoverIssue ? '<div style="margin-top:14px">' + coverWarning(c, blocked) + '</div>' : '') +
        (c.status === 'Declined' && c.decisionNote ? '<div style="margin-top:14px">' + ui.callout(esc(c.decisionNote), { tone: 'warn', icon: 'alert', title: 'Decline reason' }) + '</div>' : '')
    });
  }

  function decisionCard(c) {
    const pol = policyFor(c);
    const blocked = coverIssue(c);
    let body = '';

    if (c.status === 'Paid') {
      body = ui.callout('The benefit was approved and paid to the member wallet. The claim is closed.', { tone: 'success', icon: 'checkCircle', title: 'Settled' }) +
        '<div style="margin-top:12px">' + ui.kv([
          ['Approved benefit', esc(fmt.etb((c.payout && c.payout.amount) || c.benefit, { decimals: 0 }))],
          ['Decision note', esc(c.decisionNote || 'Approved by insurer')]
        ]) + '</div>';
    } else if (c.status === 'Approved') {
      body = ui.callout('Benefit approved. Queue the payout when the next disbursement cycle opens.', { tone: 'success', icon: 'checkCircle', title: 'Approved' }) +
        '<div style="margin-top:12px">' + ui.kv([
          ['Approved benefit', esc(fmt.etb(c.benefit, { decimals: 0 }))],
          ['Decision note', esc(c.decisionNote || 'Approved by insurer')]
        ]) + '</div>' +
        '<div class="note" style="margin-top:10px">The approved amount is locked. Use the payout panel to queue or settle the disbursement.</div>';
    } else if (c.status === 'Declined') {
      body = ui.callout(esc(c.decisionNote || 'Claim declined by the insurer.'), { tone: 'warn', icon: 'alert', title: 'Declined' }) +
        (c.rfi ? '<p class="note" style="margin-top:10px">' + esc(c.rfi) + '</p>' : '') +
        '<div class="note" style="margin-top:10px">A decline is final in this prototype. The member app surfaces the reason and the appeal route.</div>';
    } else {
      body = ui.field({
        label: 'Approved benefit (ETB)',
        id: 'claim-amount',
        type: 'number',
        min: 0,
        step: '1',
        value: c.benefit || '',
        hint: pol ? 'Policy sum assured ' + fmt.etb(pol.sumAssured, { decimals: 0 }) + ' · pre-filled from the claim' : 'No policy linked to this claim'
      }) +
        '<div class="btn-row" style="margin-top:12px">' +
          ui.btn('Approve benefit', { icon: 'checkCircle', data: { act: 'claims.approve', id: c.id }, disabled: !!blocked, title: blocked ? 'Approval blocked by cover status' : '' }) +
        '</div>' +
        (blocked ? '<div class="note" style="margin-top:8px;color:#92400E;font-weight:650">Approval is blocked while policy ' + esc(blocked.id) + ' is ' + esc(blocked.status.toLowerCase()) + '.</div>' : '') +
        '<div class="hr" style="margin:16px 0 14px"></div>' +
        ui.field({
          label: 'Decline reason',
          id: 'claim-decline-reason',
          options: [{ value: '', label: 'Select a reason' }].concat(DECLINE_REASONS)
        }) +
        '<div style="margin-top:10px">' + ui.field({
          label: 'Decision note',
          id: 'claim-decline-note',
          type: 'textarea',
          placeholder: 'Explain the decline for the member and the audit record'
        }) + '</div>' +
        '<div class="btn-row" style="margin-top:12px">' +
          ui.btn('Decline claim', { variant: 'danger', icon: 'x', data: { act: 'claims.decline', id: c.id } }) +
        '</div>';
    }

    return ui.card({
      title: 'Decision',
      sub: 'Benefit amount, decline reason and decision record',
      body: body
    });
  }

  function payoutCard(c) {
    const p = c.payout;
    let body = '';
    let actions = p ? ui.statusBadge(p.status) : ui.badge('Not queued', 'neutral');

    if (p && p.status === 'Paid') {
      body = ui.callout('Payout reconciled to M-PESA receipt ' + esc(p.ref) + '. The member wallet was credited.', { tone: 'success', icon: 'checkCircle', title: 'Payout paid' }) +
        '<div style="margin-top:12px">' + ui.kv([
          ['Amount', esc(fmt.etb(p.amount, { decimals: 0 }))],
          ['Reference', '<span class="mono">' + esc(p.ref) + '</span>'],
          ['Paid on', esc(fmt.dateTime(p.date))],
          ['Destination', 'Member M-PESA wallet']
        ]) + '</div>';
    } else if (p && p.status === 'Queued') {
      body = ui.callout('Queued for the next disbursement cycle. Mark paid once the M-PESA receipt is confirmed.', { tone: 'info', icon: 'clock', title: 'Payout queued' }) +
        '<div style="margin-top:12px">' + ui.kv([
          ['Amount', esc(fmt.etb(p.amount, { decimals: 0 }))],
          ['Reference', '<span class="muted">Pending M-PESA receipt</span>'],
          ['Scheduled', esc(p.date || 'Next cycle')],
          ['Destination', 'Member M-PESA wallet']
        ]) + '</div>' +
        '<div class="btn-row" style="margin-top:12px">' +
          ui.btn('Mark paid', { icon: 'wallet', data: { act: 'claims.payoutForm', id: c.id } }) +
        '</div>';
    } else if (c.status === 'Approved') {
      body = '<div class="note">The approved benefit is ready for disbursement to the verified member wallet.</div>' +
        '<div style="margin-top:12px">' + ui.kv([
          ['Approved amount', esc(fmt.etb(c.benefit, { decimals: 0 }))],
          ['Beneficiary', esc(c.memberName)],
          ['Destination', 'Member M-PESA wallet'],
          ['Status', ui.badge('Awaiting queue', 'warn')]
        ]) + '</div>' +
        '<div class="btn-row" style="margin-top:12px">' +
          ui.btn('Queue payout', { icon: 'swap', data: { act: 'claims.queuePayout', id: c.id } }) +
        '</div>';
    } else {
      body = '<div class="note">Payout actions unlock once the benefit is approved. Claims under review or declined cannot be paid.</div>' +
        '<div style="margin-top:12px">' + ui.kv([
          ['Destination', 'Member M-PESA wallet'],
          ['Benefit claimed', c.benefit ? esc(fmt.etb(c.benefit, { decimals: 0 })) : '<span class="muted">—</span>']
        ]) + '</div>';
    }

    return ui.card({
      title: 'Payout',
      sub: 'Wallet disbursement and reconciliation',
      actions: actions,
      body: body
    });
  }

  function evidenceCard(c) {
    const st = evidenceStats(c);
    const closed = isClosed(c);
    const rows = c.evidence.map(function (ev, i) {
      const state = ev.status || 'Requested';
      const tone = state === 'Verified' ? 'success' : state === 'Received' ? 'info' : state === 'Insufficient' ? 'danger' : 'warn';
      let control = '';
      if (!closed) {
        if (state === 'Requested') {
          control = ui.btn('Mark received', { variant: 'soft', size: 'sm', icon: 'check', data: { act: 'claims.evidence', id: c.id, idx: i, to: 'Received' } });
        } else if (state === 'Received') {
          control = ui.btn('Verify', { variant: 'soft', size: 'sm', icon: 'checkCircle', data: { act: 'claims.evidence', id: c.id, idx: i, to: 'Verified' } });
        } else if (state === 'Insufficient') {
          control = ui.btn('Request', { variant: 'ghost', size: 'sm', icon: 'mail', data: { act: 'claims.evidence', id: c.id, idx: i, to: 'Requested' } });
        }
      }
      return '<div class="list-row">' +
        '<span class="li-ic">' + ui.icon('file') + '</span>' +
        '<div class="li-main"><b>' + esc(ev.name) + '</b><small>' + esc(EVIDENCE_COPY[state] || state) + '</small></div>' +
        '<div class="li-right btn-row">' + ui.badge(state, tone) + control + '</div>' +
        '</div>';
    }).join('');

    return ui.card({
      title: 'Evidence checklist',
      sub: 'Required documents for ' + esc(c.type.toLowerCase()) + ' claims',
      actions: ui.badge(st.verified + ' of ' + st.total + ' verified', st.pct === 100 ? 'success' : 'warn'),
      body: '' +
        '<div class="row" style="margin-bottom:5px"><span class="small muted">Checklist completeness</span><span class="spacer small" style="font-weight:700">' + st.pct + '%</span></div>' +
        ui.progress(st.pct, st.pct === 100 ? 'green' : 'amber') +
        '<div class="list" style="margin-top:6px">' + rows + '</div>',
      foot: '<span class="note">' + (closed ? 'Claim closed — evidence is read-only and retained for audit.' : 'Document status is shared with the member app. Every change appends to the claim timeline.') + '</span>'
    });
  }

  function rfiCard(c) {
    const hasRfi = !!c.rfi;
    const closed = isClosed(c);
    let foot;
    if (closed) {
      foot = '<span class="note">Claim closed — RFI actions are disabled. The request history is retained for audit.</span>';
    } else if (!hasRfi) {
      foot = '<span class="note">No open request. RFIs raised by the assessor appear here with reminder controls.</span>';
    } else {
      foot = '<div class="btn-row">' +
        ui.btn('Send reminder', { variant: 'ghost', size: 'sm', icon: 'refresh', data: { act: 'claims.rfi.remind', id: c.id } }) +
        ui.btn('Mark response received', { variant: 'soft', size: 'sm', icon: 'checkCircle', data: { act: 'claims.rfi.received', id: c.id } }) +
        '<span class="spacer"></span><span class="note">Each action is logged</span>' +
        '</div>';
    }

    return ui.card({
      title: 'Information request (RFI)',
      sub: 'Insurer request, reminders and member response',
      actions: hasRfi ? ui.badge(closed ? 'Closed' : 'Open', closed ? 'neutral' : 'warn') : ui.badge('None', 'neutral'),
      body: hasRfi
        ? '<p style="font-size:12.5px;line-height:1.65">' + esc(c.rfi) + '</p>'
        : '<div class="note">No information request is open on this claim. RFIs raised by the assessor appear here with their reminder history.</div>',
      foot: foot
    });
  }

  function timelineCard(c) {
    const items = c.timeline.map(function (t) {
      return {
        label: esc(t.label),
        date: esc(t.date || ''),
        body: t.body ? esc(t.body) : '',
        done: t.done !== false
      };
    });
    return ui.card({
      title: 'Claim timeline',
      sub: 'Append-only record of every claim event',
      actions: ui.badge(c.timeline.length + ' events', 'plain'),
      body: '<div style="padding:4px 2px 0">' + ui.timeline(items) + '</div>'
    });
  }

  function paymentsCard(c) {
    const payments = paymentsFor(c);
    let rows = payments.map(function (p) {
      const when = p.paidAt && p.paidAt !== '—' ? fmt.dateTime(p.paidAt) : 'Due ' + fmt.date(p.dueDate);
      return '<tr>' +
        '<td class="nowrap"><span class="small">' + esc(when) + '</span></td>' +
        '<td class="right nowrap">' + esc(fmt.etb(p.amount, { decimals: 0 })) + '</td>' +
        '<td><span class="mono small">' + esc(p.mpesaRef) + '</span></td>' +
        '<td>' + ui.statusBadge(p.status) + '</td>' +
        '</tr>';
    }).join('');
    if (!payments.length) {
      rows = '<tr><td colspan="4">' + ui.empty('No contributions found', 'No premium payments are linked to this policy.') + '</td></tr>';
    }

    return ui.card({
      title: 'Related payments',
      sub: 'Premium contributions for policy ' + esc(c.policyId),
      actions: ui.btn('Open policy', { variant: 'ghost', size: 'sm', icon: 'shield', data: { go: 'policies', id: c.policyId } }),
      tight: true,
      body: '<div class="table-wrap"><table class="tbl">' +
        '<thead><tr><th>Paid</th><th class="right">Amount</th><th>M-PESA ref</th><th>Status</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>',
      foot: '<span class="note">Payouts are reconciled against the same verified member wallet.</span>'
    });
  }

  function detail(c) {
    const pol = policyFor(c);
    return '' +
      '<div class="page-head">' +
        '<div style="min-width:0">' +
          '<button type="button" class="btn quiet sm" data-go="claims" style="margin-bottom:8px">' + ui.icon('arrowLeft') + '<span>All claims</span></button>' +
          '<h1 style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' + esc(c.id) + ui.statusBadge(c.status) + '</h1>' +
          '<p>' + esc(c.memberName) + ' · ' + esc(c.type) + ' claim · incident ' + esc(fmt.date(c.incident)) + ' · policy ' + esc(c.policyId) + (pol ? ' · ' + esc(pol.status) : '') + '</p>' +
        '</div>' +
        '<div class="page-actions">' +
          ui.btn('Member profile', { variant: 'ghost', icon: 'users', data: { go: 'members', id: c.memberId } }) +
          ui.btn('Policy record', { variant: 'ghost', icon: 'shield', data: { go: 'policies', id: c.policyId } }) +
        '</div>' +
      '</div>' +

      '<div class="grid side-even">' +
        '<div class="stack">' + overviewCard(c) + evidenceCard(c) + '</div>' +
        '<div class="stack">' + decisionCard(c) + payoutCard(c) + rfiCard(c) + '</div>' +
      '</div>' +

      '<div class="grid side-even" style="margin-top:18px">' +
        timelineCard(c) +
        paymentsCard(c) +
      '</div>';
  }

  function render(ctx) {
    if (ctx && ctx.id) {
      const c = findClaim(ctx.id);
      return c ? detail(c) : notFound(ctx.id);
    }
    return listRender();
  }

  /* --------------------------------------------------------------- actions */
  P.action('claims.infoQueue', function () {
    P.setTab(TAB_KEY, 'Info requested');
    P.toast('Showing claims awaiting information');
  });

  P.action('claims.evidence', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    if (isClosed(c)) { P.toast('Closed claims cannot be changed', 'err'); return; }
    const idx = Number(d.idx);
    const to = d.to;
    if (!c.evidence[idx] || ['Requested', 'Received', 'Verified'].indexOf(to) < 0) return;

    const evidence = c.evidence.map(function (ev, i) {
      return i === idx ? Object.assign({}, ev, { status: to }) : Object.assign({}, ev);
    });
    const timeline = copyTimeline(c);
    const name = evidence[idx].name;
    const verb = to === 'Requested' ? 'Evidence requested' : to === 'Received' ? 'Evidence received' : 'Evidence verified';
    timeline.push({ label: verb + ' · ' + name, date: TODAY_LABEL, done: true });

    const changes = { evidence: evidence, timeline: timeline };
    if (to !== 'Requested' && c.status === 'Submitted') {
      const complete = evidence.every(function (ev) { return ev.status === 'Received' || ev.status === 'Verified'; });
      if (complete) {
        changes.status = 'Under review';
        changes.progress = Math.max(Number(c.progress) || 0, 40);
        timeline.push({ label: 'Evidence complete · sent to insurer review', date: TODAY_LABEL, done: true });
      }
    }

    const action = to === 'Requested' ? 'Requested claim evidence' : to === 'Received' ? 'Marked claim evidence received' : 'Verified claim evidence';
    P.store.patch('claims', c.id, changes, { action: action, note: name + ' · ' + to });
  });

  P.action('claims.rfi.remind', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    if (isClosed(c)) { P.toast('Closed claims cannot be changed', 'err'); return; }
    if (!c.rfi) { P.toast('There is no information request to remind', 'err'); return; }

    const timeline = copyTimeline(c);
    timeline.push({ label: 'RFI reminder sent to member', date: TODAY_LABEL, done: true });
    const rfi = c.rfi + ' Reminder sent ' + TODAY_LABEL + ' by SMS and app notification.';
    P.store.patch('claims', c.id, { rfi: rfi, timeline: timeline }, { action: 'Sent claim RFI reminder', note: 'RFI reminder sent for ' + c.id });
  });

  P.action('claims.rfi.received', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    if (isClosed(c)) { P.toast('Closed claims cannot be changed', 'err'); return; }
    if (!c.rfi) { P.toast('There is no information request to respond to', 'err'); return; }

    const timeline = copyTimeline(c);
    timeline.push({ label: 'Member response received · returned to insurer review', date: TODAY_LABEL, done: true });
    const changes = {
      rfi: c.rfi + ' Member response received ' + TODAY_LABEL + '.',
      timeline: timeline
    };
    if (c.status === 'Info requested') {
      changes.status = 'Under review';
      changes.progress = Math.max(Number(c.progress) || 0, 60);
    }
    P.store.patch('claims', c.id, changes, { action: 'Recorded claim RFI response', note: 'Member response received for ' + c.id });
  });

  P.action('claims.approve', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    if (DECIDED.indexOf(c.status) >= 0) { P.toast('This claim already has a decision', 'err'); return; }

    const pol = policyFor(c);
    const blocked = pol && COVER_BLOCK.indexOf(pol.status) >= 0;
    if (blocked) { P.toast('Approval blocked — policy ' + pol.id + ' is ' + pol.status.toLowerCase(), 'err'); return; }

    const input = document.getElementById('claim-amount');
    const amount = input ? Number(input.value) : NaN;
    if (!amount || isNaN(amount) || amount <= 0) { P.toast('Enter the approved benefit amount', 'err'); return; }
    if (pol && amount > pol.sumAssured) {
      P.toast('Amount exceeds the sum assured of ' + fmt.etb(pol.sumAssured, { decimals: 0 }), 'err');
      return;
    }

    const timeline = copyTimeline(c);
    timeline.push({ label: 'Benefit approved · ' + fmt.etb(amount, { decimals: 0 }), date: TODAY_LABEL, done: true });
    P.store.patch('claims', c.id, {
      status: 'Approved',
      benefit: amount,
      progress: 80,
      decisionNote: 'Approved ' + fmt.etb(amount, { decimals: 0 }) + ' on ' + TODAY_LABEL + '.',
      timeline: timeline
    }, { action: 'Approved claim benefit', note: 'Benefit approved · ' + fmt.etb(amount, { decimals: 0 }) });
  });

  P.action('claims.queuePayout', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    if (c.status !== 'Approved') { P.toast('Approve the benefit before queueing a payout', 'err'); return; }
    if (c.payout) { P.toast('A payout already exists for this claim', 'err'); return; }

    const amount = Number(c.benefit) || 0;
    const timeline = copyTimeline(c);
    timeline.push({ label: 'Payout queued · ' + fmt.etb(amount, { decimals: 0 }) + ' to member wallet', date: TODAY_LABEL, done: true });
    P.store.patch('claims', c.id, {
      status: 'Approved',
      progress: 90,
      payout: { amount: amount, status: 'Queued', ref: '—', date: 'Scheduled · next disbursement' },
      timeline: timeline
    }, { action: 'Queued claim payout', note: 'Payout queued · ' + fmt.etb(amount, { decimals: 0 }) });
  });

  P.action('claims.payoutForm', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    if (!c.payout) { P.toast('Queue the payout before marking it paid', 'err'); return; }
    if (c.payout.status === 'Paid') { P.toast('This payout is already marked paid', 'err'); return; }

    const amount = Number(c.payout.amount) || Number(c.benefit) || 0;
    P.modal({
      title: 'Mark payout as paid',
      sub: esc(c.id) + ' · ' + esc(c.memberName),
      body: ui.callout('Enter the M-PESA receipt and the date the member wallet was credited. This closes the payout and reconciles the claim.', { tone: 'info', icon: 'wallet', title: 'Wallet disbursement' }) +
        '<div style="margin:16px 0">' + ui.kv([
          ['Amount', esc(fmt.etb(amount, { decimals: 0 }))],
          ['Destination', 'Verified member M-PESA wallet'],
          ['Policy', esc(c.policyId)]
        ]) + '</div>' +
        '<div class="form-grid">' +
          ui.field({ label: 'Payout reference', id: 'payout-ref', placeholder: 'M-PESA receipt, e.g. MP-88124', hint: 'Required. Must match the disbursement receipt.' }) +
          ui.field({ label: 'Payout date', id: 'payout-date', type: 'date', value: D.TODAY }) +
        '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', data: { close: '1' } }) +
        ui.btn('Confirm payout', { icon: 'check', data: { act: 'claims.markPaid', id: c.id } })
    });
  });

  P.action('claims.markPaid', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    const refEl = document.getElementById('payout-ref');
    const dateEl = document.getElementById('payout-date');
    const ref = refEl && refEl.value ? refEl.value.trim() : '';
    const date = dateEl && dateEl.value ? dateEl.value : '';

    if (!ref) { P.toast('Payout reference is required', 'err'); if (refEl) refEl.focus(); return; }
    if (!date) { P.toast('Payout date is required', 'err'); if (dateEl) dateEl.focus(); return; }
    if (date > D.TODAY) { P.toast('Payout date cannot be in the future', 'err'); return; }

    const amount = Number(c.payout && c.payout.amount) || Number(c.benefit) || 0;
    const timeline = copyTimeline(c);
    timeline.push({ label: 'Wallet payout · ' + ref, date: fmt.date(date), done: true });
    P.closeModal();
    P.store.patch('claims', c.id, {
      status: 'Paid',
      progress: 100,
      payout: { amount: amount, status: 'Paid', ref: ref, date: date + ' 10:00' },
      timeline: timeline
    }, { action: 'Confirmed claim payout', note: 'Payout marked paid · ' + ref });
  });

  P.action('claims.decline', function (d) {
    const c = findClaim(d.id);
    if (!c) return;
    if (DECIDED.indexOf(c.status) >= 0) { P.toast('This claim already has a decision', 'err'); return; }

    const reasonEl = document.getElementById('claim-decline-reason');
    const noteEl = document.getElementById('claim-decline-note');
    const reason = reasonEl ? reasonEl.value : '';
    if (!reason) { P.toast('Select a decline reason', 'err'); return; }
    const note = noteEl ? noteEl.value.trim() : '';

    const timeline = copyTimeline(c);
    timeline.push({ label: 'Benefit declined · ' + reason, date: TODAY_LABEL, done: true });
    P.store.patch('claims', c.id, {
      status: 'Declined',
      progress: 100,
      benefit: 0,
      decisionNote: 'Declined: ' + reason + (note ? '. ' + note : '.'),
      timeline: timeline
    }, { action: 'Declined claim', note: 'Claim declined · ' + reason });
  });

  P.views.claims = {
    title: 'Claims',
    render: render
  };
})();
