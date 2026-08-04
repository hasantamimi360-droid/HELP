let SB_URL = '';
let SB_KEY = '';
let ACCESS_TOKEN = '';
let REFRESH_TOKEN = '';
let SESSION_EXPIRES_AT = 0;
let CURRENT_USER = null;
let refreshTimer = null;
let sessionRefreshTimer = null;
let activeTab = 'today';
let sidebarOpen = false;

const charts = {};
const tabLoaded = {};
const tabHistory = [];
const viewCache = {
  today: null,
  sales: null,
  inventory: null,
  debts: null,
  monthly: null,
  purchases: null,
  activity: null,
  movement: null,
};

const DEFAULT_CONFIG = window.ALBISA_CONFIG || {};
const DEFAULT_SB_URL = (DEFAULT_CONFIG.supabaseUrl || DEFAULT_CONFIG.SB_URL || '').trim().replace(/\/+$/, '');
const DEFAULT_SB_KEY = (DEFAULT_CONFIG.supabaseAnonKey || DEFAULT_CONFIG.SB_KEY || '').trim();
const LOCKED_CONNECTION = Boolean(DEFAULT_SB_URL && DEFAULT_SB_KEY);
const PAGE_SIZE = 1000;

const STORAGE = {
  url: 'albisa_url',
  key: 'albisa_key',
  session: 'albisa_session',
  lastEmail: 'albisa_last_email',
  theme: 'albisa_theme',
  font: 'albisa_font',
  activeTab: 'albisa_active_tab',
  salesFrom: 'albisa_sales_from',
  salesTo: 'albisa_sales_to',
  purFrom: 'albisa_pur_from',
  purTo: 'albisa_pur_to',
  actFrom: 'albisa_act_from',
  actTo: 'albisa_act_to',
};

const UI = {
  salesSearch: '',
  inventorySearch: '',
  debtsSearch: '',
  purchasesSearch: '',
  activitySearch: '',
  activityUser: '',
  activityEntity: '',
  activityAction: '',
  movementSearch: '',
  movementVariantId: null,
  movementStock: '',
  salesInvoiceExpanded: {},
  // Set by "اعرض الكل" when the row cap is lifted for a screen.
  salesShowAll: false,
  inventoryShowAll: false,
  debtsShowAll: false,
  purchasesShowAll: false,
  activityShowAll: false,
  movementShowAll: false,
};

const TAB_SCROLL_MEMORY = {};

const NUMBER_LOCALE = 'ar-IQ';
const INTEGER_FORMATTER = new Intl.NumberFormat(NUMBER_LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const UTC_DATE_FORMATTER = new Intl.DateTimeFormat(NUMBER_LOCALE, {
  timeZone: 'UTC',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const TAB_META = {
  today: ['لوحة اليوم', ''],
  sales: ['تحليل المبيعات', ''],
  inventory: ['وضع المخزون', ''],
  debts: ['تحليل الديون', ''],
  monthly: ['الأداء الشهري', ''],
  purchases: ['تحليل المشتريات', ''],
  movement: ['حركة مادة', ''],
  activity: ['سجل النشاط', ''],
  settings: ['الإعدادات', ''],
};

const TAB_HINTS = {
  today: '',
  sales: '',
  inventory: '',
  debts: '',
  monthly: '',
  purchases: '',
  movement: '',
  activity: '',
  settings: '',
};

const THEMES = [
  { id: 'sand', name: 'رملي دافئ', mode: 'light', bg: '#f6f1e8', surface: '#fffdf9', surface2: '#f2e7d9', accent: '#c96a2b', accent2: '#2e9f8f', green: '#1d9d68', red: '#d64e42', amber: '#c88a18', text: '#243142', text2: '#57677a', text3: '#8b9aa8', border: 'rgba(65,84,106,.12)', shadow: 'rgba(90,65,40,.10)', shadowDeep: 'rgba(90,65,40,.16)', overlay: 'rgba(36,49,66,.24)' },
  { id: 'lagoon', name: 'بحري ناعم', mode: 'light', bg: '#eef6fb', surface: '#fbfeff', surface2: '#deebf4', accent: '#1773b3', accent2: '#20a59b', green: '#1e9a71', red: '#d25b57', amber: '#d39a2b', text: '#203447', text2: '#587083', text3: '#88a1b3', border: 'rgba(57,89,118,.14)', shadow: 'rgba(35,71,97,.10)', shadowDeep: 'rgba(35,71,97,.16)', overlay: 'rgba(24,49,70,.24)' },
  { id: 'rose', name: 'وردي نحاسي', mode: 'light', bg: '#fbf0ef', surface: '#fffaf9', surface2: '#f4dfdc', accent: '#c85f55', accent2: '#8c6fd1', green: '#2b9a78', red: '#d9554c', amber: '#c98a2a', text: '#382c38', text2: '#6d6272', text3: '#9d93a3', border: 'rgba(98,82,103,.14)', shadow: 'rgba(91,62,67,.10)', shadowDeep: 'rgba(91,62,67,.16)', overlay: 'rgba(49,36,43,.24)' },
  { id: 'forest', name: 'غابة هادئة', mode: 'light', bg: '#edf5ef', surface: '#fbfffc', surface2: '#dde9df', accent: '#2f7d57', accent2: '#bb7a33', green: '#1f9661', red: '#d25b4d', amber: '#c28b24', text: '#23372d', text2: '#586f63', text3: '#8ca096', border: 'rgba(66,98,78,.14)', shadow: 'rgba(54,86,62,.10)', shadowDeep: 'rgba(54,86,62,.16)', overlay: 'rgba(31,46,37,.26)' },
  { id: 'midnight', name: 'ليلي أزرق', mode: 'dark', bg: '#0d1724', surface: '#132131', surface2: '#1b2b3d', accent: '#48a3ff', accent2: '#67e2c4', green: '#39d39c', red: '#ff7d72', amber: '#f5bf5b', text: '#ecf3fb', text2: '#b3c4d7', text3: '#7d93aa', border: 'rgba(148,174,206,.18)', shadow: 'rgba(1,8,18,.38)', shadowDeep: 'rgba(0,0,0,.52)', overlay: 'rgba(3,10,18,.62)' },
  { id: 'graphite', name: 'جرافيت داكن', mode: 'dark', bg: '#17181d', surface: '#20232b', surface2: '#2b2f39', accent: '#f0a54a', accent2: '#74c0fc', green: '#57d39b', red: '#ff7f7f', amber: '#f5c35d', text: '#f5f7fb', text2: '#c3cad7', text3: '#8c96aa', border: 'rgba(168,178,196,.18)', shadow: 'rgba(0,0,0,.34)', shadowDeep: 'rgba(0,0,0,.52)', overlay: 'rgba(7,8,12,.66)' },
];

let currentThemeId = localStorage.getItem(STORAGE.theme) || 'sand';
let currentFont = localStorage.getItem(STORAGE.font) || 'medium';

const FONT_SIZES = {
  xsmall: '12px',
  small: '13px',
  medium: '14px',
  large: '16px',
  xlarge: '18px',
};

const esc = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const safe = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => esc[c]);
const txt = (v, fallback = '-') => safe(v == null || v === '' ? fallback : v);
const fv = (v) => parseFloat(v || 0) || 0;
const iv = (v) => parseInt(v || 0, 10) || 0;
const roundNumber = (value, fractionDigits = 0) => {
  const factor = 10 ** fractionDigits;
  return Math.round((Number(value || 0) + Number.EPSILON) * factor) / factor;
};
const fmt = (v) => (v == null || Number.isNaN(Number(v)) ? '0' : INTEGER_FORMATTER.format(roundNumber(v)));
const iqd = (v) => `${fmt(v)} IQD`;

function hexToRgb(hex) {
  const value = String(hex || '').trim().replace('#', '');
  const full = value.length === 3 ? value.split('').map((ch) => ch + ch).join('') : value;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function alpha(hex, opacity, fallback = hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return fallback;
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${opacity})`;
}

function ymd(date = new Date()) {
  const current = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(current.getTime())) return '';
  return current.toISOString().slice(0, 10);
}

function parseYmdParts(value) {
  const match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function formatYmdParts(parts) {
  if (!parts) return '';
  return [
    parts.year,
    String(parts.month).padStart(2, '0'),
    String(parts.day).padStart(2, '0'),
  ].join('-');
}

function parseYmd(value) {
  const [y, m, d] = String(value || '').split('-').map(Number);
  return new Date(y || 2000, (m || 1) - 1, d || 1);
}

function formatYmdLocal(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function shiftYmd(days) {
  const date = parseYmd(ymd());
  date.setDate(date.getDate() + days);
  return formatYmdLocal(date);
}

function addDaysToYmd(value, days) {
  const parts = parseYmdParts(value);
  if (!parts) return '';
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  date.setUTCDate(date.getUTCDate() + days);
  return formatYmdParts({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

function extractDateText(value) {
  const raw = String(value || '').trim();
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

function fmtDate(value) {
  if (!value) return '-';
  const rawDate = extractDateText(value);
  try {
    const ymdParts = parseYmdParts(rawDate);
    if (ymdParts) {
      const stableUtcDate = new Date(Date.UTC(ymdParts.year, ymdParts.month - 1, ymdParts.day, 12, 0, 0));
      return UTC_DATE_FORMATTER.format(stableUtcDate);
    }
    return String(value).trim() || '-';
  } catch {
    return rawDate || String(value).trim() || '-';
  }
}

/// Date plus clock time. The activity log is about *when* something happened,
/// so the date alone is not enough there.
function fmtDateTime(value) {
  if (!value) return '-';
  const text = String(value).trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!match) return fmtDate(value);
  const [, year, month, day, hour, minute] = match;
  const stable = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12, 0, 0));
  return `${UTC_DATE_FORMATTER.format(stable)} ${hour}:${minute}`;
}

function fmtTime(value = new Date()) {
  try {
    return new Date(value).toLocaleTimeString('ar-IQ', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

function dateKey(value) {
  if (!value) return '';
  return extractDateText(value);
}

function scrollHost() {
  return document.scrollingElement || document.documentElement || document.body;
}

function captureTabScroll(tab = activeTab) {
  const host = scrollHost();
  const tabEl = document.getElementById(`tab-${tab}`);
  return {
    top: host?.scrollTop || 0,
    left: host?.scrollLeft || 0,
    tables: Array.from(tabEl?.querySelectorAll('.table-scroll') || []).map((node) => ({
      top: node.scrollTop,
      left: node.scrollLeft,
    })),
  };
}

function applyTabScroll(tab = activeTab, state = null) {
  if (!state) return;
  const restore = () => {
    const host = scrollHost();
    if (host) {
      host.scrollTop = state.top || 0;
      host.scrollLeft = state.left || 0;
    }
    const tabEl = document.getElementById(`tab-${tab}`);
    const tableNodes = Array.from(tabEl?.querySelectorAll('.table-scroll') || []);
    tableNodes.forEach((node, index) => {
      const tableState = state.tables?.[index];
      if (!tableState) return;
      node.scrollTop = tableState.top || 0;
      node.scrollLeft = tableState.left || 0;
    });
  };
  requestAnimationFrame(() => requestAnimationFrame(restore));
}

function rememberTabScroll(tab = activeTab) {
  if (!tab || tab === 'settings') return;
  TAB_SCROLL_MEMORY[tab] = captureTabScroll(tab);
}

function restoreTabScroll(tab = activeTab) {
  applyTabScroll(tab, TAB_SCROLL_MEMORY[tab]);
}

function renderWithScroll(tab, renderFn, options = {}) {
  if (typeof renderFn !== 'function') return;
  const { preserveScroll = false, restoreSavedScroll = false } = options;
  const currentScroll = preserveScroll ? captureTabScroll(tab) : null;
  renderFn();
  if (currentScroll) {
    TAB_SCROLL_MEMORY[tab] = currentScroll;
    applyTabScroll(tab, currentScroll);
    return;
  }
  if (restoreSavedScroll) restoreTabScroll(tab);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeText(value) {
  return String(value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function containsText(values, term) {
  const query = normalizeText(term);
  if (!query) return true;
  return values.some((value) => normalizeText(value).includes(query));
}

function showToast(text) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 2200);
}

function msg(id, type, text) {
  const el = document.getElementById(id);
  el.className = `msg ${type}`;
  el.textContent = text;
  el.style.display = 'block';
}

function hideMsg(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

function loader() {
  return '<div class="loading"><div class="spinner"></div><div>جاري التحميل...</div></div>';
}

function err(text) {
  return `<div class="alert-box err">خطأ في تحميل البيانات: <code>${txt(text)}</code></div>`;
}

function tone(code) {
  return code === 'g' ? 'tone-g' : code === 'r' ? 'tone-r' : code === 'm' ? 'tone-m' : code === 'b' ? 'tone-b' : code === 's' ? 'tone-s' : 'tone-a';
}

// `value` is escaped like every other parameter. It used to be interpolated
// raw, which was safe only for as long as every caller happened to pass a
// formatted number.
function kpi(label, value, sub, code = 'a') {
  return `<article class="kpi ${tone(code)}"><div class="label">${safe(label)}</div><div class="value">${safe(value)}</div>${sub ? `<div class="sub">${safe(sub)}</div>` : ''}</article>`;
}

function chip(label, value) {
  return `<div class="chip"><small>${safe(label)}</small><strong>${safe(value)}</strong></div>`;
}

function hero(tab, chipsHtml) {
  const meta = TAB_META[tab];
  return `<section class="hero"><div><h3>${safe(meta[0])}</h3>${meta[1] ? `<p>${safe(meta[1])}</p>` : ''}</div>${chipsHtml.length ? `<div class="chips">${chipsHtml.join('')}</div>` : ''}</section>`;
}

function metaStrip(items) {
  return `<section class="card meta-strip">${items.join('')}</section>`;
}

// Building thousands of <tr> into one innerHTML locks the browser, and a shop
// phone feels it long before a desktop does. Tables that can grow pass a `cap`
// key and get the first slice plus a button for the rest.
const MAX_RENDERED_ROWS = 300;

function showAllRows(kind) {
  UI[`${kind}ShowAll`] = true;
  renderActiveTab({ preserveScroll: true });
}

function table(headers, rows, empty = 'لا توجد بيانات', options = {}) {
  const cap = options.cap;
  const capped = Boolean(cap) && !UI[`${cap}ShowAll`] && rows.length > MAX_RENDERED_ROWS;
  const shown = capped ? rows.slice(0, MAX_RENDERED_ROWS) : rows;
  const notice = capped
    ? `<div class="row-cap-note">يُعرض ${fmt(MAX_RENDERED_ROWS)} صف من ${fmt(rows.length)} — استخدم البحث للتضييق، أو <button class="btn btn-soft" onclick="showAllRows('${safe(cap)}')">اعرض الكل</button></div>`
    : '';
  return `${notice}<div class="table-scroll"><table class="table"><thead><tr>${headers.map((header) => `<th>${safe(header)}</th>`).join('')}</tr></thead><tbody>${shown.length ? shown.join('') : `<tr><td colspan="${headers.length}" class="muted">${safe(empty)}</td></tr>`}</tbody></table></div>`;
}

function badgePay(mode) {
  return (mode || '').toLowerCase() === 'credit'
    ? '<span class="badge badge-amber">آجل</span>'
    : '<span class="badge badge-blue">نقدي</span>';
}

function badgeInv(status) {
  if ((status || '').includes('نافد')) return '<span class="badge badge-red">خطر</span>';
  if ((status || '').includes('منخفض')) return '<span class="badge badge-amber">يحتاج متابعة</span>';
  return '<span class="badge badge-green">جيد</span>';
}

function badgeAge(bucket) {
  if (!bucket) return '-';
  if (bucket.includes('60')) return '<span class="badge badge-red">خطر</span>';
  if (bucket.includes('31')) return '<span class="badge badge-amber">يحتاج متابعة</span>';
  return '<span class="badge badge-green">جيد</span>';
}

function inventoryRowClass(status) {
  if ((status || '').includes('نافد')) return 'row-danger';
  if ((status || '').includes('منخفض')) return 'row-warn';
  return 'row-good';
}

function debtRowClass(days) {
  const value = iv(days);
  if (value > 60) return 'row-danger';
  if (value > 30) return 'row-warn';
  return 'row-good';
}

function statusLegend() {
  return `<div class="status-legend"><span class="legend-pill legend-good">الأخضر = جيد</span><span class="legend-pill legend-warn">البرتقالي = يحتاج متابعة</span><span class="legend-pill legend-danger">الأحمر = خطر</span></div>`;
}

function helperCard(title, text) {
  return `<section class="card helper-card"><strong>${safe(title)}</strong><span>${safe(text)}</span></section>`;
}

function inlineActions() {
  return `<div class="inline-actions"><button class="btn btn-outline" onclick="exportActiveReport()">تصدير Excel</button><button class="btn btn-outline" onclick="printActiveReport()">طباعة PDF</button><button class="btn btn-outline" onclick="copyActiveReport()">نسخ التقرير</button></div>`;
}

function searchToolbar(config) {
  const copyBlock = (config.title || config.text) ? `<div class="context-copy">${config.title ? `<strong>${safe(config.title)}</strong>` : ''}${config.text ? `<span>${safe(config.text)}</span>` : ''}</div>` : '';
  return `<section class="card context-toolbar">${copyBlock}<div class="context-controls">${config.search ? `<div class="search-box"><input id="${safe(config.search.id)}" type="search" placeholder="${safe(config.search.placeholder)}" value="${safe(config.search.value || '')}" oninput="${safe(config.search.oninput)}"></div>` : ''}<div class="context-meta">${config.results ? `<span class="mini-chip">${safe(config.results)}</span>` : ''}${statusLegend()}${inlineActions()}</div></div></section>`;
}

function salesInvoiceStat(label, value, valueClass = '') {
  return `<div class="invoice-stat"><small>${safe(label)}</small><strong${valueClass ? ` class="${valueClass}"` : ''}>${value}</strong></div>`;
}

function isSalesInvoiceExpanded(invoiceId, index = 0) {
  const key = String(invoiceId ?? '');
  if (Object.prototype.hasOwnProperty.call(UI.salesInvoiceExpanded, key)) {
    return Boolean(UI.salesInvoiceExpanded[key]);
  }
  return index < 2;
}

function toggleSalesInvoice(encodedInvoiceId) {
  const invoiceId = decodeURIComponent(encodedInvoiceId || '');
  UI.salesInvoiceExpanded[invoiceId] = !isSalesInvoiceExpanded(invoiceId);
  renderWithScroll('sales', renderSales, { preserveScroll: true });
}

function setSalesInvoicesExpanded(expanded) {
  const cache = viewCache.sales;
  if (!cache) return;
  const filtered = salesFilters(cache, UI.salesSearch);
  filtered.invoices.forEach((row) => {
    UI.salesInvoiceExpanded[String(row.invoice_id ?? '')] = expanded;
  });
  renderWithScroll('sales', renderSales, { preserveScroll: true });
}

function salesInvoiceDetails(invoices, lines) {
  if (!invoices.length) {
    return '<div class="alert-box warn">لا توجد فواتير مطابقة لعرض التفاصيل.</div>';
  }

  const linesByInvoice = new Map();
  lines.forEach((row) => {
    const key = String(row.invoice_id ?? '');
    if (!linesByInvoice.has(key)) linesByInvoice.set(key, []);
    linesByInvoice.get(key).push(row);
  });

  // One card per invoice, each with its own nested table. A wide date range
  // means thousands of them, which is far heavier than a flat table.
  const capped = !UI.salesShowAll && invoices.length > MAX_RENDERED_ROWS;
  const shownInvoices = capped ? invoices.slice(0, MAX_RENDERED_ROWS) : invoices;
  const capNotice = capped
    ? `<div class="row-cap-note">يُعرض ${fmt(MAX_RENDERED_ROWS)} فاتورة من ${fmt(invoices.length)} — ضيّق الفترة أو البحث، أو <button class="btn btn-soft" onclick="showAllRows('sales')">اعرض الكل</button></div>`
    : '';

  return `${capNotice}<div class="invoice-detail-stack">${shownInvoices.map((invoice, index) => {
    const key = String(invoice.invoice_id ?? '');
    const encodedKey = encodeURIComponent(key);
    const invoiceLines = linesByInvoice.get(key) || [];
    const units = invoiceLines.reduce((sum, row) => sum + iv(row.qty), 0);
    const expanded = isSalesInvoiceExpanded(key, index);
    const cardTone = fv(invoice.outstanding_debt) > 0 ? ' danger' : fv(invoice.discount_applied) > 0 ? ' warn' : '';
    const badges = [
      badgePay(invoice.payment_mode),
      fv(invoice.discount_applied) > 0
        ? `<span class="badge badge-amber">خصم الفاتورة ${iqd(invoice.discount_applied)}</span>`
        : '<span class="badge badge-blue">بدون خصم</span>',
      fv(invoice.outstanding_debt) > 0
        ? `<span class="badge badge-red">دين ${iqd(invoice.outstanding_debt)}</span>`
        : '<span class="badge badge-green">مسددة</span>',
    ];
    if (fv(invoice.returns_amount) > 0) {
      badges.push(`<span class="badge badge-amber">مرتجع ${iqd(invoice.returns_amount)}</span>`);
    }

    const lineRows = invoiceLines.map((row) => `<tr class="${fv(row.line_profit) < 0 ? 'row-danger' : 'row-good'}"><td class="num-neutral">${txt(row.model_name)}</td><td>${txt(row.size_label)}</td><td>${txt(row.color_name)}</td><td class="num-pos">${fmt(row.qty)}</td><td>${iqd(row.sale_price)}</td><td>${iqd(row.line_total)}</td><td class="num-neg">${iqd(row.line_cost)}</td><td class="${fv(row.line_profit) >= 0 ? 'num-pos' : 'num-neg'}">${iqd(row.line_profit)}</td></tr>`);

    const bodyId = `sales-invoice-body-${encodedKey}`;

    return `<article class="invoice-detail-card${cardTone}${expanded ? ' is-open' : ''}">
      <button type="button" class="invoice-detail-head" onclick="toggleSalesInvoice('${encodedKey}')" aria-expanded="${expanded}" aria-controls="${bodyId}">
        <div class="invoice-detail-title">
          <strong>الفاتورة #${txt(invoice.invoice_id)}</strong>
          <span>${fmtDate(invoice.created_at_ts)} | ${txt(invoice.customer_name, 'نقدي')}</span>
          <div class="invoice-detail-preview">
            <span class="mini-chip">الصافي ${iqd(invoice.net_after_returns)}</span>
            <span class="mini-chip">الخصم ${iqd(invoice.discount_applied)}</span>
            <span class="mini-chip">الربح ${iqd(invoice.profit_after_returns)}</span>
          </div>
        </div>
        <div class="invoice-detail-tools">
          <div class="invoice-detail-badges">${badges.join('')}</div>
          <span class="btn btn-soft invoice-detail-toggle">${expanded ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}</span>
        </div>
      </button>
      ${expanded ? `<div class="invoice-detail-body" id="${bodyId}">
      <div class="invoice-detail-meta">
        ${salesInvoiceStat('العميل', txt(invoice.customer_name, 'نقدي'), 'num-neutral')}
        ${salesInvoiceStat('التاريخ', fmtDate(invoice.created_at_ts))}
        ${salesInvoiceStat('السطور / الوحدات', `${fmt(invoiceLines.length)} سطر | ${fmt(units)} وحدة`)}
        ${salesInvoiceStat('الإجمالي قبل الخصم', iqd(invoice.subtotal))}
        ${salesInvoiceStat('خصم الفاتورة', iqd(invoice.discount_applied), fv(invoice.discount_applied) > 0 ? 'num-neg' : '')}
        ${salesInvoiceStat('الصافي بعد المرتجع', iqd(invoice.net_after_returns))}
        ${salesInvoiceStat('الربح', iqd(invoice.profit_after_returns), fv(invoice.profit_after_returns) >= 0 ? 'num-pos' : 'num-neg')}
        ${salesInvoiceStat('الدين المتبقي', iqd(invoice.outstanding_debt), fv(invoice.outstanding_debt) > 0 ? 'num-neg' : 'num-pos')}
      </div>
      ${table(['المنتج', 'المقاس', 'اللون', 'الكمية', 'سعر البيع', 'إجمالي السطر', 'التكلفة', 'الربح'], lineRows, 'لا توجد سطور لهذه الفاتورة')}
      </div>` : ''}
    </article>`;
  }).join('')}</div>`;
}

function csvEscape(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(filename, headers, rows) {
  const csv = ['\uFEFF', headers.map(csvEscape).join(','), ...rows.map((row) => row.map(csvEscape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function copyPlain(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', 'readonly');
  area.style.position = 'fixed';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

function printHtml(title, bodyHtml) {
  const popup = window.open('', '_blank', 'width=1100,height=800');
  if (!popup) {
    showToast('اسمح للنوافذ المنبثقة للطباعة');
    return;
  }
  popup.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>${safe(title)}</title><style>
    body{font-family:'Readex Pro',sans-serif;padding:24px;color:#243142;background:#fff}
    h1{font-size:28px;margin:0 0 16px}
    .table{width:100%;border-collapse:collapse}
    .table th,.table td{border:1px solid #d7cbbc;padding:10px;text-align:right;font-size:12px}
    .table th{background:#f2e7d9}
    .card,.hero,.context-toolbar,.helper-card,.sticky-tools,.inline-actions,.chart-wrap,canvas,.search-box,.status-legend{box-shadow:none!important;border:none!important;background:#fff!important}
    .kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
    .kpi{border:1px solid #d7cbbc;border-radius:12px;padding:12px}
    .head,.context-controls,.chips,.top-actions,.sticky-tools-actions{display:block}
  </style></head><body><h1>${safe(title)}</h1>${bodyHtml}</body></html>`);
  popup.document.close();
  popup.focus();
  setTimeout(() => popup.print(), 300);
}

function currentExportModel() {
  return viewCache[activeTab]?.exportModel || null;
}

function exportActiveReport() {
  const model = currentExportModel();
  if (!model) {
    showToast('لا يوجد تقرير جاهز للتصدير في هذه الشاشة');
    return;
  }
  downloadCsv(model.filename, model.headers, model.rows);
  showToast('تم تجهيز ملف CSV لفتحه في Excel');
}

async function copyActiveReport() {
  const model = currentExportModel();
  if (!model) {
    showToast('لا يوجد تقرير جاهز للنسخ في هذه الشاشة');
    return;
  }
  await copyPlain(model.copyText || '');
  showToast('تم نسخ ملخص التقرير');
}

function printActiveReport() {
  if (activeTab === 'settings') {
    showToast('الطباعة غير مطلوبة في شاشة الإعدادات');
    return;
  }
  const model = currentExportModel();
  const target = document.getElementById(`tab-${activeTab}`);
  printHtml(model?.printTitle || TAB_META[activeTab][0], target?.innerHTML || '');
}

function normalizeParams(params = {}) {
  if (!params) return [];
  if (params instanceof URLSearchParams) return [...params.entries()];
  if (Array.isArray(params)) return params.filter(([key, value]) => key && value != null);
  return Object.entries(params).filter(([, value]) => value != null);
}

function rangeParams(field, from, to, extra = []) {
  const filters = [];
  if (from) filters.push([field, `gte.${from}T00:00:00Z`]);
  if (to) {
    const nextDay = addDaysToYmd(to, 1);
    if (nextDay) filters.push([field, `lt.${nextDay}T00:00:00Z`]);
  }
  return [...filters, ...extra];
}

function projectLabel(url) {
  if (!url) return 'غير محدد';
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function syncConnectionUi() {
  const project = projectLabel(SB_URL);
  const status = SB_URL && SB_KEY ? (LOCKED_CONNECTION ? 'مضمنة وجاهزة' : 'محفوظة وجاهزة') : 'غير محفوظة';
  const projectEl = document.getElementById('conn-project-label');
  if (projectEl) projectEl.textContent = project;
  const statusEl = document.getElementById('conn-status-label');
  if (statusEl) statusEl.textContent = status;
  document.getElementById('last-user-label').textContent = localStorage.getItem(STORAGE.lastEmail) || '-';
}

function syncConnectionModeUi() {
  document.getElementById('login-steps')?.classList.toggle('hidden', LOCKED_CONNECTION);
  document.getElementById('step-1')?.classList.toggle('hidden', LOCKED_CONNECTION);
  document.getElementById('login-edit-connection-btn')?.classList.toggle('hidden', LOCKED_CONNECTION);
  document.getElementById('sidebar-edit-connection-btn')?.classList.toggle('hidden', LOCKED_CONNECTION);
  document.getElementById('settings-edit-connection-btn')?.classList.toggle('hidden', LOCKED_CONNECTION);
  document.getElementById('settings-clear-connection-btn')?.classList.toggle('hidden', LOCKED_CONNECTION);
}

function fillConnection(url, key) {
  document.getElementById('sb-url').value = url || '';
  document.getElementById('sb-key').value = key || '';
}

function applyConnection(url, key, persist = true) {
  SB_URL = (url || '').trim().replace(/\/+$/, '');
  SB_KEY = (key || '').trim();
  fillConnection(SB_URL, SB_KEY);
  if (persist && SB_URL && SB_KEY) {
    localStorage.setItem(STORAGE.url, SB_URL);
    localStorage.setItem(STORAGE.key, SB_KEY);
  }
  syncConnectionUi();
}

function loadConnection() {
  applyConnection(
    LOCKED_CONNECTION ? DEFAULT_SB_URL : localStorage.getItem(STORAGE.url) || DEFAULT_SB_URL || '',
    LOCKED_CONNECTION ? DEFAULT_SB_KEY : localStorage.getItem(STORAGE.key) || DEFAULT_SB_KEY || '',
    false,
  );
  return Boolean(SB_URL && SB_KEY);
}

function rememberEmail(email) {
  localStorage.setItem(STORAGE.lastEmail, email || '');
  document.getElementById('last-user-label').textContent = email || '-';
  document.getElementById('email-input').value = email || '';
}

function userUi(email) {
  const name = (email || 'مستخدم').split('@')[0] || 'مستخدم';
  document.getElementById('user-handle').textContent = name;
  document.getElementById('user-email').textContent = email || '-';
  document.getElementById('user-avatar').textContent = (name[0] || 'A').toUpperCase();
}

function setStatus(state, label) {
  const dotEl = document.getElementById('sync-dot-main');
  if (dotEl) dotEl.className = `status-dot${state ? ` ${state}` : ''}`;
  const labelEl = document.getElementById('sync-label-main');
  if (labelEl) labelEl.textContent = label;
}

function initFilters() {
  const defaultFrom = shiftYmd(-30);
  const today = ymd();
  document.getElementById('sales-from').value = localStorage.getItem(STORAGE.salesFrom) || defaultFrom;
  document.getElementById('sales-to').value = localStorage.getItem(STORAGE.salesTo) || today;
  document.getElementById('pur-from').value = localStorage.getItem(STORAGE.purFrom) || defaultFrom;
  document.getElementById('pur-to').value = localStorage.getItem(STORAGE.purTo) || today;
  document.getElementById('act-from').value = localStorage.getItem(STORAGE.actFrom) || defaultFrom;
  document.getElementById('act-to').value = localStorage.getItem(STORAGE.actTo) || today;
}

function saveFilters() {
  localStorage.setItem(STORAGE.salesFrom, document.getElementById('sales-from').value || '');
  localStorage.setItem(STORAGE.salesTo, document.getElementById('sales-to').value || '');
  localStorage.setItem(STORAGE.purFrom, document.getElementById('pur-from').value || '');
  localStorage.setItem(STORAGE.purTo, document.getElementById('pur-to').value || '');
  localStorage.setItem(STORAGE.actFrom, document.getElementById('act-from').value || '');
  localStorage.setItem(STORAGE.actTo, document.getElementById('act-to').value || '');
}

function presetRange(preset) {
  const today = parseYmd(ymd());
  if (preset === 'today') return { from: formatYmdLocal(today), to: formatYmdLocal(today) };
  if (preset === 'yesterday') {
    const date = new Date(today);
    date.setDate(date.getDate() - 1);
    return { from: formatYmdLocal(date), to: formatYmdLocal(date) };
  }
  if (preset === 'this_week') {
    const start = new Date(today);
    start.setDate(start.getDate() - start.getDay());
    return { from: formatYmdLocal(start), to: formatYmdLocal(today) };
  }
  if (preset === 'this_month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: formatYmdLocal(start), to: formatYmdLocal(today) };
  }
  if (preset === 'last_month') {
    const end = new Date(today.getFullYear(), today.getMonth(), 0);
    const start = new Date(end.getFullYear(), end.getMonth(), 1);
    return { from: formatYmdLocal(start), to: formatYmdLocal(end) };
  }
  return { from: shiftYmd(-30), to: ymd() };
}

function applyDatePreset(scope, preset) {
  const { from, to } = presetRange(preset);
  if (scope === 'sales') {
    document.getElementById('sales-from').value = from;
    document.getElementById('sales-to').value = to;
    saveFilters();
    loadSales();
    return;
  }
  if (scope === 'activity') {
    document.getElementById('act-from').value = from;
    document.getElementById('act-to').value = to;
    saveFilters();
    loadActivity();
    return;
  }
  document.getElementById('pur-from').value = from;
  document.getElementById('pur-to').value = to;
  saveFilters();
  loadPurchases();
}

function setRange(days) {
  document.getElementById('sales-from').value = shiftYmd(-days);
  document.getElementById('sales-to').value = ymd();
  saveFilters();
  loadSales();
}

function setPurRange(days) {
  document.getElementById('pur-from').value = shiftYmd(-days);
  document.getElementById('pur-to').value = ymd();
  saveFilters();
  loadPurchases();
}

function goStep(stepNo) {
  if (LOCKED_CONNECTION && stepNo === 1) stepNo = 2;
  document.querySelectorAll('.step').forEach((step, index) => step.classList.toggle('active', index + 1 === stepNo));
  [1, 2].forEach((index) => {
    document.getElementById(`dot-${index}`).className = `dot${index === stepNo ? ' active' : index < stepNo ? ' done' : ''}`;
  });
}

async function saveConnection() {
  if (LOCKED_CONNECTION) {
    goStep(2);
    return;
  }
  const url = (document.getElementById('sb-url').value || '').trim().replace(/\/+$/, '');
  const key = (document.getElementById('sb-key').value || '').trim();
  const btn = document.getElementById('btn-connect');
  const label = document.getElementById('btn-connect-lbl');

  if (!url || !key) {
    msg('conn-msg', 'error', 'يرجى إدخال رابط Supabase والمفتاح العام.');
    return;
  }
  try {
    new URL(url);
  } catch {
    msg('conn-msg', 'error', 'رابط Supabase غير صالح.');
    return;
  }

  btn.disabled = true;
  label.innerHTML = '<span class="spinner-sm"></span> جاري الحفظ...';
  await sleep(150);
  applyConnection(url, key, true);
  msg('conn-msg', 'success', 'تم حفظ الإعدادات بنجاح. يمكنك الآن تسجيل الدخول.');
  btn.disabled = false;
  label.textContent = 'حفظ الإعدادات والمتابعة';
  goStep(2);
}

function clearCharts() {
  Object.values(charts).forEach((chart) => {
    try {
      chart.destroy();
    } catch {
      return null;
    }
    return null;
  });
  Object.keys(charts).forEach((key) => delete charts[key]);
}

function clearSession(clearSaved = false) {
  clearInterval(refreshTimer);
  clearTimeout(sessionRefreshTimer);
  clearCharts();
  Object.keys(tabLoaded).forEach((key) => delete tabLoaded[key]);
  Object.keys(viewCache).forEach((key) => { viewCache[key] = null; });
  tabHistory.length = 0;
  ACCESS_TOKEN = '';
  REFRESH_TOKEN = '';
  SESSION_EXPIRES_AT = 0;
  CURRENT_USER = null;
  userUi('');
  document.getElementById('pass-input').value = '';
  hideMsg('conn-msg');
  hideMsg('login-msg');
  if (clearSaved) localStorage.removeItem(STORAGE.session);
}

function saveSession(data, email) {
  localStorage.setItem(STORAGE.session, JSON.stringify({
    access_token: data.access_token,
    refresh_token: data.refresh_token || REFRESH_TOKEN,
    expires_at: Number(data.expires_at || Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600)),
    email,
    user_id: data.user?.id || CURRENT_USER?.id || '',
  }));
}

function applySession(data, email) {
  ACCESS_TOKEN = data.access_token || ACCESS_TOKEN;
  REFRESH_TOKEN = data.refresh_token || REFRESH_TOKEN;
  SESSION_EXPIRES_AT = Number(data.expires_at || Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600));
  CURRENT_USER = { email, id: data.user?.id || CURRENT_USER?.id || '' };
  rememberEmail(email);
  userUi(email);
  saveSession(data, email);
  scheduleSessionRefresh();
}

function storedSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE.session) || 'null');
  } catch {
    return null;
  }
}

async function auth(grantType, payload) {
  const response = await fetch(`${SB_URL}/auth/v1/token?grant_type=${grantType}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.error_description || data.error || `Auth ${response.status}`);
  return data;
}

async function refreshAccess(refreshToken, silent = false) {
  if (!SB_URL || !SB_KEY || !refreshToken) return false;
  try {
    const data = await auth('refresh_token', { refresh_token: refreshToken });
    applySession(data, data.user?.email || CURRENT_USER?.email || localStorage.getItem(STORAGE.lastEmail) || '');
    if (!silent) setStatus('live', `تم تجديد الجلسة ${fmtTime()}`);
    return true;
  } catch {
    if (!silent) setStatus('error', 'انتهت الجلسة');
    clearSession(true);
    return false;
  }
}

function scheduleSessionRefresh() {
  clearTimeout(sessionRefreshTimer);
  if (!REFRESH_TOKEN || !SESSION_EXPIRES_AT) return;
  const delay = Math.max(30000, SESSION_EXPIRES_AT * 1000 - Date.now() - 120000);
  sessionRefreshTimer = setTimeout(() => refreshAccess(REFRESH_TOKEN, true), delay);
}

async function restoreSession() {
  const session = storedSession();
  if (!session || !SB_URL || !SB_KEY) return false;
  const email = session.email || localStorage.getItem(STORAGE.lastEmail) || '';
  if (session.expires_at && session.expires_at * 1000 > Date.now() + 60000 && session.access_token) {
    ACCESS_TOKEN = session.access_token;
    REFRESH_TOKEN = session.refresh_token || '';
    SESSION_EXPIRES_AT = Number(session.expires_at || 0);
    CURRENT_USER = { email, id: session.user_id || '' };
    userUi(email);
    rememberEmail(email);
    scheduleSessionRefresh();
    openApp(email);
    return true;
  }
  const refreshed = await refreshAccess(session.refresh_token, true);
  if (refreshed) {
    openApp(CURRENT_USER?.email || email);
    return true;
  }
  localStorage.removeItem(STORAGE.session);
  return false;
}

async function doLogin() {
  const email = (document.getElementById('email-input').value || '').trim();
  const pass = document.getElementById('pass-input').value;
  const btn = document.getElementById('btn-login');
  const label = document.getElementById('btn-login-lbl');

  if (!SB_URL || !SB_KEY) {
    goStep(1);
    msg('conn-msg', 'error', 'يجب حفظ إعدادات الاتصال أولًا.');
    return;
  }
  if (!email || !pass) {
    msg('login-msg', 'error', 'يرجى إدخال البريد الإلكتروني وكلمة المرور.');
    return;
  }

  btn.disabled = true;
  label.innerHTML = '<span class="spinner-sm"></span> جاري التحقق...';
  hideMsg('login-msg');
  try {
    const data = await auth('password', { email, password: pass });
    applySession(data, email);
    openApp(email);
  } catch (error) {
    msg('login-msg', 'error', `تعذر تسجيل الدخول: ${error.message}`);
    btn.disabled = false;
    label.textContent = 'تسجيل الدخول';
  }
}

function editConnection() {
  if (LOCKED_CONNECTION) {
    showToast('إعدادات الاتصال مثبتة داخل الموقع');
    return;
  }
  closeSidebar();
  clearSession(true);
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
  goStep(1);
}

function clearConnection() {
  if (LOCKED_CONNECTION) {
    showToast('إعدادات الاتصال مثبتة داخل الموقع');
    return;
  }
  closeSidebar();
  localStorage.removeItem(STORAGE.url);
  localStorage.removeItem(STORAGE.key);
  clearSession(true);
  applyConnection('', '', false);
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
  msg('conn-msg', 'info', 'تم مسح إعدادات الاتصال والجلسة من هذا المتصفح.');
  goStep(1);
}

function doLogout() {
  closeSidebar();
  clearSession(true);
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
  goStep(SB_URL && SB_KEY ? 2 : 1);
  document.getElementById('email-input').value = localStorage.getItem(STORAGE.lastEmail) || '';
}

async function query(view, params = {}, retryAuth = true) {
  if (!SB_URL || !SB_KEY) throw new Error('إعدادات الاتصال غير مكتملة.');
  const url = new URL(`${SB_URL}/rest/v1/${view}`);
  normalizeParams(params).forEach(([key, value]) => url.searchParams.append(key, value));
  let response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${ACCESS_TOKEN || SB_KEY}`,
        Accept: 'application/json',
        // No `Prefer: count=exact`. It made PostgreSQL count the whole matching
        // set on every single request, and the resulting Content-Range header
        // was never read anywhere. Row counts come from the returned array.
      },
    });
  } catch (error) {
    setStatus('error', 'تعذر الوصول إلى Supabase');
    throw error;
  }
  if (response.status === 401 && retryAuth && REFRESH_TOKEN) {
    const refreshed = await refreshAccess(REFRESH_TOKEN, true);
    if (refreshed) return query(view, params, false);
  }
  if (!response.ok) {
    setStatus('error', 'فشل تحميل البيانات');
    const text = await response.text();
    throw new Error(`${response.status}: ${text.slice(0, 400)}`);
  }
  return response.json();
}

async function queryAll(view, params = {}, pageSize = PAGE_SIZE) {
  const base = normalizeParams(params).filter(([key]) => key !== 'limit' && key !== 'offset');
  const rows = [];
  let offset = 0;
  while (true) {
    const batch = await query(view, [...base, ['limit', String(pageSize)], ['offset', String(offset)]]);
    rows.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }
  return rows;
}

function updateActionBar() {
  const backBtn = document.getElementById('back-btn');
  const periodBtn = document.getElementById('period-btn');
  const exportBtn = document.getElementById('export-btn');
  const printBtn = document.getElementById('print-btn');
  const copyBtn = document.getElementById('copy-btn');
  const hintEl = document.getElementById('screen-hint');

  backBtn.disabled = tabHistory.length === 0 && activeTab === 'today';
  periodBtn.disabled = !['sales', 'purchases', 'activity'].includes(activeTab);
  periodBtn.classList.toggle('is-muted', periodBtn.disabled);

  const exportEnabled = activeTab !== 'settings';
  exportBtn.disabled = !exportEnabled;
  printBtn.disabled = !exportEnabled;
  copyBtn.disabled = !exportEnabled;

  const hint = TAB_HINTS[activeTab] || '';
  hintEl.textContent = hint;
  hintEl.classList.toggle('hidden', !hint);
}

function isSidebarOpen() {
  return sidebarOpen;
}

function canUseSidebar() {
  return document.getElementById('app').style.display === 'block';
}

function setSidebarState(open) {
  if (open && !canUseSidebar()) return;
  sidebarOpen = Boolean(open);
  document.body.classList.toggle('sidebar-open', sidebarOpen);
  const drawer = document.getElementById('side-drawer');
  if (drawer) drawer.setAttribute('aria-hidden', String(!sidebarOpen));
  const toggleBtn = document.getElementById('sidebar-toggle');
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(sidebarOpen));
}

function openSidebar() {
  setSidebarState(true);
}

function closeSidebar() {
  setSidebarState(false);
}

function toggleSidebar() {
  setSidebarState(!isSidebarOpen());
}

function setPage(tab) {
  activeTab = tab;
  const subtitle = TAB_META[tab][1];
  const subtitleEl = document.getElementById('page-sub');
  const eyebrowEl = document.getElementById('page-eyebrow');
  document.querySelectorAll('.nav-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
  document.querySelectorAll('.mobile-nav-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
  document.querySelectorAll('.tab').forEach((pane) => pane.classList.toggle('active', pane.id === `tab-${tab}`));
  document.getElementById('page-title').textContent = TAB_META[tab][0];
  subtitleEl.textContent = subtitle;
  subtitleEl.classList.toggle('hidden', !subtitle);
  eyebrowEl.textContent = '';
  eyebrowEl.classList.add('hidden');
  localStorage.setItem(STORAGE.activeTab, tab);
  updateActionBar();
}

function renderActiveTab(options = {}) {
  const renderFn = { today: renderToday, sales: renderSales, inventory: renderInventory, debts: renderDebts, monthly: renderMonthly, purchases: renderPurchases, activity: renderActivity, movement: renderMovement }[activeTab];
  renderWithScroll(activeTab, renderFn, options);
}

function openApp(email) {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  closeSidebar();
  document.getElementById('btn-login').disabled = false;
  document.getElementById('btn-login-lbl').textContent = 'تسجيل الدخول';
  userUi(email);
  rememberEmail(email);
  if (!document.getElementById('sales-from').value) initFilters();
  setPage(localStorage.getItem(STORAGE.activeTab) || 'today');
  setStatus('live', 'متصل وجاهز');
  if (activeTab === 'settings') {
    initThemes();
    tabLoaded.settings = true;
  } else if (!tabLoaded[activeTab]) {
    refreshTab(activeTab);
    tabLoaded[activeTab] = true;
  } else {
    renderActiveTab();
  }
  startAutoRefresh();
}

function switchTab(name, fromBack = false) {
  if (name === activeTab) {
    closeSidebar();
    return;
  }
  closeSidebar();
  if (activeTab) rememberTabScroll(activeTab);
  if (!fromBack && activeTab) {
    const last = tabHistory[tabHistory.length - 1];
    if (last !== activeTab) tabHistory.push(activeTab);
    if (tabHistory.length > 12) tabHistory.shift();
  }
  setPage(name);
  if (name === 'settings') {
    initThemes();
    tabLoaded.settings = true;
    return;
  }
  if (!tabLoaded[name]) {
    refreshTab(name);
    tabLoaded[name] = true;
    return;
  }
  renderActiveTab({ restoreSavedScroll: true });
}

function goBackTab() {
  if (!tabHistory.length) {
    if (activeTab !== 'today') {
      switchTab('today', true);
      return;
    }
    showToast('أنت بالفعل في الصفحة الرئيسية');
    return;
  }
  const prev = tabHistory.pop();
  switchTab(prev, true);
}

function focusPeriodTools() {
  const targetId = { sales: 'sales-filters', purchases: 'purchases-filters', activity: 'activity-filters' }[activeTab] || '';
  if (!targetId) {
    showToast('تغيير الفترة متاح في المبيعات والمشتريات وسجل النشاط');
    return;
  }
  const target = document.getElementById(targetId);
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  target?.querySelector('input')?.focus();
}

function initSidebarGestures() {
  let startX = 0;
  let startY = 0;
  let mode = '';

  document.addEventListener('touchstart', (event) => {
    if (!canUseSidebar()) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    startX = touch.clientX;
    startY = touch.clientY;
    mode = '';

    if (!isSidebarOpen()) {
      if (startX >= window.innerWidth - 28) mode = 'open';
      return;
    }

    const drawer = document.getElementById('side-drawer');
    const rect = drawer?.getBoundingClientRect();
    if (rect && startX >= rect.left && startX <= rect.right && touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
      mode = 'close';
    }
  }, { passive: true });

  document.addEventListener('touchmove', (event) => {
    if (!mode) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) < 18 || Math.abs(dx) < Math.abs(dy)) return;
    if (mode === 'open' && dx < -55) {
      openSidebar();
      mode = '';
    }
    if (mode === 'close' && dx > 55) {
      closeSidebar();
      mode = '';
    }
  }, { passive: true });

  document.addEventListener('touchend', () => {
    mode = '';
  }, { passive: true });
}

function startAutoRefresh() {
  clearInterval(refreshTimer);
  refreshTimer = setInterval(async () => {
    try {
      if (activeTab !== 'settings') await refreshTab(activeTab, { silent: true, preserveScroll: true });
      setStatus('live', `آخر تحديث ${fmtTime()}`);
    } catch {
      return null;
    }
    return null;
  }, 90000);
}

function refreshTab(name, options = {}) {
  return ({ today: loadToday, sales: loadSales, inventory: loadInventory, debts: loadDebts, monthly: loadMonthly, purchases: loadPurchases, activity: loadActivity, movement: loadMovement }[name] || (() => null))(options);
}

async function manualRefresh() {
  if (activeTab === 'settings') {
    initThemes();
    syncConnectionUi();
    showToast('تم تحديث واجهة الإعدادات');
    return;
  }
  saveFilters();
  setStatus('warn', 'جاري التحديث اليدوي...');
  await refreshTab(activeTab, { silent: true, preserveScroll: true });
  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

function setSearch(kind, value) {
  UI[`${kind}Search`] = value;
  renderWithScroll(kind, { sales: renderSales, inventory: renderInventory, debts: renderDebts, purchases: renderPurchases, activity: renderActivity, movement: renderMovement }[kind], { preserveScroll: true });
}

function getCss(name, fallback = '#94a3b8') {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function chartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: getCss('--text2'),
          font: { family: 'Readex Pro', size: 11 },
          usePointStyle: true,
          boxWidth: 10,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: getCss('--text3'), font: { family: 'Readex Pro', size: 10 } },
        grid: { color: 'rgba(140,156,172,.12)' },
      },
      y: {
        ticks: {
          color: getCss('--text3'),
          font: { family: 'JetBrains Mono', size: 10 },
          callback: (value) => (value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `${(value / 1000).toFixed(0)}K` : value),
        },
        grid: { color: 'rgba(140,156,172,.16)' },
      },
    },
  };
}

function mountChart(id, chart) {
  if (charts[id]) {
    try {
      charts[id].destroy();
    } catch {
      return null;
    }
  }
  charts[id] = chart;
  return null;
}

function line(id, data, sets, key = 'day_date') {
  const ctx = document.getElementById(id);
  if (!ctx || typeof Chart === 'undefined') return;
  mountChart(id, new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map((row) => row[key] || ''),
      datasets: sets.map((set) => ({
        label: set.label,
        data: data.map((row) => fv(row[set.key])),
        borderColor: set.color,
        backgroundColor: set.fill ? `${set.color}22` : set.color,
        fill: Boolean(set.fill),
        tension: 0.38,
        pointRadius: 3,
        borderWidth: 2.2,
      })),
    },
    options: chartOptions(),
  }));
}

function bar(id, data, sets, key = 'day_date') {
  const ctx = document.getElementById(id);
  if (!ctx || typeof Chart === 'undefined') return;
  mountChart(id, new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map((row) => row[key] || ''),
      datasets: sets.map((set) => ({
        label: set.label,
        data: data.map((row) => fv(row[set.key])),
        backgroundColor: set.color,
        borderRadius: 8,
        maxBarThickness: 28,
      })),
    },
    options: chartOptions(),
  }));
}

function doughnut(id, items) {
  const ctx = document.getElementById(id);
  if (!ctx || typeof Chart === 'undefined') return;
  mountChart(id, new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: items.map((item) => item.label),
      datasets: [{
        data: items.map((item) => fv(item.value)),
        backgroundColor: items.map((item) => item.color),
        borderWidth: 0,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: getCss('--text2'),
            font: { family: 'Readex Pro', size: 11 },
            usePointStyle: true,
            boxWidth: 10,
          },
        },
      },
    },
  }));
}

function initThemes() {
  const grid = document.getElementById('theme-grid');
  if (!grid) return;
  grid.innerHTML = THEMES.map((theme) => `
    <button type="button" class="theme${theme.id === currentThemeId ? ' active' : ''}" onclick="applyTheme('${theme.id}')">
      <div class="theme-preview" style="background:
        radial-gradient(circle at top left, ${alpha(theme.accent, theme.mode === 'dark' ? 0.26 : 0.18)}, transparent 38%),
        radial-gradient(circle at bottom right, ${alpha(theme.accent2, theme.mode === 'dark' ? 0.24 : 0.18)}, transparent 40%),
        linear-gradient(145deg, ${theme.bg}, ${theme.surface2});">
        <span class="theme-preview-top">
          <i style="background:${theme.surface}"></i>
          <i style="background:${theme.accent}"></i>
          <i style="background:${theme.accent2}"></i>
        </span>
        <span class="theme-preview-bottom">
          <b style="background:${theme.surface}"></b>
          <b style="background:${theme.surface2}"></b>
        </span>
      </div>
      <span class="theme-name">${safe(theme.name)}</span>
      <span class="theme-note">${theme.mode === 'dark' ? 'داكن' : 'فاتح'}</span>
    </button>
  `).join('');
}

function applyTheme(id, save = true) {
  const theme = THEMES.find((item) => item.id === id);
  if (!theme) return;
  currentThemeId = id;
  const style = document.documentElement.style;
  const dark = theme.mode === 'dark';
  style.setProperty('--bg', theme.bg);
  style.setProperty('--surface', theme.surface);
  style.setProperty('--surface2', theme.surface2);
  style.setProperty('--accent', theme.accent);
  style.setProperty('--accent2', theme.accent2);
  style.setProperty('--green', theme.green);
  style.setProperty('--red', theme.red);
  style.setProperty('--amber', theme.amber);
  style.setProperty('--text', theme.text);
  style.setProperty('--text2', theme.text2);
  style.setProperty('--text3', theme.text3);
  style.setProperty('--border', theme.border);
  style.setProperty('--border-soft', alpha(theme.text, dark ? 0.18 : 0.08));
  style.setProperty('--page-bg', `
    radial-gradient(circle at top left, ${alpha(theme.accent, dark ? 0.22 : 0.14)}, transparent 30%),
    radial-gradient(circle at bottom right, ${alpha(theme.accent2, dark ? 0.18 : 0.12)}, transparent 28%),
    linear-gradient(145deg, ${theme.bg}, ${theme.surface2})
  `);
  style.setProperty('--surface-strong', alpha(theme.surface, dark ? 0.94 : 0.96));
  style.setProperty('--surface-soft', alpha(theme.surface, dark ? 0.82 : 0.82));
  style.setProperty('--surface-soft-2', alpha(theme.surface, dark ? 0.74 : 0.72));
  style.setProperty('--surface-soft-3', alpha(theme.surface, dark ? 0.66 : 0.66));
  style.setProperty('--surface-subtle', alpha(theme.surface2, dark ? 0.78 : 0.60));
  style.setProperty('--surface-subtle-2', alpha(theme.surface2, dark ? 0.88 : 0.90));
  style.setProperty('--surface-input', alpha(theme.surface, dark ? 0.88 : 0.92));
  style.setProperty('--hero-bg', `
    linear-gradient(135deg, ${alpha(theme.accent, dark ? 0.18 : 0.12)}, transparent 35%),
    linear-gradient(160deg, ${alpha(theme.accent2, dark ? 0.16 : 0.10)}, transparent 45%),
    ${alpha(theme.surface, dark ? 0.92 : 0.96)}
  `);
  style.setProperty('--helper-bg', `linear-gradient(135deg, ${alpha(theme.surface, dark ? 0.90 : 0.92)}, ${alpha(theme.surface2, dark ? 0.72 : 0.58)})`);
  style.setProperty('--banner-bg', `linear-gradient(135deg, ${alpha(theme.surface, dark ? 0.92 : 0.94)}, ${alpha(theme.surface2, dark ? 0.78 : 0.72)})`);
  style.setProperty('--kpi-bg', `linear-gradient(180deg, ${alpha(theme.surface, dark ? 0.90 : 0.88)}, ${alpha(theme.surface2, dark ? 0.82 : 0.92)})`);
  style.setProperty('--primary-gradient', `linear-gradient(135deg, ${theme.accent}, ${alpha(theme.accent, dark ? 0.9 : 0.82)}, ${theme.accent2})`);
  style.setProperty('--active-gradient', `linear-gradient(135deg, ${alpha(theme.accent, dark ? 0.28 : 0.16)}, ${alpha(theme.accent2, dark ? 0.22 : 0.12)})`);
  style.setProperty('--active-border', alpha(theme.accent, dark ? 0.32 : 0.18));
  style.setProperty('--focus-ring', alpha(theme.accent, dark ? 0.18 : 0.08));
  style.setProperty('--overlay-bg', theme.overlay || alpha(theme.text, dark ? 0.62 : 0.24));
  style.setProperty('--panel-shadow', `0 18px 40px ${theme.shadow || alpha(theme.text, dark ? 0.24 : 0.08)}`);
  style.setProperty('--panel-shadow-strong', `0 28px 70px ${theme.shadowDeep || alpha(theme.text, dark ? 0.34 : 0.16)}`);
  style.setProperty('--table-alt-bg', alpha(theme.surface2, dark ? 0.22 : 0.28));
  style.setProperty('--table-hover-bg', alpha(theme.accent, dark ? 0.12 : 0.06));
  style.setProperty('--good-soft', alpha(theme.green, dark ? 0.24 : 0.14));
  style.setProperty('--good-line', alpha(theme.green, dark ? 0.58 : 0.42));
  style.setProperty('--good-text', dark ? '#b7f2da' : '#136946');
  style.setProperty('--warn-soft', alpha(theme.amber, dark ? 0.24 : 0.16));
  style.setProperty('--warn-line', alpha(theme.amber, dark ? 0.60 : 0.50));
  style.setProperty('--warn-text', dark ? '#ffe2a4' : '#8b6212');
  style.setProperty('--danger-soft', alpha(theme.red, dark ? 0.24 : 0.14));
  style.setProperty('--danger-line', alpha(theme.red, dark ? 0.62 : 0.48));
  style.setProperty('--danger-text', dark ? '#ffc3bd' : '#9d3028');
  style.setProperty('--info-soft', alpha(theme.accent2, dark ? 0.24 : 0.14));
  style.setProperty('--info-text', dark ? '#bdf7ea' : '#1f7166');
  style.setProperty('--neutral-soft', alpha(theme.text3, dark ? 0.24 : 0.34));
  style.setProperty('--toast-bg', theme.green);
  style.setProperty('--toast-text', dark ? '#04140e' : '#082115');
  document.documentElement.dataset.themeMode = theme.mode || 'light';
  initThemes();
  if (save) {
    localStorage.setItem(STORAGE.theme, id);
    showToast(`تم تطبيق النمط: ${theme.name}`);
  }
  if (document.getElementById('app').style.display === 'block' && activeTab !== 'settings' && tabLoaded[activeTab]) {
    renderActiveTab();
  }
}

function setFontSize(size, save = true) {
  currentFont = FONT_SIZES[size] ? size : 'medium';
  document.documentElement.style.setProperty('--font', FONT_SIZES[currentFont]);
  document.querySelectorAll('.font-btn').forEach((btn) => btn.classList.remove('active'));
  document.getElementById(`fs-${currentFont}`)?.classList.add('active');
  if (save) {
    localStorage.setItem(STORAGE.font, currentFont);
    showToast('تم تغيير حجم الخط');
  }
}

function loadTheme() {
  if (!THEMES.some((theme) => theme.id === currentThemeId)) currentThemeId = 'sand';
  if (!FONT_SIZES[currentFont]) currentFont = 'medium';
  applyTheme(currentThemeId, false);
  setFontSize(currentFont, false);
}

function salesFilters(cache, term) {
  if (!term) return { invoices: cache.invoices, lines: cache.lines };
  const lines = cache.lines.filter((row) => containsText([row.invoice_id, row.customer_name, row.model_name, row.size_label, row.color_name], term));
  const invoiceIds = new Set(lines.map((row) => row.invoice_id));
  const invoices = cache.invoices.filter((row) => invoiceIds.has(row.invoice_id) || containsText([row.invoice_id, row.customer_name, row.payment_mode], term));
  return { invoices, lines };
}

function purchasesFilterRows(rows, term) {
  if (!term) return rows;
  return rows.filter((row) => containsText([row.invoice_id, row.company_name, row.model_name, row.size_label, row.color_name], term));
}

function inventoryFilterRows(rows, term) {
  if (!term) return rows;
  return rows.filter((row) => containsText([row.model_name, row.category_name, row.size_label, row.color_name, row.stock_status], term));
}

function debtsFilters(cache, term) {
  if (!term) return { summary: cache.summary, aging: cache.aging };
  const summary = cache.summary.filter((row) => containsText([row.customer_name, row.customer_code, row.phone], term));
  const customerNames = new Set(summary.map((row) => row.customer_name));
  const aging = cache.aging.filter((row) => customerNames.has(row.customer_name) || containsText([row.customer_name, row.invoice_id, row.aging_bucket], term));
  return { summary, aging };
}

function loadExportModel(tab, model) {
  if (viewCache[tab]) viewCache[tab].exportModel = model;
}

async function loadToday(options = {}) {
  const el = document.getElementById('today-content');
  const hasCache = Boolean(viewCache.today);
  if (!hasCache) el.innerHTML = loader();
  try {
    const [daily, cashbox, debts, inventory] = await Promise.all([
      query('v_daily_summary', { order: 'day_date.desc', limit: '30' }),
      query('v_cashbox_balance'),
      queryAll('v_customer_debts', [['order', 'debt_amount.desc']], 500),
      queryAll('v_current_inventory', [['order', 'current_stock.asc']], 500),
    ]);
    viewCache.today = { daily, cashbox, debts, inventory, exportModel: null };
    renderWithScroll('today', renderToday, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.today = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث بيانات اليوم');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

function renderToday() {
  const cache = viewCache.today;
  const el = document.getElementById('today-content');
  if (!cache) return;
  clearCharts();

  const todayKey = ymd();
  const row = cache.daily.find((item) => item.day_date === todayKey) || cache.daily[0] || {};
  const cash = cache.cashbox[0] || {};
  const lowCount = cache.inventory.filter((item) => (item.stock_status || '').includes('منخفض') || (item.stock_status || '').includes('نافد')).length;
  const displayDay = row.day_date || todayKey;
  const displayDayLabel = fmtDate(displayDay);
  const debtRows = cache.debts.slice(0, 5).map((item) => `<tr class="${inventoryRowClass(fv(item.debt_amount) > 0 ? 'منخفض' : 'طبيعي')}"><td class="num-neutral">${txt(item.customer_name)}</td><td>${txt(item.customer_code)}</td><td class="ltr">${txt(item.phone)}</td><td class="num-neg">${iqd(item.debt_amount)}</td><td>${fmt(item.open_invoices_count)}</td><td>${fmtDate(item.last_credit_invoice_at)}</td></tr>`);
  const summaryRows = cache.daily.slice(0, 30).map((item) => `<tr class="${fv(item.net_profit) < 0 ? 'row-danger' : fv(item.net_profit) < fv(item.gross_profit) * 0.3 ? 'row-warn' : 'row-good'}"><td>${fmtDate(item.day_date)}</td><td>${fmt(item.invoices_count)}</td><td>${iqd(item.net_after_returns)}</td><td class="${fv(item.gross_profit) >= 0 ? 'num-pos' : 'num-neg'}">${iqd(item.gross_profit)}</td><td class="num-neg">${iqd(item.expenses_amount)}</td><td class="${fv(item.net_profit) >= 0 ? 'num-pos' : 'num-neg'}">${iqd(item.net_profit)}</td><td class="num-neg">${iqd(item.discounts)}</td><td class="num-neg">${iqd(item.returns_amount)}</td><td class="${fv(item.customers_debts) > 0 ? 'num-neg' : ''}">${iqd(item.customers_debts)}</td></tr>`);

  const detailedView = `<div class="screen-stack">
    ${metaStrip([chip('يوم العمل', displayDayLabel), chip('آخر تحديث', fmtTime()), chip('أيام متاحة', `${cache.daily.length} يوم`), chip('المخزون المنخفض', `${lowCount} صنف`)])}
    <section class="card"><div class="kpis">
      ${kpi('مبيعات اليوم (صافي)', iqd(row.net_after_returns), `${iv(row.invoices_count)} فاتورة`, 'a')}
      ${kpi('الربح الإجمالي', iqd(row.gross_profit), 'بعد المرتجعات', fv(row.gross_profit) >= 0 ? 'g' : 'r')}
      ${kpi('صافي الربح', iqd(row.net_profit), 'بعد المصروفات', fv(row.net_profit) >= 0 ? 'g' : 'r')}
      ${kpi('المصروفات', iqd(row.expenses_amount), 'اليوم الحالي', 'm')}
      ${kpi('صندوق النقد', iqd(cash.cashbox_balance), 'الحالي', 'g')}
      ${kpi('ديون العملاء', iqd(cash.customers_debts), 'قائمة الآن', 'r')}
      ${kpi('المرتجعات', iqd(row.returns_amount), 'اليوم', 'm')}
      ${kpi('المخزون المنخفض', `${fmt(lowCount)} صنف`, 'نافد أو منخفض', lowCount > 0 ? 'm' : 'g')}
    </div></section>
    <section class="card"><div class="head"><div><strong>أعلى العملاء مديونية</strong><span>هذه القائمة تعرض أعلى العملاء مديونية حاليًا.</span></div></div>${table(['العميل', 'رمزه', 'الهاتف', 'إجمالي الدين', 'فواتير مفتوحة', 'آخر فاتورة آجل'], debtRows, 'لا توجد ديون مستحقة الآن')}</section>
    <section class="card"><div class="head"><div><strong>ملخص آخر 30 يوم</strong><span>اضغط على تصدير Excel إذا كنت تريد حفظ التقرير كاملًا.</span></div></div>${table(['التاريخ', 'فواتير', 'صافي المبيعات', 'الربح الإجمالي', 'المصروفات', 'صافي الربح', 'الخصومات', 'المرتجعات', 'الديون'], summaryRows, 'لا توجد بيانات يومية')}</section>
  </div>`;

  el.innerHTML = detailedView;
  loadExportModel('today', {
    filename: `albisa-today-${displayDay}.csv`,
    headers: ['التاريخ', 'فواتير', 'صافي المبيعات', 'الربح الإجمالي', 'المصروفات', 'صافي الربح', 'الخصومات', 'المرتجعات', 'الديون'],
    rows: cache.daily.slice(0, 30).map((item) => [fmtDate(item.day_date), item.invoices_count, item.net_after_returns, item.gross_profit, item.expenses_amount, item.net_profit, item.discounts, item.returns_amount, item.customers_debts]),
    copyText: `تقرير اليوم ${displayDayLabel}\nمبيعات اليوم: ${iqd(row.net_after_returns)}\nصافي الربح: ${iqd(row.net_profit)}\nالديون الحالية: ${iqd(cash.customers_debts)}\nالمخزون المنخفض: ${fmt(lowCount)} صنف`,
    printTitle: 'تقرير اليوم',
  });

  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

async function loadSales(options = {}) {
  const el = document.getElementById('sales-content');
  const hasCache = Boolean(viewCache.sales);
  if (!hasCache) el.innerHTML = loader();
  saveFilters();
  const from = document.getElementById('sales-from').value;
  const to = document.getElementById('sales-to').value;
  try {
    const filters = rangeParams('created_at_ts', from, to, [['order', 'created_at_ts.desc']]);
    const [invoices, lines] = await Promise.all([
      queryAll('v_sales_activity_live', filters, 500),
      queryAll('v_sales_detailed', filters, 1000),
    ]);
    viewCache.sales = { from, to, invoices, lines, exportModel: null };
    renderWithScroll('sales', renderSales, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.sales = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث بيانات المبيعات');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

function renderSales() {
  const cache = viewCache.sales;
  const el = document.getElementById('sales-content');
  if (!cache) return;
  clearCharts();

  const filtered = salesFilters(cache, UI.salesSearch);
  const invoices = filtered.invoices;
  const lines = filtered.lines;
  const totals = invoices.reduce((acc, row) => ({
    net: acc.net + fv(row.net_after_returns),
    prof: acc.prof + fv(row.profit_after_returns),
    cost: acc.cost + fv(row.total_cost),
    ret: acc.ret + fv(row.returns_amount),
    disc: acc.disc + fv(row.discount_applied),
    debt: acc.debt + fv(row.outstanding_debt),
  }), { net: 0, prof: 0, cost: 0, ret: 0, disc: 0, debt: 0 });

  const itemMap = {};
  lines.forEach((row) => {
    const key = `${row.model_name || '-'}||${row.size_label || '-'}||${row.color_name || '-'}`;
    if (!itemMap[key]) itemMap[key] = { model: row.model_name || '-', size: row.size_label || '-', color: row.color_name || '-', qty: 0, total: 0, cost: 0, profit: 0 };
    itemMap[key].qty += iv(row.qty);
    itemMap[key].total += fv(row.line_total);
    itemMap[key].cost += fv(row.line_cost);
    itemMap[key].profit += fv(row.line_profit);
  });

  const items = Object.values(itemMap).sort((a, b) => b.qty - a.qty);
  const units = items.reduce((sum, row) => sum + row.qty, 0);
  const invoiceIds = new Set(invoices.map((row) => String(row.invoice_id ?? '')));
  const detailLines = cache.lines.filter((row) => invoiceIds.has(String(row.invoice_id ?? '')));
  const invoiceDetailsHtml = salesInvoiceDetails(invoices, detailLines);

  const itemRows = items.map((row) => {
    const margin = row.total > 0 ? ((row.profit / row.total) * 100).toFixed(1) : '0.0';
    const toneClass = Number(margin) < 10 ? 'row-danger' : Number(margin) < 20 ? 'row-warn' : 'row-good';
    return `<tr class="${toneClass}"><td class="num-neutral">${txt(row.model)}</td><td>${txt(row.size)}</td><td>${txt(row.color)}</td><td class="num-pos">${fmt(row.qty)}</td><td>${iqd(row.total)}</td><td class="num-neg">${iqd(row.cost)}</td><td class="${row.profit >= 0 ? 'num-pos' : 'num-neg'}">${iqd(row.profit)}</td><td class="${Number(margin) >= 20 ? 'num-pos' : Number(margin) >= 10 ? '' : 'num-neg'}">${margin}%</td></tr>`;
  });

  el.innerHTML = `<div class="screen-stack">
    ${metaStrip([chip('الفترة', `${cache.from} إلى ${cache.to}`), chip('الفواتير', `${invoices.length}`), chip('السطور المطابقة', `${lines.length}`), chip('سطور الفواتير المعروضة', `${detailLines.length}`), chip('الأصناف', `${items.length}`)])}
    ${searchToolbar({ title: '', text: '', search: { id: 'sales-search', placeholder: 'ابحث في الفواتير أو المنتجات أو العملاء...', value: UI.salesSearch, oninput: "setSearch('sales', this.value)" }, results: `${invoices.length} فاتورة بعد التصفية` })}
    <section class="card"><div class="kpis">
      ${kpi('صافي المبيعات', iqd(totals.net), `${invoices.length} فاتورة`, 'a')}
      ${kpi('الربح الإجمالي', iqd(totals.prof), 'بعد المرتجعات', 'g')}
      ${kpi('إجمالي التكلفة', iqd(totals.cost), 'تكلفة البضاعة', 's')}
      ${kpi('المرتجعات', iqd(totals.ret), 'إجمالي مرتجعات الفترة', 'm')}
      ${kpi('الخصومات', iqd(totals.disc), 'خصومات الفواتير', 'm')}
      ${kpi('الديون المستحقة', iqd(totals.debt), 'فواتير آجلة', 'r')}
      ${kpi('وحدات مباعة', `${fmt(units)} وحدة`, `${items.length} صنف`, 'b')}
    </div></section>
    <section class="card"><div class="head"><div><strong>ملخص الأصناف المباعة</strong><span>ابحث هنا حسب المنتج والمقاس واللون.</span></div><small>${items.length} صنف</small></div>${table(['المنتج', 'المقاس', 'اللون', 'الكمية المباعة', 'إجمالي المبيعات', 'إجمالي التكلفة', 'الربح', 'هامش الربح'], itemRows, 'لا توجد بيانات في هذه الفترة')}</section>
    <section class="card"><div class="head"><div><strong>تفاصيل الفواتير وسطورها</strong><span>كل فاتورة تظهر برأس مستقل، والخصم يعرض على مستوى الفاتورة وليس على مستوى كل سطر.</span></div><div class="invoice-detail-head-actions"><small>${invoices.length} فاتورة | ${detailLines.length} سطر</small><div class="inline-actions"><button type="button" class="btn btn-soft" onclick="setSalesInvoicesExpanded(true)">فتح الكل</button><button type="button" class="btn btn-soft" onclick="setSalesInvoicesExpanded(false)">طي الكل</button></div></div></div>${invoiceDetailsHtml}</section>
  </div>`;

  loadExportModel('sales', {
    filename: `albisa-sales-${cache.from}-to-${cache.to}.csv`,
    headers: ['رقم الفاتورة', 'التاريخ', 'العميل', 'الدفع', 'الإجمالي', 'خصم', 'الصافي', 'مرتجع', 'بعد المرتجع', 'الربح', 'الدين'],
    rows: invoices.map((row) => [row.invoice_id, fmtDate(row.created_at_ts), row.customer_name || 'نقدي', row.payment_mode, row.subtotal, row.discount_applied, row.net_total, row.returns_amount, row.net_after_returns, row.profit_after_returns, row.outstanding_debt]),
    copyText: `تقرير المبيعات من ${cache.from} إلى ${cache.to}\nعدد الفواتير: ${invoices.length}\nصافي المبيعات: ${iqd(totals.net)}\nالربح الإجمالي: ${iqd(totals.prof)}\nالديون المستحقة: ${iqd(totals.debt)}`,
    printTitle: 'تقرير المبيعات',
  });

  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

async function loadInventory(options = {}) {
  const el = document.getElementById('inventory-content');
  const hasCache = Boolean(viewCache.inventory);
  if (!hasCache) el.innerHTML = loader();
  try {
    const data = await queryAll('v_current_inventory', [['order', 'current_stock.asc']], 500);
    viewCache.inventory = { data, exportModel: null };
    renderWithScroll('inventory', renderInventory, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.inventory = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث بيانات المخزون');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

function renderInventory() {
  const cache = viewCache.inventory;
  const el = document.getElementById('inventory-content');
  if (!cache) return;
  clearCharts();

  const data = inventoryFilterRows(cache.data, UI.inventorySearch);
  const low = data.filter((row) => (row.stock_status || '').includes('منخفض') || (row.stock_status || '').includes('نافد'));
  const value = data.reduce((sum, row) => sum + fv(row.stock_value_iqd), 0);
  const qty = data.reduce((sum, row) => sum + iv(row.current_stock), 0);
  const split = {
    good: data.filter((row) => (row.stock_status || '') === 'طبيعي').length,
    warn: data.filter((row) => (row.stock_status || '').includes('منخفض')).length,
    danger: data.filter((row) => (row.stock_status || '').includes('نافد')).length,
  };
  const chartRows = low.slice(0, 12).map((row) => ({ name: `${row.model_name || '-'} ${row.size_label || ''}`.trim(), stock: iv(row.current_stock) }));
  const rows = data.map((row) => `<tr class="${inventoryRowClass(row.stock_status)}"><td class="num-neutral">${txt(row.model_name)}</td><td>${txt(row.category_name)}</td><td>${txt(row.size_label)}</td><td>${txt(row.color_name)}</td><td class="${iv(row.current_stock) <= iv(row.threshold_qty || 5) ? 'num-neg' : 'num-pos'}">${fmt(row.current_stock)}</td><td>${iqd(row.avg_cost)}</td><td>${iqd(row.stock_value_iqd)}</td><td>${fmt(row.threshold_qty || 5)}</td><td>${badgeInv(row.stock_status)}</td></tr>`);

  el.innerHTML = `<div class="screen-stack">
    ${metaStrip([chip('الأصناف', `${data.length}`), chip('منخفض/نافد', `${low.length}`), chip('قيمة المخزون', iqd(value))])}
    ${searchToolbar({ title: '', text: '', search: { id: 'inventory-search', placeholder: 'ابحث في المنتجات أو المقاسات أو الألوان...', value: UI.inventorySearch, oninput: "setSearch('inventory', this.value)" }, results: `${data.length} سجل بعد التصفية` })}
    <section class="card"><div class="kpis">
      ${kpi('أصناف المخزون', `${data.length} صنف`, '', 'a')}
      ${kpi('إجمالي الكميات', `${fmt(qty)} وحدة`, 'كل الكميات الحالية', 'g')}
      ${kpi('قيمة المخزون', iqd(value), 'بالتكلفة', 'b')}
      ${kpi('تنبيه مخزون', `${low.length} صنف`, 'منخفض أو نافد', low.length ? 'r' : 'g')}
    </div></section>
    ${low.length ? '<div class="alert-box warn">يوجد أصناف منخفضة أو نافدة وتحتاج مراجعة سريعة.</div>' : helperCard('الحالة جيدة', 'لا يوجد حاليًا أصناف نافدة ضمن النتائج المعروضة.')}
    <section class="card"><div class="head"><div><strong>المخزون الكامل</strong><span>هذه القائمة تعرض جميع الأصناف بعد البحث الحالي.</span></div><small>${data.length} سجل</small></div>${table(['المنتج', 'الفئة', 'المقاس', 'اللون', 'الكمية', 'متوسط التكلفة', 'قيمة المخزون', 'الحد الأدنى', 'الحالة'], rows, 'لا توجد بيانات مخزون', { cap: 'inventory' })}</section>
  </div>`;

  loadExportModel('inventory', {
    filename: `albisa-inventory-${ymd()}.csv`,
    headers: ['المنتج', 'الفئة', 'المقاس', 'اللون', 'الكمية', 'متوسط التكلفة', 'قيمة المخزون', 'الحد الأدنى', 'الحالة'],
    rows: data.map((row) => [row.model_name, row.category_name, row.size_label, row.color_name, row.current_stock, row.avg_cost, row.stock_value_iqd, row.threshold_qty || 5, row.stock_status]),
    copyText: `تقرير المخزون\nعدد الأصناف: ${data.length}\nإجمالي الكميات: ${fmt(qty)} وحدة\nقيمة المخزون: ${iqd(value)}\nالأصناف المنخفضة/النافدة: ${low.length}`,
    printTitle: 'تقرير المخزون',
  });

  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

async function loadDebts(options = {}) {
  const el = document.getElementById('debts-content');
  const hasCache = Boolean(viewCache.debts);
  if (!hasCache) el.innerHTML = loader();
  try {
    const [summary, aging] = await Promise.all([
      queryAll('v_customer_debts', [['order', 'debt_amount.desc']], 500),
      queryAll('v_debt_aging', [['order', 'days_overdue.desc']], 500),
    ]);
    viewCache.debts = { summary, aging, exportModel: null };
    renderWithScroll('debts', renderDebts, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.debts = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث بيانات الديون');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

function renderDebts() {
  const cache = viewCache.debts;
  const el = document.getElementById('debts-content');
  if (!cache) return;
  clearCharts();

  const filtered = debtsFilters(cache, UI.debtsSearch);
  const summary = filtered.summary;
  const aging = filtered.aging;
  const total = summary.reduce((sum, row) => sum + fv(row.debt_amount), 0);
  const bucket = { good: 0, warn: 0, danger: 0 };
  aging.forEach((row) => {
    if ((row.aging_bucket || '').includes('0-30')) bucket.good += fv(row.outstanding_debt);
    else if ((row.aging_bucket || '').includes('31-60')) bucket.warn += fv(row.outstanding_debt);
    else bucket.danger += fv(row.outstanding_debt);
  });
  const top = summary.slice(0, 10).map((row) => ({ name: row.customer_name || '-', debt: fv(row.debt_amount) }));
  const rows1 = summary.map((row) => `<tr class="${fv(row.debt_amount) > 0 ? 'row-danger' : 'row-good'}"><td class="num-neutral">${txt(row.customer_name)}</td><td>${txt(row.customer_code)}</td><td class="ltr">${txt(row.phone)}</td><td class="num-neg">${iqd(row.debt_amount)}</td><td>${fmt(row.open_invoices_count)}</td><td>${fmtDate(row.last_credit_invoice_at)}</td></tr>`);
  const rows2 = aging.map((row) => `<tr class="${debtRowClass(row.days_overdue)}"><td class="num-neutral">${txt(row.customer_name)}</td><td class="ltr">${txt(row.invoice_id)}</td><td>${fmtDate(row.invoice_date)}</td><td class="num-neg">${iqd(row.outstanding_debt)}</td><td class="${iv(row.days_overdue) > 30 ? 'num-neg' : ''}">${fmt(row.days_overdue)}</td><td>${badgeAge(row.aging_bucket)}</td></tr>`);

  el.innerHTML = `<div class="screen-stack">
    ${metaStrip([chip('إجمالي الديون', iqd(total)), chip('العملاء', `${summary.length}`), chip('فواتير آجلة', `${aging.length}`)])}
    ${searchToolbar({ title: '', text: '', search: { id: 'debts-search', placeholder: 'ابحث في العملاء أو الفواتير...', value: UI.debtsSearch, oninput: "setSearch('debts', this.value)" }, results: `${summary.length} عميل بعد التصفية` })}
    <section class="card"><div class="kpis">
      ${kpi('إجمالي الديون', iqd(total), `${summary.length} عميل`, 'r')}
      ${kpi('0 - 30 يوم', iqd(bucket.good), 'جيد', 'g')}
      ${kpi('31 - 60 يوم', iqd(bucket.warn), 'يحتاج متابعة', 'm')}
      ${kpi('+60 يوم', iqd(bucket.danger), 'خطر', 'r')}
    </div></section>
    <section class="card"><div class="head"><div><strong>ملخص الديون لكل عميل</strong><span>هذه القائمة تعرض أعلى العملاء مديونية ضمن نتائج البحث الحالية.</span></div><small>${summary.length} عميل</small></div>${table(['العميل', 'رمزه', 'الهاتف', 'إجمالي الدين', 'فواتير مفتوحة', 'آخر فاتورة آجل'], rows1, 'لا توجد ديون مستحقة')}</section>
    <section class="card"><div class="head"><div><strong>أعمار الديون حسب الفاتورة</strong><span>الأحمر يعني أن الفاتورة تجاوزت 60 يومًا.</span></div><small>${aging.length} فاتورة</small></div>${table(['العميل', '#', 'تاريخ الفاتورة', 'المبلغ المستحق', 'أيام التأخر', 'التصنيف'], rows2, 'لا توجد بيانات أعمار ديون', { cap: 'debts' })}</section>
  </div>`;

  loadExportModel('debts', {
    filename: `albisa-debts-${ymd()}.csv`,
    headers: ['العميل', 'رمزه', 'الهاتف', 'إجمالي الدين', 'فواتير مفتوحة', 'آخر فاتورة آجل'],
    rows: summary.map((row) => [row.customer_name, row.customer_code, row.phone, row.debt_amount, row.open_invoices_count, fmtDate(row.last_credit_invoice_at)]),
    copyText: `تقرير الديون\nإجمالي الديون: ${iqd(total)}\nعدد العملاء: ${summary.length}\n0-30 يوم: ${iqd(bucket.good)}\n31-60 يوم: ${iqd(bucket.warn)}\n+60 يوم: ${iqd(bucket.danger)}`,
    printTitle: 'تقرير الديون',
  });

  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

async function loadMonthly(options = {}) {
  const el = document.getElementById('monthly-content');
  const hasCache = Boolean(viewCache.monthly);
  if (!hasCache) el.innerHTML = loader();
  try {
    const data = await query('v_monthly_performance', { order: 'month_date.desc', limit: '24' });
    viewCache.monthly = { data, exportModel: null };
    renderWithScroll('monthly', renderMonthly, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.monthly = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث الأداء الشهري');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

function renderMonthly() {
  const cache = viewCache.monthly;
  const el = document.getElementById('monthly-content');
  if (!cache) return;
  clearCharts();

  const data = cache.data;
  const last = data[0] || {};
  const rows = data.map((row) => `<tr class="${fv(row.total_net_profit) >= 0 ? 'row-good' : 'row-danger'}"><td>${txt(row.month_code)}</td><td>${fmt(row.days_with_sales)}</td><td>${fmt(row.total_invoices)}</td><td>${iqd(row.total_net_sales)}</td><td class="num-neg">${iqd(row.total_discounts)}</td><td class="num-neg">${iqd(row.total_returns)}</td><td class="num-pos">${iqd(row.total_gross_profit)}</td><td class="num-neg">${iqd(row.total_expenses)}</td><td class="${fv(row.total_net_profit) >= 0 ? 'num-pos' : 'num-neg'}">${iqd(row.total_net_profit)}</td></tr>`);

  el.innerHTML = `<div class="screen-stack">
    ${metaStrip([chip('الأشهر المعروضة', `${data.length}`), chip('آخر شهر', txt(last.month_code, '-')), chip('آخر صافي مبيعات', iqd(last.total_net_sales || 0))])}
    <section class="card"><div class="kpis">
      ${kpi('صافي المبيعات', iqd(last.total_net_sales || 0), txt(last.month_code, 'آخر شهر'), 'a')}
      ${kpi('الربح الإجمالي', iqd(last.total_gross_profit || 0), 'آخر شهر', 'g')}
      ${kpi('المصروفات', iqd(last.total_expenses || 0), 'آخر شهر', 'm')}
      ${kpi('صافي الربح', iqd(last.total_net_profit || 0), 'آخر شهر', fv(last.total_net_profit) >= 0 ? 'g' : 'r')}
    </div></section>
    <section class="card"><div class="head"><div><strong>تفاصيل الأداء الشهري</strong><span>آخر 24 شهرًا حسب البيانات المتاحة.</span></div><small>${data.length} شهر</small></div>${table(['الشهر', 'أيام', 'فواتير', 'صافي المبيعات', 'الخصومات', 'المرتجعات', 'الربح الإجمالي', 'المصروفات', 'صافي الربح'], rows, 'لا توجد بيانات شهرية')}</section>
  </div>`;

  loadExportModel('monthly', {
    filename: `albisa-monthly-${ymd()}.csv`,
    headers: ['الشهر', 'أيام', 'فواتير', 'صافي المبيعات', 'الخصومات', 'المرتجعات', 'الربح الإجمالي', 'المصروفات', 'صافي الربح'],
    rows: data.map((row) => [row.month_code, row.days_with_sales, row.total_invoices, row.total_net_sales, row.total_discounts, row.total_returns, row.total_gross_profit, row.total_expenses, row.total_net_profit]),
    copyText: `تقرير الأداء الشهري\nآخر شهر: ${txt(last.month_code, '-')}\nصافي المبيعات: ${iqd(last.total_net_sales || 0)}\nصافي الربح: ${iqd(last.total_net_profit || 0)}`,
    printTitle: 'تقرير الأداء الشهري',
  });

  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

async function loadPurchases(options = {}) {
  const el = document.getElementById('purchases-content');
  const hasCache = Boolean(viewCache.purchases);
  if (!hasCache) el.innerHTML = loader();
  saveFilters();
  const from = document.getElementById('pur-from').value;
  const to = document.getElementById('pur-to').value;
  try {
    const data = await queryAll('v_purchases_detailed', rangeParams('created_at_ts', from, to, [['order', 'created_at_ts.desc']]), 1000);
    viewCache.purchases = { from, to, data, exportModel: null };
    renderWithScroll('purchases', renderPurchases, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.purchases = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث بيانات المشتريات');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

function renderPurchases() {
  const cache = viewCache.purchases;
  const el = document.getElementById('purchases-content');
  if (!cache) return;
  clearCharts();

  const data = purchasesFilterRows(cache.data, UI.purchasesSearch);
  const totalCost = data.reduce((sum, row) => sum + fv(row.line_cost), 0);
  const totalQty = data.reduce((sum, row) => sum + iv(row.qty), 0);
  const rows = data.map((row) => `<tr class="${fv(row.line_cost) > 0 ? 'row-good' : 'row-warn'}"><td class="ltr">${txt(row.invoice_id)}</td><td>${fmtDate(row.created_at_ts)}</td><td>${txt(row.company_name)}</td><td class="num-neutral">${txt(row.model_name)}</td><td>${txt(row.size_label)}</td><td>${txt(row.color_name)}</td><td>${fmt(row.qty)}</td><td>${iqd(row.cost_price)}</td><td>${iqd(row.sale_price)}</td><td>${iqd(row.line_cost)}</td></tr>`);

  el.innerHTML = `<div class="screen-stack">
    ${metaStrip([chip('الفترة', `${cache.from} إلى ${cache.to}`), chip('إجمالي التكلفة', iqd(totalCost)), chip('الكمية', `${fmt(totalQty)} وحدة`), chip('السجلات', `${data.length}`)])}
    ${searchToolbar({ title: '', text: '', search: { id: 'purchases-search', placeholder: 'ابحث في الموردين أو المواد أو الفواتير...', value: UI.purchasesSearch, oninput: "setSearch('purchases', this.value)" }, results: `${data.length} سجل بعد التصفية` })}
    <section class="card"><div class="kpis">
      ${kpi('إجمالي تكلفة الشراء', iqd(totalCost), '', 'a')}
      ${kpi('إجمالي الكميات', `${fmt(totalQty)} وحدة`, '', 'g')}
      ${kpi('عدد السجلات', `${data.length} سطر`, '', 's')}
    </div></section>
    <section class="card"><div class="head"><div><strong>تفاصيل المشتريات</strong><span>كل سطر شراء مسجل ضمن الفترة ونتائج البحث الحالية.</span></div><small>${data.length} سجل</small></div>${table(['#', 'التاريخ', 'الشركة', 'المنتج', 'المقاس', 'اللون', 'الكمية', 'التكلفة', 'سعر البيع', 'إجمالي التكلفة'], rows, 'لا توجد مشتريات في هذه الفترة', { cap: 'purchases' })}</section>
  </div>`;

  loadExportModel('purchases', {
    filename: `albisa-purchases-${cache.from}-to-${cache.to}.csv`,
    headers: ['رقم الفاتورة', 'التاريخ', 'الشركة', 'المنتج', 'المقاس', 'اللون', 'الكمية', 'التكلفة', 'سعر البيع', 'إجمالي التكلفة'],
    rows: data.map((row) => [row.invoice_id, fmtDate(row.created_at_ts), row.company_name, row.model_name, row.size_label, row.color_name, row.qty, row.cost_price, row.sale_price, row.line_cost]),
    copyText: `تقرير المشتريات من ${cache.from} إلى ${cache.to}\nعدد السجلات: ${data.length}\nإجمالي التكلفة: ${iqd(totalCost)}\nإجمالي الكمية: ${fmt(totalQty)} وحدة`,
    printTitle: 'تقرير المشتريات',
  });

  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeSidebar();
    return;
  }
  if (event.key !== 'Enter' || document.getElementById('login-screen').style.display === 'none') return;
  if (document.getElementById('step-1').classList.contains('active')) saveConnection();
  else if (document.getElementById('step-2').classList.contains('active')) doLogin();
});

/* ---------------------------------------------------------------- حركة مادة */

const MOVEMENT_LABELS = {
  purchase_in: { label: 'شراء (دخول)', cls: 'row-good', sign: '+' },
  sales_return_in: { label: 'مرتجع بيع (دخول)', cls: 'row-good', sign: '+' },
  sale_out: { label: 'بيع (خروج)', cls: '', sign: '−' },
  purchase_return_out: { label: 'مرتجع شراء (خروج)', cls: 'row-warn', sign: '−' },
};

function movementLabel(type) {
  return MOVEMENT_LABELS[type] || { label: type || '-', cls: '', sign: '' };
}

function variantTitle(item) {
  if (!item) return '-';
  const bits = [item.model_name, item.size_label, item.color_name].filter(Boolean);
  return bits.join(' • ') || item.barcode || '-';
}

/// Sold-through: how much of everything that ever arrived has left again.
function sellThrough(totalIn, totalOut) {
  const inQty = fv(totalIn);
  if (inQty <= 0) return 0;
  return Math.min(100, (fv(totalOut) / inQty) * 100);
}

function movementStockState(item) {
  const stock = fv(item.current_stock);
  if (stock <= 0) return { key: 'out', label: 'نفدت الكمية', cls: 'num-neg' };
  if (fv(item.total_in) > 0 && stock < fv(item.total_in) * 0.2) {
    return { key: 'low', label: 'أوشكت على النفاد', cls: 'num-warn' };
  }
  return { key: 'in', label: 'متوفرة', cls: 'num-pos' };
}

function movementFilterItems(items) {
  const term = UI.movementSearch;
  return items.filter((item) => {
    if (UI.movementStock && movementStockState(item).key !== UI.movementStock) return false;
    if (!term) return true;
    return containsText(
      [item.barcode, item.model_name, item.category_name, item.size_label, item.color_name],
      term,
    );
  });
}

function setMovementStock(value) {
  UI.movementStock = value;
  renderWithScroll('movement', renderMovement, { preserveScroll: true });
}

function clearMovementSelection() {
  UI.movementVariantId = null;
  if (viewCache.movement) viewCache.movement.detail = null;
  renderWithScroll('movement', renderMovement, { preserveScroll: true });
}

async function loadMovement(options = {}) {
  const el = document.getElementById('movement-content');
  const hasCache = Boolean(viewCache.movement);
  if (!hasCache) el.innerHTML = loader();
  try {
    const items = await queryAll(
      'v_variant_movement_summary',
      [['order', 'model_name.asc']],
      1000,
    );
    viewCache.movement = { items, detail: viewCache.movement?.detail || null, exportModel: null };
    renderWithScroll('movement', renderMovement, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.movement = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث قائمة المواد');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

/// Loads the full trail for one item only. Pulling every movement for every
/// item at once would be thousands of rows for no reason.
async function selectMovementVariant(variantId) {
  const id = Number(variantId);
  if (!id || !viewCache.movement) return;
  UI.movementVariantId = id;
  const el = document.getElementById('movement-content');
  el.innerHTML = loader();
  try {
    const [moves, batches] = await Promise.all([
      queryAll('v_inventory_movements', [['variant_id', `eq.${id}`], ['order', 'moved_at_ts.asc']], 1000),
      queryAll('v_variant_batches', [['variant_id', `eq.${id}`], ['order', 'created_at_ts.asc']], 500),
    ]);
    viewCache.movement.detail = { variantId: id, moves, batches };
    renderWithScroll('movement', renderMovement, {});
  } catch (error) {
    el.innerHTML = err(error.message);
  }
}

function renderMovementPicker() {
  const cache = viewCache.movement;
  const items = movementFilterItems(cache.items);

  const stockOptions = [
    { value: '', label: 'كل الحالات' },
    { value: 'in', label: 'متوفرة' },
    { value: 'low', label: 'أوشكت على النفاد' },
    { value: 'out', label: 'نفدت الكمية' },
  ];

  const rows = items.map((item) => {
    const state = movementStockState(item);
    return `<tr class="${state.key === 'out' ? 'row-danger' : state.key === 'low' ? 'row-warn' : ''}">
      <td class="ltr">${txt(item.barcode)}</td>
      <td class="num-neutral">${txt(item.model_name)}</td>
      <td>${txt(item.category_name)}</td>
      <td>${txt(item.size_label)}</td>
      <td>${txt(item.color_name)}</td>
      <td class="num-pos">${fmt(item.total_in)}</td>
      <td>${fmt(item.total_out)}</td>
      <td class="${state.cls}">${fmt(item.current_stock)}</td>
      <td>${state.label}</td>
      <td><button class="btn btn-soft" onclick="selectMovementVariant(${iv(item.variant_id)})">تتبّع</button></td>
    </tr>`;
  });

  const totalIn = items.reduce((sum, item) => sum + fv(item.total_in), 0);
  const totalOut = items.reduce((sum, item) => sum + fv(item.total_out), 0);
  const totalStock = items.reduce((sum, item) => sum + fv(item.current_stock), 0);
  const outCount = items.filter((item) => movementStockState(item).key === 'out').length;

  loadExportModel('movement', {
    filename: `albisa-items-${ymd()}.csv`,
    headers: ['الباركود', 'الموديل', 'الفئة', 'القياس', 'اللون', 'إجمالي الداخل', 'إجمالي الخارج', 'المتبقي'],
    rows: items.map((item) => [item.barcode, item.model_name, item.category_name, item.size_label, item.color_name, item.total_in, item.total_out, item.current_stock]),
    copyText: `حركة المواد\nعدد المواد: ${items.length}\nإجمالي الداخل: ${fmt(totalIn)}\nإجمالي الخارج: ${fmt(totalOut)}\nالمتبقي: ${fmt(totalStock)}\nنفدت: ${outCount}`,
    printTitle: 'حركة المواد',
  });

  return `<div class="screen-stack">
    ${metaStrip([chip('عدد المواد', fmt(items.length)), chip('إجمالي الداخل', fmt(totalIn)), chip('إجمالي الخارج', fmt(totalOut)), chip('المتبقي', fmt(totalStock))])}
    ${searchToolbar({ title: '', text: '', search: { id: 'movement-search', placeholder: 'ابحث بالباركود أو الموديل أو اللون أو القياس...', value: UI.movementSearch, oninput: "setSearch('movement', this.value)" }, results: `${items.length} مادة بعد التصفية` })}
    <section class="card"><div class="kpis">
      ${kpi('إجمالي الداخل', fmt(totalIn), 'قطعة دخلت المخزون', 'g')}
      ${kpi('إجمالي الخارج', fmt(totalOut), 'قطعة خرجت', 'm')}
      ${kpi('المتبقي حاليًا', fmt(totalStock), 'قطعة في المخزون', 'b')}
      ${kpi('مواد نفدت', fmt(outCount), 'وصلت إلى صفر', 'r')}
    </div></section>
    <section class="card">
      <div class="head"><div><strong>اختر مادة لتتبّعها</strong><span>اضغط «تتبّع» لعرض كل حركة على المادة منذ دخولها.</span></div></div>
      <div class="filter-row">
        ${selectFilter('movement-stock', 'حالة الكمية', stockOptions, UI.movementStock, 'setMovementStock(this.value)')}
      </div>
      ${table(['الباركود', 'الموديل', 'الفئة', 'القياس', 'اللون', 'الداخل', 'الخارج', 'المتبقي', 'الحالة', ''], rows, 'لا توجد مواد مطابقة', { cap: 'movement' })}
    </section>
  </div>`;
}

function renderMovementDetail() {
  const cache = viewCache.movement;
  const detail = cache.detail;
  const item = cache.items.find((row) => iv(row.variant_id) === detail.variantId);
  const moves = detail.moves;
  const batches = detail.batches;

  const totalIn = moves.filter((m) => iv(m.direction) === 1).reduce((s, m) => s + fv(m.qty), 0);
  const totalOut = moves.filter((m) => iv(m.direction) === -1).reduce((s, m) => s + fv(m.qty), 0);
  const balance = totalIn - totalOut;
  const purchaseCost = moves.filter((m) => m.movement_type === 'purchase_in').reduce((s, m) => s + fv(m.value_amount), 0);
  const salesValue = moves.filter((m) => m.movement_type === 'sale_out').reduce((s, m) => s + fv(m.value_amount), 0);
  const remainingValue = batches.reduce((s, b) => s + fv(b.remaining_value), 0);
  const state = item ? movementStockState(item) : { label: '-', cls: '' };
  const rate = sellThrough(totalIn, totalOut);

  const moveRows = moves
    .slice()
    .reverse()
    .map((m) => {
      const meta = movementLabel(m.movement_type);
      const signed = iv(m.direction) === 1 ? `+${fmt(m.qty)}` : `−${fmt(m.qty)}`;
      return `<tr class="${meta.cls}">
        <td class="ltr">${fmtDateTime(m.moved_at_ts)}</td>
        <td>${meta.label}</td>
        <td class="${iv(m.direction) === 1 ? 'num-pos' : 'num-neg'}">${signed}</td>
        <td class="num-neutral">${fmt(m.running_balance)}</td>
        <td>${iv(m.direction) === 1 ? iqd(m.unit_cost) : iqd(m.unit_price)}</td>
        <td>${iqd(m.value_amount)}</td>
        <td class="ltr">${txt(m.reference_id)}</td>
        <td>${txt(m.counterparty, '—')}</td>
      </tr>`;
    });

  const batchRows = batches.map((b) => `<tr class="${fv(b.qty_remaining) > 0 ? 'row-good' : ''}">
    <td class="ltr">${fmtDate(b.created_at_ts)}</td>
    <td class="ltr">${txt(b.invoice_id, '—')}</td>
    <td>${fmt(b.qty_in)}</td>
    <td>${fmt(b.qty_consumed)}</td>
    <td class="${fv(b.qty_remaining) > 0 ? 'num-pos' : 'num-neg'}">${fmt(b.qty_remaining)}</td>
    <td>${iqd(b.unit_cost)}</td>
    <td>${iqd(b.remaining_value)}</td>
  </tr>`);

  loadExportModel('movement', {
    filename: `albisa-movement-${item ? item.barcode : detail.variantId}-${ymd()}.csv`,
    headers: ['التاريخ', 'نوع الحركة', 'الكمية', 'الرصيد بعدها', 'سعر الوحدة', 'القيمة', 'المرجع', 'الجهة'],
    rows: moves.slice().reverse().map((m) => [
      fmtDateTime(m.moved_at_ts),
      movementLabel(m.movement_type).label,
      `${iv(m.direction) === 1 ? '+' : '-'}${fv(m.qty)}`,
      m.running_balance,
      iv(m.direction) === 1 ? m.unit_cost : m.unit_price,
      m.value_amount,
      m.reference_id,
      m.counterparty,
    ]),
    copyText: `حركة مادة: ${variantTitle(item)}\nالباركود: ${item ? item.barcode : '-'}\nإجمالي الداخل: ${fmt(totalIn)}\nإجمالي الخارج: ${fmt(totalOut)}\nالمتبقي: ${fmt(balance)}\nتكلفة الشراء: ${iqd(purchaseCost)}\nقيمة المبيعات: ${iqd(salesValue)}\nعدد الحركات: ${moves.length}`,
    printTitle: `حركة مادة - ${variantTitle(item)}`,
  });

  return `<div class="screen-stack">
    ${metaStrip([
      chip('الباركود', item ? item.barcode : '-'),
      chip('المادة', variantTitle(item)),
      chip('الفئة', item ? item.category_name : '-'),
      chip('الحالة', state.label),
    ])}
    <section class="card">
      <div class="head">
        <div><strong>${safe(variantTitle(item))}</strong><span>كل حركة على هذه المادة منذ أول دخول لها.</span></div>
        <button class="btn btn-outline" onclick="clearMovementSelection()">رجوع للقائمة</button>
      </div>
      <div class="kpis">
        ${kpi('إجمالي الداخل', fmt(totalIn), 'قطعة', 'g')}
        ${kpi('إجمالي الخارج', fmt(totalOut), 'قطعة', 'm')}
        ${kpi('المتبقي', fmt(balance), state.label, balance > 0 ? 'b' : 'r')}
        ${kpi('نسبة التصريف', `${rate.toFixed(0)}%`, 'مما دخل', 'a')}
      </div>
    </section>
    <section class="card"><div class="kpis">
      ${kpi('تكلفة الشراء', iqd(purchaseCost), 'إجمالي ما دفع', 'm')}
      ${kpi('قيمة المبيعات', iqd(salesValue), 'إجمالي ما بيع', 'g')}
      ${kpi('قيمة المتبقي', iqd(remainingValue), 'بسعر التكلفة', 'b')}
      ${kpi('عدد الحركات', fmt(moves.length), 'حركة مسجّلة', 'a')}
    </div></section>
    <section class="card">
      <div class="head"><div><strong>سجل الحركة</strong><span>الأحدث أولًا. عمود «الرصيد بعدها» يبيّن الكمية المتبقية عقب كل حركة.</span></div><small>${moves.length} حركة</small></div>
      ${table(['التاريخ', 'نوع الحركة', 'الكمية', 'الرصيد بعدها', 'سعر الوحدة', 'القيمة', 'المرجع', 'الجهة'], moveRows, 'لا توجد حركات على هذه المادة')}
    </section>
    <section class="card">
      <div class="head"><div><strong>الدفعات</strong><span>كل دفعة شراء وما تبقّى منها فعليًا وبأي تكلفة دخلت.</span></div><small>${batches.length} دفعة</small></div>
      ${table(['تاريخ الدخول', 'فاتورة الشراء', 'الكمية الداخلة', 'المستهلك', 'المتبقي', 'تكلفة الوحدة', 'قيمة المتبقي'], batchRows, 'لا توجد دفعات مسجّلة')}
    </section>
  </div>`;
}

function renderMovement() {
  const cache = viewCache.movement;
  const el = document.getElementById('movement-content');
  if (!cache) return;
  clearCharts();

  el.innerHTML = cache.detail && UI.movementVariantId ? renderMovementDetail() : renderMovementPicker();
  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

/* ---------------------------------------------------------------- سجل النشاط */

// Same wording as the desktop activity screen, so the two never read
// differently for the same record.
const ACTIVITY_ENTITY_LABELS = {
  app_activity: 'نشاط التطبيق',
  auth: 'المصادقة',
  settings: 'الإعدادات',
  sales_invoice: 'فاتورة بيع',
  purchase_invoice: 'فاتورة شراء',
  sales_return: 'مرتجع بيع',
  purchase_return: 'مرتجع شراء',
  inventory_variant: 'عنصر مخزون',
  system_user: 'مستخدم نظام',
  expense: 'مصروف',
  activation: 'التفعيل',
  backup_checkpoint: 'نسخة احتياطية',
  credit_aging_alert: 'تنبيه ذمم',
};

const ACTIVITY_ACTION_LABELS = {
  create: 'إنشاء',
  update: 'تعديل',
  delete: 'حذف',
  cancel: 'إلغاء',
  deactivate: 'تعطيل',
  replace_lines: 'استبدال السطور',
  settle_to_cash: 'تحصيل نقدي',
  login_success: 'نجاح تسجيل الدخول',
  login_failed: 'فشل تسجيل الدخول',
  logout: 'تسجيل خروج',
  app_close: 'إغلاق التطبيق',
  save_settings: 'حفظ الإعدادات',
  pick_auto_backup_directory: 'اختيار مجلد النسخ التلقائي',
  run_auto_backup_now: 'تشغيل النسخ التلقائي الآن',
  checkpoint_backup_created: 'إنشاء نسخة احتياطية',
  inventory_manual_delete: 'حذف يدوي من المخزون',
  create_user: 'إنشاء مستخدم',
  update_user: 'تعديل مستخدم',
  delete_user: 'حذف مستخدم',
  daily_aging_alert: 'تنبيه أعمار الديون',
  activation_success: 'نجاح التفعيل',
  activation_failed: 'فشل التفعيل',
  activation_attempt: 'محاولة تفعيل',
  activation_invalid_attempt: 'محاولة تفعيل غير صالحة',
  activation_locked: 'قفل التفعيل',
  activation_grace_started: 'بدء فترة السماح',
};

// Actions grouped by what they mean for the shop, which drives the row colour
// and the counters at the top of the screen.
const ACTIVITY_ACTION_KIND = {
  create: 'create',
  create_user: 'create',
  checkpoint_backup_created: 'create',
  update: 'update',
  update_user: 'update',
  replace_lines: 'update',
  settle_to_cash: 'update',
  save_settings: 'update',
  delete: 'delete',
  delete_user: 'delete',
  cancel: 'delete',
  deactivate: 'delete',
  inventory_manual_delete: 'delete',
};

const ACTIVITY_DETAIL_LABELS = {
  action: 'الإجراء',
  entity_type: 'الكيان',
  entity_id: 'رقم الكيان',
  type: 'النوع',
  sourceinvoiceid: 'رقم الفاتورة الأصل',
  source_invoice_id: 'رقم الفاتورة الأصل',
  returntype: 'نوع المرتجع',
  return_type: 'نوع المرتجع',
  paymentmode: 'طريقة الدفع',
  payment_mode: 'طريقة الدفع',
  customerid: 'رقم العميل',
  customer_id: 'رقم العميل',
  invoicediscount: 'خصم الفاتورة',
  invoice_discount: 'خصم الفاتورة',
  linescount: 'عدد البنود',
  lines_count: 'عدد البنود',
  totalamount: 'إجمالي المبلغ',
  total_amount: 'إجمالي المبلغ',
  totalcost: 'إجمالي التكلفة',
  total_cost: 'إجمالي التكلفة',
  restoredqty: 'الكمية المُعادة',
  restored_qty: 'الكمية المُعادة',
  status: 'الحالة',
  note: 'الملاحظة',
  changes: 'التغييرات',
  username: 'المستخدم',
  actor_username: 'المستخدم',
};

function activityEntityLabel(value) {
  const key = (value || '').trim().toLowerCase();
  return ACTIVITY_ENTITY_LABELS[key] || (value || '-');
}

function activityActionLabel(value) {
  const key = (value || '').trim().toLowerCase();
  return ACTIVITY_ACTION_LABELS[key] || (value || '-');
}

function activityActionKind(value) {
  return ACTIVITY_ACTION_KIND[(value || '').trim().toLowerCase()] || 'other';
}

function activityDetailValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
  const text = String(value).trim();
  const lower = text.toLowerCase();
  if (lower === 'full') return 'كلي';
  if (lower === 'partial') return 'جزئي';
  if (lower === 'cash') return 'نقد';
  if (lower === 'credit') return 'آجل';
  if (lower === 'saved') return 'محفوظة';
  if (lower === 'draft') return 'مسودة';
  if (lower === 'modified') return 'معدلة';
  if (lower === 'true') return 'نعم';
  if (lower === 'false') return 'لا';
  if (lower === 'null') return '—';
  return text;
}

function activityDetailLabel(key) {
  const normalized = (key || '').trim().toLowerCase();
  return ACTIVITY_DETAIL_LABELS[normalized] || key;
}

/// Turns the JSON blob the app stores into a readable Arabic sentence.
function formatActivityDetails(raw) {
  const text = (raw || '').trim();
  if (!text) return '—';

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return text;
  }
  if (parsed === null || typeof parsed !== 'object') return activityDetailValue(parsed);

  const parts = [];
  Object.entries(parsed).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return;

    // `changes` holds {field: {from, to}} written when an invoice is edited.
    if (key === 'changes' && typeof value === 'object' && !Array.isArray(value)) {
      Object.entries(value).forEach(([field, change]) => {
        if (change && typeof change === 'object' && 'from' in change && 'to' in change) {
          parts.push(`${activityDetailLabel(field)}: من ${activityDetailValue(change.from)} إلى ${activityDetailValue(change.to)}`);
        }
      });
      return;
    }
    if (typeof value === 'object') return;
    parts.push(`${activityDetailLabel(key)}: ${activityDetailValue(value)}`);
  });

  return parts.length ? parts.join(' • ') : '—';
}

function activityRowClass(action) {
  const kind = activityActionKind(action);
  if (kind === 'delete') return 'row-danger';
  if (kind === 'update') return 'row-warn';
  return '';
}

function activityFilterRows(rows) {
  const term = UI.activitySearch;
  return rows.filter((row) => {
    if (UI.activityUser && row.actor_username !== UI.activityUser) return false;
    if (UI.activityEntity && row.entity_type !== UI.activityEntity) return false;
    if (UI.activityAction && activityActionKind(row.action) !== UI.activityAction) return false;
    if (!term) return true;
    return containsText(
      [
        row.actor_username,
        row.entity_type,
        activityEntityLabel(row.entity_type),
        row.action,
        activityActionLabel(row.action),
        row.entity_id,
        row.details,
      ],
      term,
    );
  });
}

function setActivityFilter(kind, value) {
  UI[`activity${kind}`] = value;
  renderWithScroll('activity', renderActivity, { preserveScroll: true });
}

function selectFilter(id, label, options, selected, handler) {
  const items = options
    .map((option) => `<option value="${safe(option.value)}"${option.value === selected ? ' selected' : ''}>${safe(option.label)}</option>`)
    .join('');
  return `<div class="filter"><label for="${id}">${safe(label)}</label><select id="${id}" onchange="${handler}">${items}</select></div>`;
}

async function loadActivity(options = {}) {
  const el = document.getElementById('activity-content');
  const hasCache = Boolean(viewCache.activity);
  if (!hasCache) el.innerHTML = loader();
  saveFilters();
  const from = document.getElementById('act-from').value;
  const to = document.getElementById('act-to').value;
  try {
    const data = await queryAll(
      'v_activity_log',
      rangeParams('created_at_ts', from, to, [['order', 'created_at_ts.desc']]),
      1000,
    );
    viewCache.activity = { from, to, data, exportModel: null };
    renderWithScroll('activity', renderActivity, hasCache ? { preserveScroll: true, ...options } : options);
    tabLoaded.activity = true;
  } catch (error) {
    if (hasCache) {
      showToast('تعذر تحديث سجل النشاط');
      return;
    }
    el.innerHTML = err(error.message);
  }
}

function renderActivity() {
  const cache = viewCache.activity;
  const el = document.getElementById('activity-content');
  if (!cache) return;
  clearCharts();

  const all = cache.data;
  const rows = activityFilterRows(all);

  const users = [...new Set(all.map((row) => row.actor_username).filter(Boolean))].sort();
  const entities = [...new Set(all.map((row) => row.entity_type).filter(Boolean))].sort();

  const counts = { create: 0, update: 0, delete: 0, other: 0 };
  rows.forEach((row) => {
    counts[activityActionKind(row.action)] += 1;
  });

  const perUser = {};
  rows.forEach((row) => {
    const name = row.actor_username || 'system';
    perUser[name] = (perUser[name] || 0) + 1;
  });
  const userRows = Object.entries(perUser)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => {
      const own = rows.filter((row) => (row.actor_username || 'system') === name);
      const c = own.filter((row) => activityActionKind(row.action) === 'create').length;
      const u = own.filter((row) => activityActionKind(row.action) === 'update').length;
      const d = own.filter((row) => activityActionKind(row.action) === 'delete').length;
      const last = own[0];
      return `<tr><td class="num-neutral">${txt(name)}</td><td>${fmt(count)}</td><td class="num-pos">${fmt(c)}</td><td>${fmt(u)}</td><td class="${d > 0 ? 'num-neg' : ''}">${fmt(d)}</td><td>${last ? fmtDateTime(last.created_at_ts) : '-'}</td></tr>`;
    });

  const logRows = rows.map((row) => `<tr class="${activityRowClass(row.action)}">
    <td class="ltr">${fmtDateTime(row.created_at_ts)}</td>
    <td class="num-neutral">${txt(row.actor_username)}</td>
    <td>${txt(activityEntityLabel(row.entity_type))}</td>
    <td class="ltr">${row.entity_id ? txt(row.entity_id) : '-'}</td>
    <td>${txt(activityActionLabel(row.action))}</td>
    <td>${safe(formatActivityDetails(row.details))}</td>
  </tr>`);

  const userOptions = [{ value: '', label: 'كل المستخدمين' }, ...users.map((name) => ({ value: name, label: name }))];
  const entityOptions = [{ value: '', label: 'كل الكيانات' }, ...entities.map((name) => ({ value: name, label: activityEntityLabel(name) }))];
  const actionOptions = [
    { value: '', label: 'كل الإجراءات' },
    { value: 'create', label: 'إنشاء' },
    { value: 'update', label: 'تعديل' },
    { value: 'delete', label: 'حذف وإلغاء' },
    { value: 'other', label: 'أخرى' },
  ];

  el.innerHTML = `<div class="screen-stack">
    ${metaStrip([chip('إجمالي العمليات', fmt(rows.length)), chip('المستخدمون', `${users.length}`), chip('الفترة', `${fmtDate(cache.from)} → ${fmtDate(cache.to)}`)])}
    ${searchToolbar({ title: '', text: '', search: { id: 'activity-search', placeholder: 'ابحث في المستخدم أو الإجراء أو التفاصيل...', value: UI.activitySearch, oninput: "setSearch('activity', this.value)" }, results: `${rows.length} عملية بعد التصفية` })}
    <section class="card"><div class="kpis">
      ${kpi('إنشاء', fmt(counts.create), 'عمليات إضافة', 'g')}
      ${kpi('تعديل', fmt(counts.update), 'عمليات تحديث', 'm')}
      ${kpi('حذف وإلغاء', fmt(counts.delete), 'يستحق المراجعة', 'r')}
      ${kpi('أخرى', fmt(counts.other), 'دخول وخروج وغيرها', 'a')}
    </div></section>
    <section class="card">
      <div class="head"><div><strong>تصفية دقيقة</strong><span>اختر مستخدمًا أو كيانًا أو نوع إجراء لعرضه وحده.</span></div></div>
      <div class="filter-row">
        ${selectFilter('activity-user', 'المستخدم', userOptions, UI.activityUser, "setActivityFilter('User', this.value)")}
        ${selectFilter('activity-entity', 'الكيان', entityOptions, UI.activityEntity, "setActivityFilter('Entity', this.value)")}
        ${selectFilter('activity-action', 'نوع الإجراء', actionOptions, UI.activityAction, "setActivityFilter('Action', this.value)")}
      </div>
    </section>
    <section class="card"><div class="head"><div><strong>نشاط كل مستخدم</strong><span>ملخّص ما قام به كل مستخدم ضمن الفترة والتصفية الحالية.</span></div><small>${userRows.length} مستخدم</small></div>${table(['المستخدم', 'إجمالي العمليات', 'إنشاء', 'تعديل', 'حذف', 'آخر نشاط'], userRows, 'لا يوجد نشاط مطابق')}</section>
    <section class="card"><div class="head"><div><strong>سجل العمليات</strong><span>الأحدث أولًا. الأحمر حذف أو إلغاء، والأصفر تعديل.</span></div><small>${rows.length} عملية</small></div>${table(['الوقت', 'المستخدم', 'الكيان', 'الرقم', 'الإجراء', 'التفاصيل'], logRows, 'لا توجد بيانات نشاط مطابقة', { cap: 'activity' })}</section>
  </div>`;

  loadExportModel('activity', {
    filename: `albisa-activity-${ymd()}.csv`,
    headers: ['الوقت', 'المستخدم', 'الكيان', 'الرقم', 'الإجراء', 'التفاصيل'],
    rows: rows.map((row) => [
      fmtDateTime(row.created_at_ts),
      row.actor_username,
      activityEntityLabel(row.entity_type),
      row.entity_id,
      activityActionLabel(row.action),
      formatActivityDetails(row.details),
    ]),
    copyText: `سجل النشاط\nالفترة: ${fmtDate(cache.from)} إلى ${fmtDate(cache.to)}\nإجمالي العمليات: ${rows.length}\nإنشاء: ${counts.create}\nتعديل: ${counts.update}\nحذف وإلغاء: ${counts.delete}\nالمستخدمون: ${users.length}`,
    printTitle: 'سجل النشاط',
  });

  setStatus('live', `آخر تحديث ${fmtTime()}`);
}

window.addEventListener('DOMContentLoaded', async () => {
  loadTheme();
  loadConnection();
  syncConnectionModeUi();
  document.getElementById('email-input').value = localStorage.getItem(STORAGE.lastEmail) || '';
  initFilters();
  syncConnectionUi();
  initSidebarGestures();
  closeSidebar();
  updateActionBar();
  setStatus(SB_URL && SB_KEY ? 'warn' : '', SB_URL && SB_KEY ? 'جاهز لتسجيل الدخول' : 'أدخل إعدادات الاتصال');
  const restored = SB_URL && SB_KEY ? await restoreSession() : false;
  if (!restored) goStep(SB_URL && SB_KEY ? 2 : 1);
});
