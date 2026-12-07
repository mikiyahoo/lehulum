/* Dashboard — portfolio overview (PRD FR-19, business objectives) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const S = D.reportSeries;

  function portfolio() {
    const activePartners = D.partners.filter(p => p.status === 'Active');
    const members = D.partners.reduce((s, p) => s + p.members, 0);
    const enrolled = D.partners.reduce((s, p) => s + p.enrolled, 0);
    const policies = D.partners.reduce((s, p) => s + p.activePolicies, 0);
    const premium = D.partners.reduce((s, p) => s + p.premiumMtd, 0);
    return { members, enrolled, policies, premium, partners: activePartners.length, conversion: Math.round((enrolled / members) * 100) };
  }

  function rangeSeries(range) {
    const n = range === '3m' ? 3 : range === 'qtd' ? 3 : 6;
    const slice = (arr) => arr.slice(-n);
    return { months: slice(S.months), acquisition: slice(S.acquisition), enrolled: slice(S.enrolled), premium: slice(S.premium), claims: slice(S.claims) };
  }

  function render() {
    const p = portfolio();
    const range = P.tab('dashboard.range', '6m');
    const rs = rangeSeries(range);
    const queues = [
      { key: 'enrollments', label: 'Enrollments awaiting decision', value: D.enrollments.filter(e => e.status === 'Pending review' || e.status === 'Info requested').length, sub: 'Underwriting queue · SLA 4h', icon: 'clipboard', tone: 'warn' },
      { key: 'payments', label: 'Payment exceptions', value: D.payments.filter(x => x.status === 'Unmatched' || x.status === 'Reversed').length, sub: 'Reconciliation · finance ops', icon: 'wallet', tone: 'danger' },
      { key: 'claims', label: 'Claims needing action', value: D.claims.filter(c => c.status === 'Info requested' || c.status === 'On hold').length, sub: 'Evidence or RFI outstanding', icon: 'file', tone: 'info' },
      { key: 'rewards', label: 'Reward fulfilments pending', value: D.rewards.filter(r => r.status === 'Pending').length, sub: 'Telecom bundle gateway retry', icon: 'gift', tone: 'violet' },
      { key: 'support', label: 'Support cases open', value: D.cases.filter(c => c.status !== 'Resolved').length, sub: '1 breached SLA', icon: 'support', tone: 'warn' }
    ];

    const topPartners = D.partners.filter(x => x.status === 'Active').sort((a, b) => b.activePolicies - a.activePolicies).slice(0, 5);
    const maxPolicies = Math.max(...topPartners.map(t => t.activePolicies));

    const channelSeg = [
      { label: 'App', value: S.channels.App, color: '#FE353D' },
      { label: 'USSD', value: S.channels.USSD, color: '#FF9EA2' },
      { label: 'Assisted', value: S.channels.Assisted, color: '#FFD5D7' }
    ];

    return '' +
      '<div class="page-head">' +
        '<div><h1>Portfolio overview</h1><p>' + D.insurer.name + ' · M-PESA Income Protection · ' + fmt.date(D.TODAY) + '. Acquisition, cover, collections and claims across all approved partners.</p></div>' +
        '<div class="page-actions">' +
          ui.seg([{ key: '6m', label: '6 months' }, { key: 'qtd', label: 'QTD' }, { key: '3m', label: '3 months' }], range, 'dashboard.range') +
          ui.btn('Invite members', { variant: 'ghost', icon: 'plus', data: { act: 'members.invite' } }) +
          ui.btn('Export pack', { icon: 'download', data: { act: 'export.csv', entity: 'partners' } }) +
        '</div>' +
      '</div>' +

      /* KPI strip */
      '<div class="grid c4">' +
        ui.kpi({ label: 'Members reached', value: fmt.num(p.members), icon: 'users', tint: 'red', delta: '+8.4% vs Oct', foot: p.partners + ' active partners' }) +
        ui.kpi({ label: 'Active policies', value: fmt.num(p.policies), icon: 'shield', tint: 'green', delta: '+6.1% vs Oct', foot: 'In good standing' }) +
        ui.kpi({ label: 'Premium collected · MTD', value: fmt.compact(p.premium), unit: 'ETB', icon: 'wallet', tint: 'blue', delta: '+11.9% vs Oct', foot: 'Matched to policy ref.' }) +
        ui.kpi({ label: 'Open claims', value: D.claims.filter(c => !['Paid', 'Declined'].includes(c.status)).length, icon: 'file', tint: 'amber', delta: '-3 vs Nov', foot: 'Avg decision 4.2 days' }) +
      '</div>' +

      '<div class="grid c4" style="margin-top:14px">' +
        ui.kpi({ label: 'Association conversion', value: p.conversion, unit: '%', icon: 'trending', tint: 'violet', delta: '+2.1 pts', foot: p.enrolled.toLocaleString() + ' enrolled of ' + p.members.toLocaleString() }) +
        ui.kpi({ label: 'Consent coverage', value: D.totals.consentCoverage, unit: '%', icon: 'lock', tint: 'green', delta: 'On target', foot: 'Timestamped consents on file' }) +
        ui.kpi({ label: 'Claim payouts · MTD', value: fmt.compact(S.payouts[S.payouts.length - 1]), unit: 'ETB', icon: 'swap', tint: 'red', delta: '-20% vs Nov', foot: '3 payouts queued' }) +
        ui.kpi({ label: 'Rewards fulfilled · MTD', value: S.rewards[S.rewards.length - 1], icon: 'gift', tint: 'blue', delta: '+7.4%', foot: '6 reward categories live' }) +
      '</div>' +

      /* trend + channel mix */
      '<div class="grid side" style="margin-top:18px">' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Acquisition &amp; enrollment</h3><small>Invitations issued vs policies activated, last ' + rs.months.length + ' months</small></div>' +
            '<div class="spacer">' + ui.legend([{ label: 'Invited', color: '#FE353D' }, { label: 'Enrolled', color: '#FF9EA2' }]) + '</div></div>' +
          '<div class="card-body">' +
            ui.barChart({ labels: rs.months, series: [{ name: 'Invited', values: rs.acquisition }, { name: 'Enrolled', values: rs.enrolled }], height: 226 }) +
            '<div class="stat-strip" style="margin-top:14px">' +
              '<div><small>Invited · 6m</small><b>' + fmt.num(rs.acquisition.reduce((a, b) => a + b, 0)) + '</b></div>' +
              '<div><small>Enrolled · 6m</small><b>' + fmt.num(rs.enrolled.reduce((a, b) => a + b, 0)) + '</b></div>' +
              '<div><small>Activation rate</small><b>' + Math.round((rs.enrolled.reduce((a, b) => a + b, 0) / rs.acquisition.reduce((a, b) => a + b, 0)) * 100) + '%</b></div>' +
              '<div><small>Best channel</small><b>App · 68%</b></div>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Channel mix</h3><small>Consent &amp; servicing channel</small></div></div>' +
          '<div class="card-body" style="display:grid;place-items:center;gap:12px">' +
            ui.donut({ segments: channelSeg, centerValue: '68%', centerLabel: 'via App', size: 176 }) +
            ui.legend(channelSeg) +
            '<div class="note" style="text-align:center">Feature-phone members use USSD; partner desks support assisted registration.</div>' +
          '</div>' +
        '</section>' +
      '</div>' +

      /* queues + partners */
      '<div class="grid side" style="margin-top:18px">' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Operational queues</h3><small>Everything that needs a decision today</small></div>' +
            '<div class="spacer">' + ui.btn('Open reports', { variant: 'ghost', size: 'sm', icon: 'chart', data: { go: 'reports' } }) + '</div></div>' +
          '<div class="card-body tight"><div class="list">' +
            queues.map(q => '<div class="list-row"><span class="li-ic">' + P.icon(q.icon) + '</span>' +
              '<div class="li-main"><b>' + q.label + '</b><small>' + q.sub + '</small></div>' +
              '<div class="li-right row"><b style="font-size:17px">' + q.value + '</b>' +
              ui.btn('Review', { variant: 'ghost', size: 'sm', data: { go: q.key === 'support' ? 'support' : q.key } }) + '</div></div>').join('') +
          '</div></div>' +
          '<div class="card-foot">' + ui.callout('Two SLAs are at risk: claim IP-CLM-407921 (5 days over) and case IP-CASE-4468 (breached).', { tone: 'warn', icon: 'alert', title: 'Service levels' }) + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Partner performance</h3><small>Active policies by partner</small></div>' +
            '<div class="spacer"><button class="btn quiet sm" data-go="partners">All partners ' + P.icon('chevron') + '</button></div></div>' +
          '<div class="card-body tight"><div class="list">' +
            topPartners.map(t => '<div class="list-row"><span class="avatar sq">' + ui.esc(t.name.split(' ').map(w => w[0]).slice(0, 2).join('')) + '</span>' +
              '<div class="li-main"><b>' + ui.esc(t.short) + '</b><small>' + t.sector + ' · ' + t.region + '</small>' +
              '<div style="margin-top:6px">' + ui.progress((t.activePolicies / maxPolicies) * 100) + '</div></div>' +
              '<div class="li-right"><b>' + fmt.num(t.activePolicies) + '</b><small class="muted" style="display:block">policies</small></div></div>').join('') +
          '</div></div>' +
        '</section>' +
      '</div>' +

      /* product performance + activity */
      '<div class="grid side" style="margin-top:18px">' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Product performance</h3><small>Live and pilot packages</small></div>' +
            '<div class="spacer">' + ui.btn('Configure products', { variant: 'ghost', size: 'sm', icon: 'layers', data: { go: 'products' } }) + '</div></div>' +
          '<div class="table-wrap"><table class="tbl"><thead><tr><th>Package</th><th class="right">Enrolled</th><th class="right">Premium</th><th class="right">Share</th><th>Status</th></tr></thead><tbody>' +
            D.packages.map(pk => {
              const totalEnrolled = D.packages.reduce((s, x) => s + x.enrolled, 0) || 1;
              return '<tr class="clickable" data-go="products" data-id="' + pk.id + '"><td>' + ui.cellMain(ui.esc(pk.name), ui.esc(pk.tagline) + ' · ' + pk.version) + '</td>' +
                '<td class="right">' + fmt.num(pk.enrolled) + '</td>' +
                '<td class="right">' + fmt.etb(pk.premium, { decimals: 0 }) + '</td>' +
                '<td class="right">' + Math.round((pk.enrolled / totalEnrolled) * 100) + '%</td>' +
                '<td>' + ui.statusBadge(pk.status) + '</td></tr>';
            }).join('') + '</tbody></table></div>' +
        '</section>' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Recent activity</h3><small>Administrative audit trail</small></div>' +
            '<div class="spacer"><button class="btn quiet sm" data-go="audit">View all</button></div></div>' +
          '<div class="card-body tight"><div class="list">' +
            D.audit.slice(0, 6).map(a => '<div class="list-row"><span class="avatar" style="width:28px;height:28px;font-size:10px">' + ui.esc(fmt.initials(a.actor)) + '</span>' +
              '<div class="li-main"><b>' + ui.esc(a.action) + '</b><small>' + ui.esc(a.actor) + ' · ' + ui.esc(a.entityId || '') + '</small></div>' +
              '<div class="li-right muted small">' + fmt.dateTime(a.at).replace(' · ', ' · ') + '</div></div>').join('') +
          '</div></div>' +
        '</section>' +
      '</div>' +

      /* sector penetration */
      '<div class="grid side-even" style="margin-top:18px">' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Segment penetration</h3><small>Members by PRD occupational segment</small></div></div>' +
          '<div class="card-body">' + S.sectors.map(s => '<div style="padding:6px 0">' +
            '<div class="row" style="margin-bottom:5px"><span style="font-size:12.5px;font-weight:600">' + ui.esc(s.name) + '</span>' +
            '<span class="spacer muted small">' + fmt.num(s.members) + ' members · ' + s.penetration + '%</span></div>' +
            ui.progress((s.penetration / 7) * 100) + '</div>').join('') + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Premium collection</h3><small>Monthly contributions, ETB</small></div>' +
            '<div class="spacer">' + ui.badge('98.1% collected', 'success') + '</div></div>' +
          '<div class="card-body">' +
            ui.areaChart({ labels: rs.months, values: rs.premium, height: 190 }) +
            '<div class="row" style="margin-top:12px"><span class="small muted">Reconciliation</span><span class="spacer"></span>' +
            ui.btn('Open exception queue', { variant: 'soft', size: 'sm', icon: 'wallet', data: { go: 'payments' } }) + '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  P.views.dashboard = { title: 'Dashboard', group: 'Overview', render };
})();
