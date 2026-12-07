/* Reports & analytics — acquisition, collections, claims and rewards (FR-19, NFR reporting) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;
  const S = D.reportSeries;

  const RANGES = {
    '6m': { n: 6, label: '6 months' },
    qtd: { n: 3, label: 'QTD' },
    '3m': { n: 3, label: '3 months' }
  };

  /* ---------- small derived helpers ------------------------------------- */
  function rangeKey() { return P.tab('reports.range', '6m'); }
  function rangeMeta(key) { return RANGES[key] || RANGES['6m']; }
  function sum(arr) { return (arr || []).reduce(function (a, b) { return a + (Number(b) || 0); }, 0); }
  function pct(part, total) { return total ? Math.round((part / total) * 100) : 0; }
  function deltaPct(values) {
    if (!values || values.length < 2) return null;
    const prev = values[values.length - 2], last = values[values.length - 1];
    if (!prev) return null;
    const d = ((last - prev) / prev) * 100;
    return (d >= 0 ? '+' : '') + d.toFixed(1) + '%';
  }
  function monthSpan(months) {
    if (!months.length) return '—';
    return months[0] + '–' + months[months.length - 1];
  }
  function series(n) {
    const take = function (arr) { return arr.slice(-n); };
    return {
      months: take(S.months), acquisition: take(S.acquisition), enrolled: take(S.enrolled),
      premium: take(S.premium), claims: take(S.claims), payouts: take(S.payouts), rewards: take(S.rewards)
    };
  }
  function statStrip(items) {
    return '<div class="stat-strip" style="margin-top:14px">' + items.map(function (it) {
      return '<div><small>' + ui.esc(it[0]) + '</small><b>' + it[1] + '</b></div>';
    }).join('') + '</div>';
  }
  function exportBtn(entity) {
    return ui.btn('Export', { variant: 'ghost', size: 'sm', icon: 'download', data: { act: 'export.csv', entity: entity } });
  }
  function tableCard(title, sub, entity, table, foot) {
    return ui.card({ title: title, sub: sub, actions: exportBtn(entity), body: table, tight: true, foot: foot });
  }

  /* ---------- claim decision SLA ---------------------------------------- */
  const DECISION_SLA_DAYS = 14;

  function claimAge(c) {
    const reported = new Date(String(c.reported).slice(0, 10) + 'T00:00:00');
    const today = new Date(D.TODAY + 'T00:00:00');
    if (isNaN(reported)) return 0;
    return Math.max(0, Math.round((today - reported) / 86400000));
  }
  function claimOpen(c) { return c.status !== 'Paid' && c.status !== 'Declined'; }
  function claimDecided(c) { return c.status === 'Paid' || c.status === 'Declined' || c.status === 'Approved'; }
  function claimOverSla(c) { return !claimDecided(c) && claimAge(c) > DECISION_SLA_DAYS; }
  function openClaims() { return D.claims.filter(claimOpen); }
  function overSlaClaims() { return openClaims().filter(claimOverSla); }

  /* ---------- report sections ------------------------------------------- */
  function acquisitionCard(rs) {
    const invited = sum(rs.acquisition), enrolled = sum(rs.enrolled);
    return ui.card({
      title: 'Acquisition &amp; enrollment',
      sub: 'Invitations issued vs policies activated · ' + monthSpan(rs.months),
      actions: exportBtn('partners'),
      body:
        '<div class="row wrap" style="margin-bottom:6px">' +
          ui.legend([{ label: 'Invited', color: '#FE353D' }, { label: 'Enrolled', color: '#FF9EA2' }]) +
          '<span class="spacer note">Member counts per month</span>' +
        '</div>' +
        ui.barChart({
          labels: rs.months,
          series: [{ name: 'Invited', values: rs.acquisition }, { name: 'Enrolled', values: rs.enrolled }],
          height: 232
        }) +
        statStrip([
          ['Invited · range', fmt.num(invited)],
          ['Enrolled · range', fmt.num(enrolled)],
          ['Activation rate', pct(enrolled, invited) + '%'],
          ['Avg invitations / month', fmt.num(Math.round(invited / Math.max(1, rs.months.length)))]
        ])
    });
  }

  function channelCard() {
    const seg = [
      { label: 'App', value: S.channels.App, color: '#FE353D' },
      { label: 'USSD', value: S.channels.USSD, color: '#FF9EA2' },
      { label: 'Assisted', value: S.channels.Assisted, color: '#FFD5D7' }
    ];
    const total = seg.reduce(function (s, x) { return s + x.value; }, 0);
    const appShare = pct(S.channels.App, total);
    return ui.card({
      title: 'Channel mix',
      sub: 'Consent and servicing channel · current portfolio',
      actions: exportBtn('payments'),
      body:
        '<div style="display:grid;place-items:center;gap:12px">' +
          ui.donut({ segments: seg, centerValue: appShare + '%', centerLabel: 'via App', size: 176 }) +
          ui.legend(seg.map(function (s) {
            return { label: s.label + ' · ' + pct(s.value, total) + '%', color: s.color };
          })) +
          '<div class="note" style="text-align:center;max-width:300px">USSD carries ' + pct(S.channels.USSD, total) +
            '% of journeys and assisted desks ' + pct(S.channels.Assisted, total) + '%. Channel values come from the monthly report series.</div>' +
        '</div>'
    });
  }

  function premiumCard(rs) {
    const total = sum(rs.premium);
    let peak = 0;
    rs.premium.forEach(function (v, i) { if (v > rs.premium[peak]) peak = i; });
    return ui.card({
      title: 'Premium collected',
      sub: 'Monthly contributions, ETB · ' + monthSpan(rs.months),
      actions: exportBtn('payments'),
      body:
        ui.areaChart({ labels: rs.months, values: rs.premium, height: 214 }) +
        statStrip([
          ['Collected · range', fmt.etb(total, { decimals: 0 })],
          ['Avg / month', fmt.etb(Math.round(total / Math.max(1, rs.months.length)), { decimals: 0 })],
          ['Peak month', rs.months[peak] + ' · ' + fmt.compact(rs.premium[peak]) + ' ETB'],
          ['Latest month', fmt.compact(rs.premium[rs.premium.length - 1]) + ' ETB']
        ])
    });
  }

  function claimsCard(rs) {
    const claims = sum(rs.claims), payouts = sum(rs.payouts);
    const avg = claims ? Math.round(payouts / claims) : 0;
    const over = overSlaClaims().length;
    return ui.card({
      title: 'Claims vs payouts',
      sub: 'Claims reported and wallet payouts · ' + monthSpan(rs.months),
      actions: exportBtn('claims'),
      body:
        '<div class="row wrap" style="margin-bottom:6px">' +
          ui.legend([{ label: 'Claims reported', color: '#FE353D' }, { label: 'Payouts · ETB 000s', color: '#FF9EA2' }]) +
          '<span class="spacer note">Payouts scaled to thousands so both series share one axis</span>' +
        '</div>' +
        ui.barChart({
          labels: rs.months,
          series: [
            { name: 'Claims reported', values: rs.claims },
            { name: 'Payouts (ETB 000s)', values: rs.payouts.map(function (v) { return Math.round(v / 1000); }) }
          ],
          height: 214
        }) +
        statStrip([
          ['Claims · range', fmt.num(claims)],
          ['Payouts · range', fmt.etb(payouts, { decimals: 0 })],
          ['Avg payout / claim', fmt.etb(avg, { decimals: 0 })],
          ['Open claims over SLA', fmt.num(over)]
        ])
    });
  }

  function funnelCard() {
    const steps = S.funnel;
    const first = steps.length ? steps[0].value : 0;
    const last = steps.length ? steps[steps.length - 1].value : 0;
    return ui.card({
      title: 'Conversion funnel',
      sub: 'Invitation cohort · latest campaign, all channels',
      actions: exportBtn('partners'),
      body:
        ui.funnel(steps) +
        '<div class="note" style="margin-top:14px">Percentages are of invitations issued. ' +
          fmt.num(first) + ' invited → ' + fmt.num(last) + ' active policies (' + pct(last, first) + '% end-to-end).</div>'
    });
  }

  function sectorCard() {
    const total = sum(S.sectors.map(function (s) { return s.members; }));
    return tableCard(
      'Sector penetration',
      'Members and estimated penetration by PRD occupational segment',
      'partners',
      ui.table({
        columns: [
          { label: 'Segment' },
          { label: 'Members', align: 'right' },
          { label: 'Share of members' },
          { label: 'Penetration', align: 'right' }
        ],
        rows: S.sectors.map(function (s) {
          const share = pct(s.members, total);
          return {
            key: s.name,
            cells: [
              { html: '<b style="font-size:12.5px">' + ui.esc(s.name) + '</b>' },
              { html: fmt.num(s.members) },
              { html: '<div style="min-width:120px">' + ui.progRow(share) + '</div>' },
              { html: '<b>' + s.penetration.toFixed(1) + '%</b>' }
            ]
          };
        }),
        emptyTitle: 'No sector data'
      }),
      '<span class="small muted">' + fmt.num(total) + ' members across ' + S.sectors.length + ' segments. Penetration is the share of the addressable segment covered.</span>'
    );
  }

  function partnerCard() {
    const list = D.partners.slice().sort(function (a, b) { return b.premiumMtd - a.premiumMtd; });
    const totalMembers = sum(list.map(function (p) { return p.members; }));
    const totalEnrolled = sum(list.map(function (p) { return p.enrolled; }));
    const totalPolicies = sum(list.map(function (p) { return p.activePolicies; }));
    const totalPremium = sum(list.map(function (p) { return p.premiumMtd; }));

    const rows = list.map(function (p) {
      return '<tr class="clickable" data-go="partners" data-id="' + ui.esc(p.id) + '">' +
        '<td>' + ui.cellMain(ui.esc(p.short), ui.esc(p.name), { avatar: p.short, avatarCls: 'sq' }) + '</td>' +
        '<td>' + ui.badge(p.type, 'neutral') + '<div class="note" style="margin-top:3px">' + ui.esc(p.sector) + '</div></td>' +
        '<td class="right">' + fmt.num(p.members) + '</td>' +
        '<td class="right">' + fmt.num(p.enrolled) + '</td>' +
        '<td class="right"><b>' + p.conversion + '%</b></td>' +
        '<td class="right">' + fmt.num(p.activePolicies) + '</td>' +
        '<td class="right"><b>' + fmt.etb(p.premiumMtd, { decimals: 0 }) + '</b></td>' +
        '</tr>';
    }).join('');

    const table = '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Partner</th><th>Type / sector</th><th class="right">Members</th><th class="right">Enrolled</th>' +
      '<th class="right">Conversion</th><th class="right">Active policies</th><th class="right">Premium MTD</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';

    return tableCard(
      'Partner performance',
      'Reach, conversion and premium by partner · current month',
      'partners',
      table,
      '<span class="small muted">' + list.length + ' partners · ' + fmt.num(totalMembers) + ' members reached · ' +
        fmt.num(totalEnrolled) + ' enrolled · ' + fmt.num(totalPolicies) + ' active policies · ' +
        fmt.etb(totalPremium, { decimals: 0 }) + ' premium MTD</span>'
    );
  }

  function claimSlaCard() {
    const open = openClaims().slice().sort(function (a, b) { return claimAge(b) - claimAge(a); });
    const over = overSlaClaims();
    const avgAge = open.length ? Math.round(sum(open.map(claimAge)) / open.length) : 0;

    const rows = open.map(function (c) {
      return {
        key: c.id,
        cells: [
          { html: ui.cellMain('<a class="link" href="#/claims/' + ui.esc(c.id) + '">' + ui.esc(c.id) + '</a>', ui.esc(c.memberName)) },
          { html: ui.esc(c.type) },
          { html: fmt.date(c.reported) },
          { html: '<b>' + claimAge(c) + '</b> <span class="muted small">days</span>' },
          { html: ui.statusBadge(c.status) },
          { html: claimOverSla(c) ? ui.badge('Over SLA', 'danger') : ui.badge('Within SLA', 'success') }
        ]
      };
    });

    const callout = over.length
      ? ui.callout('Beyond the ' + DECISION_SLA_DAYS + '-day decision target: ' + over.map(function (c) { return ui.esc(c.id); }).join(', ') +
        '. Escalate with the assessor named on each claim.', { tone: 'warn', icon: 'alert', title: 'Decision SLA' })
      : ui.callout('All open claims are within the ' + DECISION_SLA_DAYS + '-day decision target.', { tone: 'success', icon: 'checkCircle', title: 'Decision SLA' });

    return ui.card({
      title: 'Claim decision SLA',
      sub: 'Open claims aged against a ' + DECISION_SLA_DAYS + '-day decision target',
      actions: exportBtn('claims'),
      body:
        ui.table({
          columns: [
            { label: 'Claim' }, { label: 'Type' }, { label: 'Reported' },
            { label: 'Age', align: 'right' }, { label: 'Status' }, { label: 'SLA' }
          ],
          rows: rows,
          emptyTitle: 'No open claims',
          emptyText: 'Every claim has a decision.'
        }) +
        '<div class="stat-strip" style="margin-top:14px">' +
          '<div><small>Open claims</small><b>' + open.length + '</b></div>' +
          '<div><small>Over SLA</small><b>' + over.length + '</b></div>' +
          '<div><small>Average age</small><b>' + avgAge + ' days</b></div>' +
          '<div><small>Oldest</small><b>' + (open.length ? claimAge(open[0]) + ' days' : '—') + '</b></div>' +
        '</div>' +
        '<div style="margin-top:14px">' + callout + '</div>'
    });
  }

  function rewardCard(rs) {
    const rules = D.rewardRules;
    const fulfilled = D.rewards.filter(function (r) { return r.status === 'Fulfilled'; }).length;
    const pending = D.rewards.filter(function (r) { return r.status === 'Pending'; }).length;

    const rows = D.rewards.map(function (r) {
      const rule = rules.find(function (x) { return x.id === r.ruleId; }) || {};
      return {
        key: r.id,
        cells: [
          {
            html: ui.cellMain(ui.esc(r.title),
              '<a class="link" href="#/members/' + ui.esc(r.memberId) + '">' + ui.esc(r.memberName) + '</a> · ' + ui.esc(r.id))
          },
          { html: ui.esc(r.category) },
          { html: '<b style="font-size:12px">' + ui.esc(rule.id || r.ruleId) + '</b><div class="note">' + ui.esc(rule.fulfilment || '—') + '</div>' },
          { html: fmt.date(r.issued) },
          { html: fmt.date(r.expires) },
          { html: ui.statusBadge(r.status) },
          { html: '<span class="mono small">' + ui.esc(r.ref) + '</span>' }
        ]
      };
    });

    return ui.card({
      title: 'Reward fulfilment',
      sub: 'Issued rewards, rule fulfilment channel and expiry · all categories',
      actions: exportBtn('rewards'),
      body:
        '<div class="stat-strip" style="margin-bottom:14px">' +
          '<div><small>Issued · range</small><b>' + fmt.num(sum(rs.rewards)) + '</b></div>' +
          '<div><small>Fulfilled · all time</small><b>' + fulfilled + '</b></div>' +
          '<div><small>Pending fulfilment</small><b>' + pending + '</b></div>' +
          '<div><small>Fulfilment rate</small><b>' + pct(fulfilled, D.rewards.length) + '%</b></div>' +
        '</div>' +
        ui.table({
          columns: [
            { label: 'Reward' }, { label: 'Category' }, { label: 'Rule' }, { label: 'Issued' },
            { label: 'Expires' }, { label: 'Status' }, { label: 'Reference' }
          ],
          rows: rows,
          emptyTitle: 'No rewards issued'
        }) +
        '<div class="note" style="margin-top:12px">' + rules.length + ' configured rules. Telecom bundle delivery is retried through the bundle API; vouchers and promo codes carry their own reference.</div>'
    });
  }

  /* ---------- page ------------------------------------------------------ */
  function render() {
    const key = rangeKey();
    const meta = rangeMeta(key);
    const rs = series(meta.n);
    const invited = sum(rs.acquisition), enrolled = sum(rs.enrolled);
    const premium = sum(rs.premium), payouts = sum(rs.payouts), claims = sum(rs.claims);
    const over = overSlaClaims().length;

    return '' +
      '<div class="page-head">' +
        '<div><h1>Reports &amp; analytics</h1><p>Acquisition, collections, claims and rewards for ' + meta.label +
          '. Every figure is derived from the reporting series, partner register and operational records; exports use the same data.</p></div>' +
        '<div class="page-actions">' +
          ui.seg([{ key: '6m', label: '6 months' }, { key: 'qtd', label: 'QTD' }, { key: '3m', label: '3 months' }], key, 'reports.range') +
          ui.btn('Report pack', { icon: 'download', data: { act: 'reports.pack' } }) +
        '</div>' +
      '</div>' +

      '<div class="grid c4">' +
        ui.kpi({
          label: 'Invitations issued', value: fmt.num(invited), icon: 'users', tint: 'red',
          delta: deltaPct(rs.acquisition), foot: 'Across all partners · ' + meta.label
        }) +
        ui.kpi({
          label: 'Policies enrolled', value: fmt.num(enrolled), icon: 'shield', tint: 'green',
          delta: deltaPct(rs.enrolled), foot: pct(enrolled, invited) + '% activation of invitations'
        }) +
        ui.kpi({
          label: 'Premium collected', value: fmt.compact(premium), unit: 'ETB', icon: 'wallet', tint: 'blue',
          delta: deltaPct(rs.premium), foot: 'Sum of monthly contributions · ' + monthSpan(rs.months)
        }) +
        ui.kpi({
          label: 'Claim payouts', value: fmt.compact(payouts), unit: 'ETB', icon: 'swap', tint: 'amber',
          delta: deltaPct(rs.payouts), foot: fmt.num(claims) + ' claims · ' + fmt.etb(claims ? Math.round(payouts / claims) : 0, { decimals: 0 }) + ' avg'
        }) +
      '</div>' +

      '<div class="grid side" style="margin-top:18px">' +
        acquisitionCard(rs) +
        channelCard() +
      '</div>' +

      '<div class="grid side-even" style="margin-top:18px">' +
        premiumCard(rs) +
        claimsCard(rs) +
      '</div>' +

      '<div class="grid side-even" style="margin-top:18px">' +
        funnelCard() +
        sectorCard() +
      '</div>' +

      '<div class="section" style="margin-top:18px">' + partnerCard() + '</div>' +
      '<div class="section" style="margin-top:18px">' + claimSlaCard() + '</div>' +
      '<div class="section" style="margin-top:18px">' + rewardCard(rs) + '</div>' +

      '<div class="note" style="margin-top:16px">Report pack includes acquisition, premium, claims, channel, funnel, partner, sector, SLA and reward sections. ' +
        'Open claims over the decision target: ' + over + '. Exports write the underlying records as CSV.</div>';
  }

  P.action('reports.pack', function () {
    const label = rangeMeta(rangeKey()).label;
    P.store.log('Queued report pack', 'reports', label, '—', 'Queued');
    P.toast('Report pack queued');
  });

  P.views.reports = { title: 'Reports & analytics', render };
})();
