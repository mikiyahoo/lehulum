/* ==========================================================================
   M-PESA Income Protection — Portal core
   Data store, formatters, SVG charts, UI kit, drawers, modals, toasts.
   Exposes: Portal.data, Portal.state, Portal.store, Portal.ui, Portal.fmt,
            Portal.go, Portal.rerender, Portal.filters
   ========================================================================== */
window.Portal = (function () {
  'use strict';

  const data = window.PORTAL_DATA;
  const clone = typeof structuredClone === 'function' ? structuredClone : (v) => JSON.parse(JSON.stringify(v));
  const DB = clone(data);

  const state = {
    user: { name: 'Hiwot Dereje', role: 'Insurer Admin', initials: 'HD', scope: 'All partners · all products' },
    route: { name: 'dashboard', id: null, query: {} },
    filters: {},
    notifications: DB.notifications.slice(),
    unread: 3
  };

  /* ---------- Formatters ------------------------------------------------- */
  const fmt = {
    money(n, opts) {
      if (n === null || n === undefined || n === '—' || isNaN(n)) return '—';
      const v = Number(n);
      const s = v.toLocaleString('en-US', { minimumFractionDigits: opts && opts.decimals === 0 ? 0 : 2, maximumFractionDigits: opts && opts.decimals === 0 ? 0 : 2 });
      return s;
    },
    etb(n, opts) { return fmt.money(n, opts) + ' ETB'; },
    compact(n) {
      const v = Number(n) || 0;
      if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
      if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
      return String(v);
    },
    num(n) { return Number(n || 0).toLocaleString('en-US'); },
    pct(n, dec) { return (Number(n) || 0).toFixed(dec === undefined ? 1 : dec) + '%'; },
    date(iso) {
      if (!iso || iso === '—') return '—';
      const d = new Date(String(iso).replace(' ', 'T'));
      if (isNaN(d)) return iso;
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    },
    dateTime(iso) {
      if (!iso || iso === '—') return '—';
      const [d, t] = String(iso).split(' ');
      return fmt.date(d) + (t ? ' · ' + t : '');
    },
    rel(iso) {
      if (!iso || iso === '—') return '—';
      const d = new Date(String(iso).replace(' ', 'T'));
      const now = new Date('2026-12-04T09:30:00');
      const days = Math.round((d - now) / 86400000);
      if (days === 0) return 'Today';
      if (days === 1) return 'Tomorrow';
      if (days === -1) return 'Yesterday';
      if (days > 1 && days < 30) return 'In ' + days + ' days';
      if (days < -1 && days > -30) return Math.abs(days) + ' days ago';
      return fmt.date(iso);
    },
    initials(name) { return String(name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(); },
    title(s) { return String(s || '').replace(/_/g, ' '); }
  };

  /* ---------- Icons ------------------------------------------------------ */
  const P = {
    dashboard: '<path d="M3 13h8V3H3v10Zm0 8h8v-5H3v5Zm10 0h8V11h-8v10Zm0-13h8V3h-8v5Z"/>',
    partners: '<path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/><path d="M2 21v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2"/><path d="M16 3.5a4 4 0 0 1 0 7.5"/><path d="M18 14.5a5 5 0 0 1 4 4.5v2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>',
    wallet: '<path d="M4 6.5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h13"/><path d="M17 13h4"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 3-4 3 2 4-6"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    support: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.9 4.9 4.2 4.2m5.8 5.8 4.2 4.2m0-14.2-4.2 4.2m-5.8 5.8-4.2 4.2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.7 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v5M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    filter: '<path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6 10-6"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    mobile: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    trending: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    swap: '<path d="M17 2l4 4-4 4"/><path d="M3 6h18"/><path d="M7 22l-4-4 4-4"/><path d="M21 18H3"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/>',
    route: '<circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h4a4 4 0 0 0 4-4V9"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z"/>',
    dots: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>'
  };

  function icon(name, cls) {
    const p = P[name] || P.info;
    return '<svg viewBox="0 0 24 24" class="' + (cls || '') + '" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }

  /* ---------- UI kit ----------------------------------------------------- */
  const ui = {
    esc(v) {
      return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    icon,

    av(name, opts) {
      opts = opts || {};
      return '<span class="avatar ' + (opts.cls || '') + '" title="' + ui.esc(name) + '">' + ui.esc(opts.initials || fmt.initials(name)) + '</span>';
    },

    badge(text, tone) {
      const t = { success: 'success', green: 'success', warn: 'warn', amber: 'warn', danger: 'danger', red: 'danger', info: 'info', blue: 'info', violet: 'violet', brand: 'brand', neutral: '' }[tone] || '';
      return '<span class="badge ' + t + '">' + ui.esc(text) + '</span>';
    },

    statusBadge(status) {
      const map = {
        Active: 'success', Live: 'success', Paid: 'success', Matched: 'success', Fulfilled: 'success', Approved: 'success', Resolved: 'success', Verified: 'success', Sent: 'success',
        'Pending review': 'warn', Pending: 'warn', 'Info requested': 'warn', 'On hold': 'warn', Grace: 'warn', 'Grace period': 'warn', Queued: 'warn', Draft: 'neutral', Partial: 'warn', Requested: 'warn', Received: 'info', Referral: 'warn', Invited: 'info',
        Submitted: 'info', 'Under review': 'info', Open: 'info', Issued: 'info', Pilot: 'info', Onboarding: 'info', Unmatched: 'warn', 'Not started': 'neutral',
        Declined: 'danger', Failed: 'danger', Lapsed: 'danger', Expired: 'danger', Reversed: 'danger', Suspended: 'danger', Cancelled: 'neutral', Escalated: 'danger', Breached: 'danger', Insufficient: 'danger'
      };
      return ui.badge(status, map[status] || 'neutral');
    },

    btn(label, opts) {
      opts = opts || {};
      const cls = ['btn', opts.variant || '', opts.size || '', opts.block ? 'block' : ''].filter(Boolean).join(' ');
      const attrs = [
        'class="' + cls + '"',
        opts.id ? 'id="' + opts.id + '"' : '',
        opts.data ? Object.keys(opts.data).map(k => 'data-' + k + '="' + ui.esc(opts.data[k]) + '"').join(' ') : '',
        opts.disabled ? 'disabled' : '',
        opts.title ? 'title="' + ui.esc(opts.title) + '"' : '',
        opts.attrs || ''
      ].filter(Boolean).join(' ');
      return '<button type="button" ' + attrs + '>' + (opts.icon ? icon(opts.icon) : '') + (label ? '<span>' + label + '</span>' : '') + '</button>';
    },

    card(opts) {
      opts = opts || {};
      let h = '<section class="card ' + (opts.cls || '') + '"' + (opts.id ? ' id="' + opts.id + '"' : '') + '>';
      if (opts.title || opts.actions) {
        h += '<div class="card-head"><div><h3>' + (opts.title || '') + '</h3>' + (opts.sub ? '<small>' + opts.sub + '</small>' : '') + '</div>' +
          (opts.actions ? '<div class="spacer btn-row">' + opts.actions + '</div>' : '') + '</div>';
      }
      h += '<div class="card-body ' + (opts.tight ? 'tight' : '') + '">' + (opts.body || '') + '</div>';
      if (opts.foot) h += '<div class="card-foot">' + opts.foot + '</div>';
      return h + '</section>';
    },

    kpi(o) {
      const d = o.delta;
      const negative = d !== null && d !== undefined && /^-/.test(String(d));
      const flat = d !== null && d !== undefined && /^(0|On target|no change)/i.test(String(d));
      const dcls = negative ? 'down' : (flat ? 'flat' : '');
      return '<div class="kpi ' + (o.tint ? 'tint-' + o.tint : '') + '">' +
        '<div class="kpi-top"><span class="kpi-ic">' + icon(o.icon || 'chart') + '</span><span class="kpi-label">' + ui.esc(o.label) + '</span></div>' +
        '<div class="kpi-val">' + o.value + (o.unit ? ' <small>' + o.unit + '</small>' : '') + '</div>' +
        (d !== null && d !== undefined || o.foot
          ? '<div class="kpi-foot">' + (d !== null && d !== undefined ? '<span class="delta ' + dcls + '">' + ui.esc(d) + '</span>' : '') + (o.foot ? '<span class="muted small">' + o.foot + '</span>' : '') + '</div>'
          : '') +
        '</div>';
    },

    table(o) {
      const cols = o.columns || [];
      let h = '<div class="table-wrap"><table class="tbl">';
      if (o.head !== false) {
        h += '<thead><tr>' + cols.map(c => '<th class="' + (c.align === 'right' ? 'right' : '') + ' ' + (c.cls || '') + '">' + c.label + '</th>').join('') + '</tr></thead>';
      }
      h += '<tbody>';
      if (!o.rows || !o.rows.length) {
        h += '<tr><td colspan="' + Math.max(cols.length, 1) + '">' + ui.empty(o.emptyTitle || 'Nothing here yet', o.emptyText || '') + '</td></tr>';
      } else {
        o.rows.forEach(r => {
          h += '<tr ' + (o.onRow ? 'class="clickable" data-row="' + ui.esc(r.key) + '"' : '') + '>';
          h += r.cells.map((c, i) => '<td class="' + (cols[i] && cols[i].align === 'right' ? 'right' : '') + ' ' + (cols[i] && cols[i].cls || '') + '">' + c.html + '</td>').join('');
          h += '</tr>';
        });
      }
      return h + '</tbody></table></div>';
    },

    cellMain(main, sub, opts) {
      opts = opts || {};
      return '<div class="cell-main">' + (opts.avatar ? ui.av(opts.avatar, { cls: opts.avatarCls || '' }) : '') +
        '<div style="min-width:0"><b>' + main + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div></div>';
    },

    empty(title, text) {
      return '<div class="empty">' + icon('search') + '<b>' + ui.esc(title) + '</b>' + (text ? '<span class="small">' + ui.esc(text) + '</span>' : '') + '</div>';
    },

    progress(pct, tone) {
      return '<div class="prog ' + (tone || '') + '"><i style="width:' + Math.max(0, Math.min(100, Number(pct) || 0)) + '%"></i></div>';
    },

    progRow(pct, tone) {
      return '<div class="prog-row">' + ui.progress(pct, tone) + '<b>' + Math.round(pct) + '%</b></div>';
    },

    callout(text, opts) {
      opts = opts || {};
      return '<div class="callout ' + (opts.tone || '') + '">' + icon(opts.icon || 'info') + '<div>' + (opts.title ? '<b>' + opts.title + '</b>' : '') + text + '</div></div>';
    },

    kv(pairs, cls) {
      return '<dl class="kv ' + (cls || '') + '">' + pairs.map(p => '<dt>' + p[0] + '</dt><dd>' + p[1] + '</dd>').join('') + '</dl>';
    },

    field(o) {
      const id = o.id || ('f-' + Math.random().toString(36).slice(2, 7));
      const attrs = [
        'id="' + id + '"',
        o.type ? 'type="' + o.type + '"' : '',
        o.placeholder ? 'placeholder="' + ui.esc(o.placeholder) + '"' : '',
        o.value !== undefined && o.value !== null ? 'value="' + ui.esc(o.value) + '"' : '',
        o.min !== undefined ? 'min="' + o.min + '"' : '',
        o.step ? 'step="' + o.step + '"' : '',
        o.name ? 'name="' + o.name + '"' : ''
      ].filter(Boolean).join(' ');
      let control;
      if (o.options) {
        control = '<select ' + attrs + '>' + o.options.map(opt => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const label = typeof opt === 'string' ? opt : opt.label;
          const sel = String(o.value) === String(val) ? ' selected' : '';
          return '<option value="' + ui.esc(val) + '"' + sel + '>' + ui.esc(label) + '</option>';
        }).join('') + '</select>';
      } else if (o.type === 'textarea') {
        control = '<textarea ' + attrs + '>' + ui.esc(o.value || '') + '</textarea>';
      } else {
        control = '<input ' + attrs + '>';
      }
      return '<div class="field" data-field="' + id + '">' + (o.label ? '<label for="' + id + '">' + o.label + '</label>' : '') + control + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</div>';
    },

    timeline(items) {
      return '<div class="timeline">' + items.map((it, i) => {
        const done = it.done !== false;
        return '<div class="tl-item ' + (done ? 'done ' : '') + (it.tone || '') + '">' +
          '<div class="tl-mark"><i></i>' + (i < items.length - 1 ? '<b></b>' : '') + '</div>' +
          '<div class="tl-copy"><strong>' + it.label + '</strong>' + (it.date ? '<small>' + it.date + '</small>' : '') + (it.body ? '<small>' + it.body + '</small>' : '') + (it.badge || '') + '</div>' +
          '</div>';
      }).join('') + '</div>';
    },

    listRows(rows) {
      return '<div class="list">' + rows.map(r =>
        '<div class="list-row">' + (r.icon ? '<span class="li-ic">' + icon(r.icon) + '</span>' : (r.avatar ? ui.av(r.avatar, { cls: r.avatarCls || '' }) : '')) +
        '<div class="li-main"><b>' + r.title + '</b>' + (r.sub ? '<small>' + r.sub + '</small>' : '') + '</div>' +
        '<div class="li-right">' + (r.right || '') + '</div></div>').join('') + '</div>';
    },

    /* ---- charts (inline SVG) ---- */
    barChart(o) {
      const w = 640, h = o.height || 210, padL = 42, padB = 26, padT = 16;
      const labels = o.labels, series = o.series;
      const max = Math.max(1, ...series.flatMap(s => s.values));
      const innerW = w - padL - 10, innerH = h - padB - padT;
      const groupW = innerW / labels.length;
      const barW = Math.min(19, (groupW - 14) / Math.max(1, series.length));
      let bars = '';
      const palette = ['#FE353D', '#FFB3B6', '#FFD9DB'];
      labels.forEach((lab, i) => {
        const gx = padL + i * groupW + groupW / 2;
        series.forEach((s, si) => {
          const v = s.values[i];
          const bh = Math.max(2, (v / max) * innerH);
          const x = gx - (series.length * barW + (series.length - 1) * 4) / 2 + si * (barW + 4);
          bars += '<rect class="bar' + (si ? ' alt' : '') + '" x="' + x.toFixed(1) + '" y="' + (padT + innerH - bh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="3.5" style="' + (s.color ? 'fill:' + s.color : 'fill:' + palette[si % palette.length]) + ';opacity:1"><title>' + ui.esc(s.name + ' · ' + lab + ': ' + fmt.num(v)) + '</title></rect>';
        });
        bars += '<text class="axis" x="' + gx.toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle">' + ui.esc(lab) + '</text>';
      });
      const gid = 'g' + Math.random().toString(36).slice(2, 7);
      return '<div class="chart"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img">' +
        '<defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FE353D" stop-opacity=".25"/><stop offset="1" stop-color="#FE353D" stop-opacity="0"/></linearGradient></defs>' +
        [0, 1, 2, 3].map(k => {
          const y = padT + (innerH / 3) * k;
          const val = Math.round(max - (max / 3) * k);
          return '<line class="grid-line" x1="' + padL + '" x2="' + (w - 6) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>' +
            '<text class="axis" x="' + (padL - 8) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end">' + fmt.compact(val) + '</text>';
        }).join('') +
        bars + '</svg></div>';
    },

    areaChart(o) {
      const w = 640, h = o.height || 200, padL = 34, padR = 10, padB = 26, padT = 14;
      const vals = o.values;
      const max = Math.max(1, ...vals), min = Math.min(0, ...vals);
      const innerW = w - padL - padR, innerH = h - padB - padT;
      const pts = vals.map((v, i) => {
        const x = padL + (innerW * i) / Math.max(1, vals.length - 1);
        const y = padT + innerH - ((v - min) / Math.max(1, max - min)) * innerH;
        return [x, y];
      });
      const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      const area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (padT + innerH) + ' L' + pts[0][0].toFixed(1) + ' ' + (padT + innerH) + ' Z';
      const gid = 'a' + Math.random().toString(36).slice(2, 7);
      return '<div class="chart"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img">' +
        '<defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + (o.color || '#FE353D') + '" stop-opacity=".22"/><stop offset="1" stop-color="' + (o.color || '#FE353D') + '" stop-opacity="0"/></linearGradient></defs>' +
        [0, 1, 2, 3].map(k => { const y = padT + (innerH / 3) * k; return '<line class="grid-line" x1="' + padL + '" x2="' + (w - padR) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>'; }).join('') +
        '<path d="' + area + '" fill="url(#' + gid + ')"/>' +
        '<path class="line" d="' + line + '" style="stroke:' + (o.color || '#FE353D') + '"/>' +
        pts.map((p, i) => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#FFF" stroke="' + (o.color || '#FE353D') + '" stroke-width="2"><title>' + ui.esc((o.labels ? o.labels[i] : '') + ': ' + fmt.num(vals[i])) + '</title></circle>').join('') +
        (o.labels || []).map((l, i) => '<text class="axis" x="' + (padL + (innerW * i) / Math.max(1, vals.length - 1)).toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle">' + ui.esc(l) + '</text>').join('') +
        '</svg></div>';
    },

    donut(o) {
      const size = o.size || 168, r = size / 2 - 14, c = size / 2;
      const total = o.segments.reduce((s, x) => s + x.value, 0) || 1;
      let acc = 0;
      const arcs = o.segments.map(seg => {
        const frac = seg.value / total;
        const a0 = acc * Math.PI * 2 - Math.PI / 2;
        acc += frac;
        const a1 = acc * Math.PI * 2 - Math.PI / 2;
        const large = frac > .5 ? 1 : 0;
        const x0 = c + r * Math.cos(a0), y0 = c + r * Math.sin(a0);
        const x1 = c + r * Math.cos(a1), y1 = c + r * Math.sin(a1);
        const color = seg.color || '#FE353D';
        return '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="20" stroke-linecap="butt"><title>' + ui.esc(seg.label + ': ' + seg.value) + '</title></path>';
      }).join('');
      return '<div class="chart" style="max-width:' + size + 'px"><svg viewBox="0 0 ' + size + ' ' + size + '" role="img">' + arcs +
        '<text x="' + c + '" y="' + (c - 2) + '" text-anchor="middle" font-size="22" font-weight="700" fill="#1C1C21">' + (o.centerValue || '') + '</text>' +
        '<text x="' + c + '" y="' + (c + 16) + '" text-anchor="middle" font-size="10.5" fill="#7C7C87">' + (o.centerLabel || '') + '</text>' +
        '</svg></div>';
    },

    spark(values, color) {
      const w = 96, h = 30;
      const max = Math.max(1, ...values), min = Math.min(...values);
      const pts = values.map((v, i) => [2 + (w - 4) * i / Math.max(1, values.length - 1), h - 3 - ((v - min) / Math.max(1, max - min)) * (h - 8)]);
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      return '<div class="chart" style="width:96px;flex-shrink:0"><svg viewBox="0 0 ' + w + ' ' + h + '"><path d="' + d + '" fill="none" stroke="' + (color || '#FE353D') + '" stroke-width="2" stroke-linecap="round"/></svg></div>';
    },

    funnel(steps) {
      return '<div class="stack" style="gap:10px">' + steps.map(s => (
        '<div><div class="row" style="margin-bottom:5px"><b style="font-size:12.5px">' + ui.esc(s.label) + '</b><span class="spacer muted small">' + fmt.num(s.value) + ' · ' + s.pct + '%</span></div>' +
        '<div class="prog"><i style="width:' + s.pct + '%"></i></div></div>'
      )).join('') + '</div>';
    },

    legend(segments) {
      return '<div class="legend">' + segments.map(s => '<span><i style="background:' + s.color + '"></i>' + ui.esc(s.label) + '</span>').join('') + '</div>';
    },

    tabs(items, active, key) {
      return '<div class="tabs">' + items.map(it => '<button type="button" class="' + (it.key === active ? 'on' : '') + '" data-tab="' + it.key + '" data-tabkey="' + (key || '') + '">' + it.label + (it.count !== undefined ? ' <span class="muted small">' + it.count + '</span>' : '') + '</button>').join('') + '</div>';
    },

    seg(items, active, key) {
      return '<div class="seg">' + items.map(it => '<button type="button" class="' + (it.key === active ? 'on' : '') + '" data-seg="' + it.key + '" data-segkey="' + (key || '') + '">' + it.label + '</button>').join('') + '</div>';
    },

    filters(o) {
      return '<div class="filters">' +
        (o.search ? '<span class="search-inline">' + icon('search') + '<input type="search" data-filter="' + o.key + ':q" value="' + ui.esc(o.search.value || '') + '" placeholder="' + ui.esc(o.search.placeholder || 'Search…') + '"></span>' : '') +
        (o.selects || []).map(s => '<select data-filter="' + o.key + ':' + s.key + '">' + s.options.map(opt => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const label = typeof opt === 'string' ? opt : opt.label;
          return '<option value="' + ui.esc(val) + '"' + (String(s.value) === String(val) ? ' selected' : '') + '>' + ui.esc(label) + '</option>';
        }).join('') + '</select>').join('') +
        (o.right || '') + '</div>';
    },

    pager(o) {
      const pages = Math.max(1, Math.ceil(o.total / o.per));
      if (pages <= 1) return '<div class="row small muted" style="padding:10px 4px">' + o.total + ' record' + (o.total === 1 ? '' : 's') + '</div>';
      const cur = o.page;
      const nums = [];
      for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - cur) <= 1) nums.push(i);
      let prev = 0, out = '';
      nums.forEach(n => {
        if (prev && n - prev > 1) out += '<span class="muted" style="padding:0 4px">…</span>';
        out += '<button type="button" class="btn ghost sm" style="' + (n === cur ? 'border-color:var(--Primary);color:var(--Primary-Dark)' : '') + '" data-page="' + o.key + ':' + n + '">' + n + '</button>';
        prev = n;
      });
      return '<div class="row" style="padding:10px 4px"><span class="small muted">' + o.total + ' records · page ' + cur + ' of ' + pages + '</span><span class="spacer"></span>' + out + '</div>';
    }
  };

  /* ---------- Filters & paging ------------------------------------------ */
  function filters(view, defaults) {
    const existing = state.filters[view];
    if (!existing) state.filters[view] = Object.assign({}, defaults || {}, { page: 1 });
    else Object.assign(state.filters[view], defaults || {});
    return state.filters[view];
  }
  function setFilter(view, patch) {
    state.filters[view] = Object.assign({}, state.filters[view], patch);
    if (patch.page === undefined && Object.keys(patch).some(k => k !== 'page')) state.filters[view].page = 1;
    render();
  }

  /* ---------- Toast / modal / drawer ------------------------------------ */
  let toastHost;
  function toast(msg, tone) {
    if (!toastHost) {
      toastHost = document.createElement('div');
      toastHost.className = 'toasts';
      document.body.appendChild(toastHost);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (tone || '');
    el.innerHTML = icon(tone === 'err' ? 'alert' : 'checkCircle') + '<span>' + ui.esc(msg) + '</span>';
    toastHost.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(6px)'; el.style.transition = 'all .2s'; }, 2600);
    setTimeout(() => el.remove(), 2900);
  }

  const overlays = { scrim: null, drawer: null, modal: null };

  function scrim(show) {
    if (!overlays.scrim) {
      overlays.scrim = document.createElement('div');
      overlays.scrim.className = 'scrim';
      document.body.appendChild(overlays.scrim);
      overlays.scrim.addEventListener('click', () => { closeDrawer(); closeModal(); });
    }
    overlays.scrim.classList.toggle('show', !!show);
  }

  function drawer(o) {
    closeDrawer();
    const el = document.createElement('div');
    el.className = 'drawer ' + (o.wide ? 'wide' : '');
    el.innerHTML = '<div class="drawer-head"><div style="min-width:0"><h2>' + (o.title || '') + '</h2>' + (o.sub ? '<p>' + o.sub + '</p>' : '') + '</div>' +
      '<button type="button" class="icon-btn" data-close="1" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="drawer-body">' + (o.body || '') + '</div>' +
      (o.footer ? '<div class="drawer-foot">' + o.footer + '</div>' : '');
    document.body.appendChild(el);
    overlays.drawer = el;
    requestAnimationFrame(() => el.classList.add('show'));
    el.querySelector('[data-close]').addEventListener('click', closeDrawer);
    if (o.onMount) o.onMount(el);
    return el;
  }
  function closeDrawer() {
    if (overlays.drawer) {
      const el = overlays.drawer;
      el.classList.remove('show');
      setTimeout(() => el.remove(), 240);
      overlays.drawer = null;
    }
    if (!overlays.modal) scrim(false);
  }

  function modal(o) {
    closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = '<div class="modal ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h2>' + (o.title || '') + '</h2>' + (o.sub ? '<p>' + o.sub + '</p>' : '') + '</div>' +
      '<div class="modal-body">' + (o.body || '') + '</div>' +
      (o.footer ? '<div class="modal-foot">' + o.footer + '</div>' : '') + '</div>';
    document.body.appendChild(wrap);
    overlays.modal = wrap;
    scrim(true);
    requestAnimationFrame(() => {
      wrap.querySelector('.modal').classList.add('show');
      const first = wrap.querySelector('input, select, textarea');
      if (first) first.focus();
    });
    wrap.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModal));
    if (o.onMount) o.onMount(wrap);
    return wrap;
  }
  function closeModal() {
    if (overlays.modal) {
      const el = overlays.modal;
      el.querySelector('.modal').classList.remove('show');
      setTimeout(() => el.remove(), 190);
      overlays.modal = null;
    }
    if (!overlays.drawer) scrim(false);
  }

  /* ---------- Store ------------------------------------------------------ */
  const ENTITY = {
    partners: 'partners', members: 'members', enrollments: 'enrollments', policies: 'policies',
    payments: 'payments', claims: 'claims', rewards: 'rewards', rewardRules: 'rewardRules',
    cases: 'cases', packages: 'packages', groups: 'groups', notifications: 'notifications'
  };

  function auditRow(action, entity, entityId, before, after) {
    DB.audit.unshift({
      id: 'AU-' + (9100 + DB.audit.length),
      at: '2026-12-04 ' + new Date().toTimeString().slice(0, 5),
      actor: state.user.name, role: state.user.role, action, entity, entityId: entityId || '',
      before: before === undefined ? '—' : String(before), after: after === undefined ? '—' : String(after)
    });
  }

  const store = {
    db() { return DB; },
    find(entity, id) { return (DB[ENTITY[entity] || entity] || []).find(x => x.id === id); },
    /** patch(entity, id, changes, {action, note, silent}) */
    patch(entity, id, changes, opts) {
      opts = opts || {};
      const list = DB[ENTITY[entity] || entity];
      const item = list && list.find(x => x.id === id);
      if (!item) { toast('Record not found', 'err'); return null; }
      const before = opts.beforeKey ? item[opts.beforeKey] : undefined;
      Object.assign(item, changes);
      if (opts.after !== undefined) item[opts.afterKey] = opts.after;
      auditRow(opts.action || 'Updated record', entity, id, before, opts.after);
      if (!opts.silent) toast(opts.note || 'Record updated');
      render();
      return item;
    },
    add(entity, item, opts) {
      opts = opts || {};
      const list = DB[ENTITY[entity] || entity];
      list.unshift(item);
      auditRow(opts.action || 'Created record', entity, item.id);
      if (!opts.silent) toast(opts.note || 'Created');
      render();
      return item;
    },
    /** push an audit-only entry (no data mutation) */
    log(action, entity, entityId, before, after) {
      auditRow(action, entity, entityId, before, after);
    },
    refresh() { render(); }
  };

  /* ---------- Router ----------------------------------------------------- */
  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const [name, id] = path.split('/');
    const query = {};
    (qs || '').split('&').filter(Boolean).forEach(p => { const [k, v] = p.split('='); query[k] = decodeURIComponent(v || ''); });
    return { name: name || 'dashboard', id: id || null, query };
  }

  function go(name, id) {
    const target = '#/' + name + (id ? '/' + id : '');
    if (location.hash === target) { render(); return; }
    location.hash = target;
  }

  function render() {
    if (window.PortalApp && window.PortalApp.render) window.PortalApp.render();
  }

  window.addEventListener('hashchange', () => {
    state.route = parseHash();
    render();
    const main = document.querySelector('.view');
    if (main) main.scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
  });

  state.route = parseHash();

  return {
    data: DB, raw: data, state, filters, setFilter,
    fmt, icon, ui, toast, drawer, closeDrawer, modal, closeModal,
    store, go, render, rerender: render, parseHash,
    views: {}
  };
})();
