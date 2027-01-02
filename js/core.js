(() => {
  'use strict';

  const App = (window.App = window.App || {});

  App.STORAGE_KEY = 'loark_custom_todo_v2';
  const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
  App.WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];
  let modalOnClose = null;

  App.QUICK_COLORS = [
    '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#10b981',
    '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#94a3b8'
  ];

  App.THEME_PRESETS = {
    slateDark: {
      name: '미드나잇 슬레이트', isLight: false,
      colors: { bgMain: '#0e1117', bgCard: '#161b22', bgElevated: '#1d2430', textMain: '#e6edf3', textMuted: '#8b949e', border: '#2b3340', accent: '#60a5fa', checkDone: '#34d399', cellPoint: '#f472b6', gold: '#facc15', danger: '#ef4444' }
    },
    plumDark: {
      name: '벨벳 로즈다크', isLight: false,
      colors: { bgMain: '#141218', bgCard: '#1c1922', bgElevated: '#25212d', textMain: '#f2edf7', textMuted: '#9e95ad', border: '#342e40', accent: '#c084fc', checkDone: '#4ade80', cellPoint: '#38bdf8', gold: '#fcd34d', danger: '#f43f5e' }
    },
    espressoDark: {
      name: '모카 골드', isLight: false,
      colors: { bgMain: '#141210', bgCard: '#1d1a17', bgElevated: '#26221e', textMain: '#f3ede6', textMuted: '#a69c91', border: '#36302a', accent: '#e2a856', checkDone: '#6ee7b7', cellPoint: '#c084fc', gold: '#fbbf24', danger: '#e05a47' }
    },
    cloudLight: {
      name: '클라우드 화이트', isLight: true,
      colors: { bgMain: '#f5f7fa', bgCard: '#ffffff', bgElevated: '#f9fafc', textMain: '#1e293b', textMuted: '#64748b', border: '#e2e8f0', accent: '#3b82f6', checkDone: '#10b981', cellPoint: '#db2777', gold: '#d97706', danger: '#dc2626' }
    },
    blossomLight: {
      name: '피치 블라썸', isLight: true,
      colors: { bgMain: '#fdf8f8', bgCard: '#ffffff', bgElevated: '#faf2f3', textMain: '#33252a', textMuted: '#8a7279', border: '#eedde0', accent: '#e86f88', checkDone: '#22c55e', cellPoint: '#7c3aed', gold: '#d97706', danger: '#be123c' }
    },
    sageLight: {
      name: '세이지 크림', isLight: true,
      colors: { bgMain: '#f4f7f4', bgCard: '#ffffff', bgElevated: '#edf3ee', textMain: '#1f2e26', textMuted: '#637a6d', border: '#d6e3da', accent: '#2e9e73', checkDone: '#16a34a', cellPoint: '#7c3aed', gold: '#ca8a04', danger: '#dc2626' }
    }
  };

  App.makeBadgeSvg = (abbr, color) =>
    `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect x="1.5" y="1.5" width="29" height="29" rx="7" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="2"/><text x="16" y="20.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="${color}" font-family="sans-serif">${abbr}</text></svg>`;

  App.DEFAULT_CLASSES = [
    ['버서커', '버', '#ef4444'], ['디스트로이어', '디', '#f97316'], ['워로드', '워', '#eab308'],
    ['홀리나이트', '홀', '#facc15'], ['슬레이어', '슬', '#dc2626'], ['발키리', '발', '#fbbf24'],
    ['배틀마스터', '배', '#38bdf8'], ['인파이터', '인', '#22c55e'], ['기공사', '기', '#60a5fa'],
    ['창술사', '창', '#a855f7'], ['스트라이커', '스', '#0ea5e9'], ['브레이커', '브', '#f59e0b'],
    ['데빌헌터', '데', '#f43f5e'], ['블래스터', '블', '#fb923c'], ['호크아이', '호', '#10b981'],
    ['스카우터', '카', '#06b6d4'], ['건슬링어', '건', '#ec4899'],
    ['바드', '바', '#f472b6'], ['서머너', '서', '#2dd4bf'], ['아르카나', '아', '#c084fc'], ['소서리스', '소', '#818cf8'],
    ['블레이드', '블', '#6366f1'], ['데모닉', '모', '#e11d48'], ['리퍼', '리', '#be123c'], ['소울이터', '소', '#a21caf'],
    ['도화가', '도', '#f9a8d4'], ['기상술사', '기', '#93c5fd'], ['환수사', '환', '#86efac']
  ];

  App.buildDefaultIcons = () => {
    const map = {};
    App.DEFAULT_CLASSES.forEach(([name, abbr, color]) => {
      map[name] = { type: 'svg', value: App.makeBadgeSvg(abbr, color), colorMode: 'original' };
    });
    return map;
  };

  /* Utilities */
  App.uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  App.clone = (obj) => JSON.parse(JSON.stringify(obj));
  App.esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  App.round2 = (val) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    const r = Number(n.toFixed(2));
    return r === 0 ? 0 : r;
  };

  App.parseNum = (val, fallback = 0) => {
    if (val === '' || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? App.round2(n) : fallback;
  };

  App.clampCounter = (val, min = 0, max = null) => {
    const lo = App.parseNum(min, 0);
    let n = App.parseNum(val, lo);
    if (n < lo) n = lo;
    if (max !== null && max !== '' && max !== undefined && Number.isFinite(Number(max))) {
      const hi = Math.max(lo, App.round2(max));
      if (n > hi) n = hi;
    }
    return App.round2(n);
  };

  App.compressIconFile = (file, maxSize = 48) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 파일을 읽을 수 없습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('올바른 이미지 파일이 아닙니다.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxSize) * scale));
        const h = Math.max(1, Math.round((img.height || maxSize) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/webp', 0.88));
        } catch {
          resolve(canvas.toDataURL('image/png'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  App.moveItemById = (arr, fromId, toId, insertAfter = false) => {
    if (!Array.isArray(arr) || fromId === toId) return false;
    const fromIdx = arr.findIndex(x => x.id === fromId);
    if (fromIdx < 0) return false;
    const [moved] = arr.splice(fromIdx, 1);
    const toIdx = arr.findIndex(x => x.id === toId);
    if (toIdx < 0) { arr.splice(fromIdx, 0, moved); return false; }
    arr.splice(insertAfter ? toIdx + 1 : toIdx, 0, moved);
    return true;
  };

  App.toast = (msg, isError = false) => {
    const wrap = document.getElementById('toast-wrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast${isError ? ' error' : ''}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .2s'; setTimeout(() => el.remove(), 220); }, 2800);
  };

  /* KST Reset Engine (UTC+9) */
  function toKstParts(ts) {
    const d = new Date(ts + KST_OFFSET_MS);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() };
  }
  function kstToUtcMs(y, m, d, h = 0, min = 0) {
    return Date.UTC(y, m, d, h, min, 0) - KST_OFFSET_MS;
  }
  function parseTime(str) {
    const [hStr, mStr] = (str || '06:00').split(':');
    return { h: Math.max(0, Math.min(23, parseInt(hStr, 10) || 0)), min: Math.max(0, Math.min(59, parseInt(mStr, 10) || 0)) };
  }

  App.getCycleBounds = (cycle, nowTs = Date.now()) => {
    if (!cycle || cycle.type === 'none') return null;
    const { h, min } = parseTime(cycle.time);
    const p = toKstParts(nowTs);
    if (cycle.type === 'daily') {
      const today = kstToUtcMs(p.y, p.m, p.d, h, min);
      return nowTs >= today ? { lastResetTs: today, nextResetTs: today + 86400000 } : { lastResetTs: today - 86400000, nextResetTs: today };
    }
    if (cycle.type === 'weekly') {
      const days = Array.isArray(cycle.days) && cycle.days.length ? cycle.days : [3];
      let lastResetTs = -Infinity, nextResetTs = Infinity;
      for (let off = -7; off <= 7; off++) {
        const cand = kstToUtcMs(p.y, p.m, p.d + off, h, min);
        if (!days.includes(toKstParts(cand).wd)) continue;
        if (cand <= nowTs && cand > lastResetTs) lastResetTs = cand;
        if (cand > nowTs && cand < nextResetTs) nextResetTs = cand;
      }
      return { lastResetTs, nextResetTs };
    }
    if (cycle.type === 'monthly') {
      const atMonth = (y, m) => {
        const maxD = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
        const td = cycle.isLastDay ? maxD : Math.min(Math.max(1, parseInt(cycle.dayOfMonth, 10) || 1), maxD);
        return kstToUtcMs(y, m, td, h, min);
      };
      const cur = atMonth(p.y, p.m);
      return nowTs >= cur ? { lastResetTs: cur, nextResetTs: atMonth(p.y, p.m + 1) } : { lastResetTs: atMonth(p.y, p.m - 1), nextResetTs: cur };
    }
    if (cycle.type === 'interval') {
      const intMs = Math.max(1, parseInt(cycle.intervalDays, 10) || 14) * 86400000;
      const [ay, am, ad] = (cycle.anchorDate || '2026-01-07').split('-').map(n => parseInt(n, 10));
      const anchor = kstToUtcMs(ay || 2026, (am || 1) - 1, ad || 7, h, min);
      const steps = Math.floor((nowTs - anchor) / intMs);
      const lastResetTs = anchor + steps * intMs;
      return { lastResetTs, nextResetTs: lastResetTs + intMs };
    }
    return null;
  };

  App.formatCountdown = (ms) => {
    if (ms <= 0) return '곧 리셋';
    const sec = Math.floor(ms / 1000);
    const d = Math.floor(sec / 86400);
    const h = String(Math.floor((sec % 86400) / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return d > 0 ? `${d}일 ${h}:${m}:${s}` : `${h}:${m}:${s}`;
  };

  App.describeCycle = (c) => {
    if (!c || c.type === 'none') return '리셋 안 함';
    if (c.type === 'daily') return `매일 ${c.time} KST`;
    if (c.type === 'weekly') return `매주 (${(c.days || []).slice().sort().map(d => App.WEEKDAYS_KO[d]).join(',')}) ${c.time} KST`;
    if (c.type === 'monthly') return `매월 ${c.isLastDay ? '말일' : c.dayOfMonth + '일'} ${c.time} KST`;
    if (c.type === 'interval') return `${c.intervalDays}일마다 ${c.time} KST (기준 ${c.anchorDate})`;
    return '';
  };

  function cleanupLegacyCellCfg(cfg) {
    if (!cfg || typeof cfg !== 'object') return;
    if ('goal' in cfg) {
      if (cfg.max === undefined) {
        const g = Number(cfg.goal);
        cfg.max = Number.isFinite(g) && g > 0 ? App.round2(g) : null;
      }
      delete cfg.goal;
    }
    delete cfg.goldTradable;
    delete cfg.goldBound;
    delete cfg.bonusCost;
    delete cfg.bonusChecks;
  }

  function normalizeThemeColors(rawColors, fallbackColors) {
    const out = Object.assign({}, fallbackColors, rawColors || {});
    delete out.checkMid;
    delete out.boundGold;
    return out;
  }

  function normalizeDivider(obj, wKey = 'dividerWidth', cKey = 'dividerColor') {
    if (!obj || typeof obj !== 'object') return;
    if (obj[wKey] !== undefined) {
      const w = Math.max(0, Math.min(16, parseInt(obj[wKey], 10) || 0));
      if (w > 0) obj[wKey] = w;
      else delete obj[wKey];
    }
    if (obj[cKey] !== undefined) {
      const col = String(obj[cKey] || '').trim();
      if (col) obj[cKey] = col;
      else delete obj[cKey];
    }
  }

  /* State Management */
  App.createDefaultState = () => {
    const now = Date.now();
    return {
      version: 3,
      updatedAt: 0,
      apiKey: '',
      autoResetPaused: false,
      memo: '',
      memoOpen: false,
      settings: {
        cascadeGates: true,
        showServerFilter: false,
        selectedServer: 'ALL',
        dimCompleted: false,
        hideCompleted: false,
        syncScrollX: true
      },
      theme: {
        preset: 'slateDark', isLight: false,
        colors: App.clone(App.THEME_PRESETS.slateDark.colors),
        density: 'normal', fontSize: 13, checkboxSize: 15, colIconSize: 24, rowIconSize: 24
      },
      customThemes: [],
      cycles: [
        { id: 'daily', name: '일일 (06시)', type: 'daily', time: '06:00', lastAppliedAt: now },
        { id: 'weekly', name: '주간 (수 06시)', type: 'weekly', time: '06:00', days: [3], lastAppliedAt: now },
        { id: 'none', name: '무기한', type: 'none', time: '06:00', lastAppliedAt: now }
      ],
      classIcons: App.buildDefaultIcons(),
      customIcons: [],
      characters: [
        { id: 'ch_1', name: '아크라시아전사', className: '슬레이어', itemLevel: '1,680.00', combatPower: '', server: '루페온', isGold: true, hidden: false, memo: '' },
        { id: 'ch_2', name: '빛의선율', className: '바드', itemLevel: '1,660.00', combatPower: '', server: '루페온', isGold: true, hidden: false, memo: '' },
        { id: 'ch_3', name: '그림자칼날', className: '소울이터', itemLevel: '1,640.00', combatPower: '', server: '루페온', isGold: true, hidden: false, memo: '' }
      ],
      boards: [
        {
          id: 'bd_roster_1', title: '일일 · 주간 숙제', type: 'roster', orientation: 'char-col',
          headerWidth: 0, headerHeight: 0, defaultColWidth: 0, defaultRowHeight: 0, stretchCols: false, color: '', cellColor: '', cycleId: 'weekly', collapsed: false, charMeta: {},
          rows: [
            { id: 'c_chaos', label: '쿠르잔 전선', color: '#22c55e', cellColor: '', cycleId: 'daily', height: 0, defaultCell: { type: 'rest', count: 1, restGain: 20, restCost: 40, restMax: 100 } },
            { id: 'c_guard', label: '가디언 토벌', color: '#3b82f6', cellColor: '', cycleId: 'daily', height: 0, defaultCell: { type: 'rest', count: 1, restGain: 20, restCost: 40, restMax: 100 } },
            { id: 'c_comp', label: '황금 나침반', color: '#f59e0b', cellColor: '', cycleId: 'weekly', height: 0, defaultCell: { type: 'counter', min: 0, max: 600, resetDelta: 0, defaultVal: 0, step: 100, showGauge: true } },
            { id: 'c_r1', label: '레이드 1', color: '#a855f7', cellColor: '', cycleId: 'weekly', height: 0, defaultCell: { type: 'checkbox', count: 2, showSubText: true, clearSubTextOnReset: false } },
            { id: 'c_r2', label: '레이드 2', color: '#ec4899', cellColor: '', cycleId: 'weekly', height: 0, defaultCell: { type: 'checkbox', count: 2, showSubText: true, clearSubTextOnReset: false } },
            { id: 'c_memo', label: '메모', color: '', cellColor: '', cycleId: 'none', height: 0, defaultCell: { type: 'text', clearOnReset: false } }
          ],
          cols: [],
          cells: {}
        },
        {
          id: 'bd_custom_1', title: '원정대 공통 / 자유 커스텀 표', type: 'custom', orientation: 'char-col',
          headerWidth: 0, headerHeight: 0, defaultColWidth: 0, defaultRowHeight: 0, stretchCols: false, color: '', cellColor: '', cycleId: 'weekly', collapsed: false, charMeta: {},
          rows: [
            { id: 'cc_1', label: '진행', color: '', cellColor: '', cycleId: '', height: 0, defaultCell: { type: 'checkbox', count: 1 } },
            { id: 'cc_2', label: '비고', color: '', cellColor: '', cycleId: 'none', height: 0, defaultCell: { type: 'text', clearOnReset: false } }
          ],
          cols: [
            { id: 'r_1', label: '모험섬', color: '#22c55e', cellColor: '', cycleId: 'daily', width: 0 },
            { id: 'r_2', label: '필드보스 / 카게', color: '#3b82f6', cellColor: '', cycleId: 'daily', width: 0 },
            { id: 'r_3', label: '원정대 나침반', color: '#f59e0b', cellColor: '', cycleId: 'weekly', width: 0 }
          ],
          cells: { 'cc_1::r_3': { type: 'counter', value: 0, min: 0, max: 400, resetDelta: 0, defaultVal: 0, step: 100, showGauge: true } }
        }
      ]
    };
  };

  App.normalizeState = (raw) => {
    const def = App.createDefaultState();
    const s = Object.assign({}, def, raw || {});
    s.updatedAt = Number(raw?.updatedAt) || 0;
    s.settings = Object.assign({}, def.settings, raw?.settings || {});
    delete s.settings.goldLimitPerChar;
    delete s.settings.enforceGoldLimit;
    s.theme = Object.assign({}, def.theme, raw?.theme || {});
    const legacyIconSize = Number(raw?.theme?.classIconSize) || 24;
    s.theme.colIconSize = Math.max(12, Math.min(48, parseInt(raw?.theme?.colIconSize ?? legacyIconSize, 10) || 24));
    s.theme.rowIconSize = Math.max(12, Math.min(48, parseInt(raw?.theme?.rowIconSize ?? legacyIconSize, 10) || 24));
    delete s.theme.classIconSize;
    const presetFallback = App.THEME_PRESETS[s.theme.preset]?.colors
      || (s.theme.isLight ? App.THEME_PRESETS.cloudLight.colors : App.THEME_PRESETS.slateDark.colors);
    s.theme.colors = normalizeThemeColors(raw?.theme?.colors, presetFallback);
    s.customThemes = Array.isArray(raw?.customThemes)
      ? raw.customThemes
          .filter(t => t && typeof t === 'object' && t.id && t.colors)
          .map(t => {
            const isLight = !!t.isLight;
            const fb = isLight ? App.THEME_PRESETS.cloudLight.colors : App.THEME_PRESETS.slateDark.colors;
            return {
              id: String(t.id),
              name: String(t.name || '커스텀 테마'),
              isLight,
              colors: normalizeThemeColors(t.colors, fb)
            };
          })
      : [];
    if (!Array.isArray(s.cycles) || !s.cycles.length) s.cycles = def.cycles;
    if (!s.classIcons || typeof s.classIcons !== 'object') s.classIcons = def.classIcons;
    if (!Array.isArray(s.customIcons)) s.customIcons = [];
    if (!Array.isArray(s.characters)) s.characters = [];
    s.characters.forEach(c => { if (c.memo === undefined) c.memo = ''; });
    if (!Array.isArray(s.boards)) s.boards = [];
    s.boards.forEach(b => {
      b.cells = b.cells || {}; b.rows = b.rows || []; b.cols = b.cols || [];
      b.charMeta = b.charMeta || {}; b.orientation = b.orientation || 'char-col';
      b.headerWidth = Number(b.headerWidth) || 0;
      b.headerHeight = Number(b.headerHeight) || 0;
      b.defaultColWidth = Number(b.defaultColWidth) || 0;
      b.defaultRowHeight = Number(b.defaultRowHeight) || 0;
      b.stretchCols = !!b.stretchCols;
      delete b.widthMode;
      delete b.showGoldSummary;
      if (b.cellColor === undefined) b.cellColor = '';
      normalizeDivider(b, 'headerRowDividerWidth', 'headerRowDividerColor');
      normalizeDivider(b, 'headerColDividerWidth', 'headerColDividerColor');
      Object.values(b.charMeta).forEach(m => normalizeDivider(m));
      b.rows.forEach(r => {
        if (!r) return;
        if ('goldTag' in r) delete r.goldTag;
        normalizeDivider(r);
        cleanupLegacyCellCfg(r.defaultCell);
      });
      b.cols.forEach(c => {
        if (!c) return;
        if ('goldTag' in c) delete c.goldTag;
        normalizeDivider(c);
        cleanupLegacyCellCfg(c.defaultCell);
      });
      Object.values(b.cells).forEach(cell => {
        if (!cell) return;
        if (cell.color && !cell.cellColor) cell.cellColor = cell.color;
        if ('color' in cell) delete cell.color;
        if ('point' in cell) {
          if (cell.point) cell.point = true;
          else delete cell.point;
        }
        cleanupLegacyCellCfg(cell);
      });
    });
    return s;
  };

  App.load = () => {
    try {
      const raw = localStorage.getItem(App.STORAGE_KEY);
      return raw ? App.normalizeState(JSON.parse(raw)) : App.createDefaultState();
    } catch { return App.createDefaultState(); }
  };

  App.save = (opts = {}) => {
    if (!opts.keepTimestamp) App.state.updatedAt = Date.now();
    try {
      localStorage.setItem(App.STORAGE_KEY, JSON.stringify(App.state));
      if (!opts.skipCloud) App.scheduleCloudPush?.();
    } catch {
      App.toast('브라우저 저장 공간이 부족합니다. 업로드 이미지 크기를 줄여주세요.', true);
    }
  };

  App.state = App.load();
  App.activeCounterKey = null;

  /* Theme Applicator */
  App.applyTheme = () => {
    const r = document.documentElement;
    const c = App.state.theme.colors;
    const map = {
      '--bg-main': c.bgMain, '--bg-card': c.bgCard, '--bg-elevated': c.bgElevated,
      '--text-main': c.textMain, '--text-muted': c.textMuted, '--border-color': c.border,
      '--accent': c.accent, '--check-done': c.checkDone,
      '--cell-point': c.cellPoint || '#f472b6',
      '--gold-color': c.gold,
      '--danger': c.danger || '#ef4444',
      '--font-size': `${App.state.theme.fontSize || 13}px`,
      '--cb-size': `${App.state.theme.checkboxSize || 15}px`,
      '--class-icon-size': '24px',
      '--col-icon-size': `${App.state.theme.colIconSize || 24}px`,
      '--row-icon-size': `${App.state.theme.rowIconSize || 24}px`
    };
    Object.entries(map).forEach(([k, v]) => r.style.setProperty(k, v));
    document.body.classList.remove('density-compact', 'density-normal', 'density-comfortable');
    document.body.classList.add(`density-${App.state.theme.density || 'normal'}`);
    document.body.classList.toggle('is-light', !!App.state.theme.isLight);
  };

  App.getCycleById = (id) => App.state.cycles.find(c => c.id === id) || null;
  App.getCellKey = (rId, cId) => `${rId}::${cId}`;

  App.getVisibleCharacters = () => {
    const showFilter = !!App.state.settings.showServerFilter;
    const selSrv = App.state.settings.selectedServer || 'ALL';
    return App.state.characters.filter(c => {
      if (c.hidden) return false;
      if (showFilter && selSrv !== 'ALL' && (c.server || '미지정') !== selSrv) return false;
      return true;
    });
  };

  App.getBoardAxes = (board, opts = {}) => {
    const chars = opts.includeAllChars ? App.state.characters : App.getVisibleCharacters();
    if (board.type === 'roster') {
      if (board.orientation === 'char-col') {
        return {
          rows: board.rows.map(r => ({ ...r, isChar: false })),
          cols: chars.map(c => {
            const m = board.charMeta?.[c.id] || {};
            return {
              id: c.id, label: c.name, char: c, isChar: true,
              color: m.color || '', cellColor: m.cellColor || '', cycleId: m.cycleId || '',
              width: Number(m.width) || 0,
              dividerWidth: Number(m.dividerWidth) || 0, dividerColor: m.dividerColor || ''
            };
          })
        };
      }
      return {
        rows: chars.map(c => {
          const m = board.charMeta?.[c.id] || {};
          return {
            id: c.id, label: c.name, char: c, isChar: true,
            color: m.color || '', cellColor: m.cellColor || '', cycleId: m.cycleId || '',
            height: Number(m.height) || 0,
            dividerWidth: Number(m.dividerWidth) || 0, dividerColor: m.dividerColor || ''
          };
        }),
        cols: board.cols.map(c => ({ ...c, isChar: false }))
      };
    }
    return { rows: board.rows.map(r => ({ ...r, isChar: false })), cols: board.cols.map(c => ({ ...c, isChar: false })) };
  };

  App.getCellTemplate = (board, rowObj, colObj) => {
    const tpl = board.orientation === 'char-col'
      ? (rowObj.defaultCell || colObj.defaultCell)
      : (colObj.defaultCell || rowObj.defaultCell);
    return tpl || { type: 'checkbox', count: 1 };
  };

  App.getResolvedCell = (board, rowObj, colObj) => {
    const key = App.getCellKey(rowObj.id, colObj.id);
    const own = board.cells[key] || {};
    const tpl = App.getCellTemplate(board, rowObj, colObj);
    const type = own.type || tpl.type || 'checkbox';
    const count = Math.max(1, Math.min(20, parseInt(own.count ?? tpl.count ?? 1, 10) || 1));
    const checks = Array.isArray(own.checks) ? own.checks.slice(0, count) : [];
    while (checks.length < count) checks.push(0);
    const restConsumed = Array.isArray(own.restConsumed) ? own.restConsumed.slice(0, count).map(v => Math.max(0, App.parseNum(v, 0))) : [];
    while (restConsumed.length < count) restConsumed.push(0);

    const min = App.parseNum(own.min ?? tpl.min, 0);
    const rawMax = own.max !== undefined ? own.max : tpl.max;
    let max = (rawMax === '' || rawMax === null || rawMax === undefined) ? null
      : (Number.isFinite(Number(rawMax)) ? App.round2(rawMax) : null);
    if (max !== null && max < min) max = min;
    const resetDelta = App.parseNum(own.resetDelta ?? tpl.resetDelta, 0);
    const defaultVal = App.clampCounter(App.parseNum(own.defaultVal ?? tpl.defaultVal, min), min, max);
    const value = App.clampCounter(
      own.value !== undefined && own.value !== '' && Number.isFinite(Number(own.value)) ? Number(own.value) : defaultVal,
      min, max
    );
    const rawStep = App.parseNum(own.step ?? tpl.step, 1);
    const step = rawStep > 0 ? Math.max(0.01, rawStep) : 1;

    const restMax = Math.max(0, App.parseNum(own.restMax !== undefined ? own.restMax : tpl.restMax, 100));
    const rest = Math.max(0, Math.min(restMax, App.parseNum(own.rest, 0)));
    const restGain = Math.max(0, App.parseNum(own.restGain !== undefined ? own.restGain : tpl.restGain, 20));
    const restCost = Math.max(0, App.parseNum(own.restCost !== undefined ? own.restCost : tpl.restCost, 40));

    return {
      key, type, count, checks, restConsumed,
      value, min, max, resetDelta, defaultVal, step,
      showGauge: own.showGauge !== undefined ? !!own.showGauge : !!tpl.showGauge,
      rest, restMax, restGain, restCost,
      showSubText: own.showSubText !== undefined ? !!own.showSubText : !!tpl.showSubText,
      clearSubTextOnReset: own.clearSubTextOnReset !== undefined ? !!own.clearSubTextOnReset : !!tpl.clearSubTextOnReset,
      subText: own.subText ?? '',
      text: own.text ?? '',
      clearOnReset: own.clearOnReset !== undefined ? !!own.clearOnReset : (tpl.clearOnReset !== undefined ? !!tpl.clearOnReset : true),
      point: type !== 'empty' && !!own.point,
      cellColor: own.cellColor || '',
      cycleId: own.cycleId || ''
    };
  };

  App.ensureCellObj = (board, rowId, colId) => {
    const key = App.getCellKey(rowId, colId);
    if (!board.cells[key]) board.cells[key] = {};
    return board.cells[key];
  };

  App.getEffectiveCellColor = (board, row, col, cell) => {
    if (cell?.point) return 'var(--cell-point)';
    return cell?.cellColor || row?.cellColor || row?.color || col?.cellColor || col?.color || board.cellColor || '';
  };

  App.getEffectiveCycleId = (board, row, col, cell) =>
    cell?.cycleId || row?.cycleId || col?.cycleId || board.cycleId || 'none';

  App.resetSingleCell = (board, rowObj, colObj) => {
    const cell = App.getResolvedCell(board, rowObj, colObj);
    if (cell.type === 'rest') {
      const raw = App.ensureCellObj(board, rowObj.id, colObj.id);
      const missed = cell.checks.filter(v => v !== 1).length;
      raw.rest = App.round2(Math.min(cell.restMax, (cell.rest || 0) + missed * cell.restGain));
      raw.checks = Array(cell.count).fill(0);
      raw.restConsumed = Array(cell.count).fill(0);
      if (cell.showSubText && cell.clearSubTextOnReset) delete raw.subText;
      return;
    }
    if (cell.type === 'counter') {
      if (cell.resetDelta !== 0) {
        const raw = App.ensureCellObj(board, rowObj.id, colObj.id);
        raw.value = App.clampCounter(cell.value + cell.resetDelta, cell.min, cell.max);
        if (cell.showSubText && cell.clearSubTextOnReset) delete raw.subText;
      } else if (board.cells[cell.key]) {
        board.cells[cell.key].value = cell.defaultVal;
        if (cell.showSubText && cell.clearSubTextOnReset) delete board.cells[cell.key].subText;
      }
      return;
    }
    const raw = board.cells[cell.key];
    if (!raw) return;
    if (cell.type === 'checkbox') {
      raw.checks = Array(cell.count).fill(0);
      if (cell.showSubText && cell.clearSubTextOnReset) delete raw.subText;
    } else if (cell.type === 'text' && cell.clearOnReset) {
      raw.text = '';
    }
  };

  App.applyResetForCycle = (cycleId, isManual = false) => {
    App.state.boards.forEach(board => {
      const { rows, cols } = App.getBoardAxes(board, { includeAllChars: true });
      rows.forEach(r => cols.forEach(c => {
        const cell = App.getResolvedCell(board, r, c);
        if (App.getEffectiveCycleId(board, r, c, cell) === cycleId) {
          if (cell.type === 'rest' || (cell.type === 'counter' && cell.resetDelta !== 0) || board.cells[cell.key]) {
            App.resetSingleCell(board, r, c);
          }
        }
      }));
    });
    const cyc = App.getCycleById(cycleId);
    if (cyc) cyc.lastAppliedAt = Date.now();
    App.save();
    App.renderAll?.();
    if (isManual) App.toast(`"${cyc?.name || cycleId}" 주기 숙제를 리셋했습니다.`);
  };

  App.checkAutoResets = () => {
    if (App.state.autoResetPaused) return;
    const now = Date.now();
    let triggered = false;
    App.state.cycles.forEach(cyc => {
      if (cyc.type === 'none') return;
      const b = App.getCycleBounds(cyc, now);
      if (b && b.lastResetTs > (cyc.lastAppliedAt || 0)) {
        App.applyResetForCycle(cyc.id, false);
        triggered = true;
      }
    });
    if (triggered) App.toast('리셋 주기가 도래하여 숙제가 자동 초기화되었습니다.');
  };

  /* Shared Modal & Form Helpers */
  App.openModal = ({ title, bodyHtml, footerHtml = '', large = false, onMount = null, onClose = null }) => {
    if (modalOnClose) {
      const prev = modalOnClose;
      modalOnClose = null;
      prev();
    }
    modalOnClose = typeof onClose === 'function' ? onClose : null;
    document.getElementById('modal-title').textContent = title;
    const body = document.getElementById('modal-body');
    const footer = document.getElementById('modal-footer');
    body.innerHTML = bodyHtml;
    footer.innerHTML = footerHtml;
    document.getElementById('modal-box').classList.toggle('modal-lg', !!large);
    document.getElementById('modal-backdrop').classList.add('open');
    if (typeof onMount === 'function') onMount(body, footer);
  };

  App.closeModal = (opts = {}) => {
    const cb = modalOnClose;
    modalOnClose = null;
    document.getElementById('modal-backdrop').classList.remove('open');
    if (!opts.skipOnClose && cb) cb();
  };

  App.buildCycleOptions = (selectedId, includeInherit = true, inheritLabel = '상위 설정 상속') => {
    let html = includeInherit ? `<option value="" ${!selectedId ? 'selected' : ''}>${App.esc(inheritLabel)}</option>` : '';
    App.state.cycles.forEach(c => {
      html += `<option value="${App.esc(c.id)}" ${selectedId === c.id ? 'selected' : ''}>${App.esc(c.name)} (${App.esc(App.describeCycle(c))})</option>`;
    });
    return html;
  };

  App.buildColorField = (id, value, label = '색상 (비우면 기본/상속)') => {
    const swatches = App.QUICK_COLORS.map(hex =>
      `<button type="button" class="swatch-dot" data-swatch-for="${id}" data-hex="${hex}" style="background:${hex};" title="${hex}"></button>`
    ).join('');
    return `
      <div class="field">
        <label>${App.esc(label)}</label>
        <div class="color-picker-row">
          <input type="color" id="${id}_picker" value="${value ? App.esc(value) : '#3b82f6'}" />
          <input type="text" class="input" id="${id}_text" value="${App.esc(value || '')}" placeholder="비우면 기본/상속" />
          <button type="button" class="btn btn-sm" id="${id}_clear">초기화</button>
        </div>
        <div class="swatch-row">${swatches}</div>
      </div>
    `;
  };

  App.bindColorField = (root, id) => {
    const picker = root.querySelector(`#${id}_picker`);
    const text = root.querySelector(`#${id}_text`);
    const clear = root.querySelector(`#${id}_clear`);
    if (!picker || !text) return;
    picker.addEventListener('input', () => { text.value = picker.value; });
    text.addEventListener('input', () => {
      if (/^#[0-9a-fA-F]{6}$/.test(text.value.trim())) picker.value = text.value.trim();
    });
    clear?.addEventListener('click', () => { text.value = ''; });
    root.querySelectorAll(`[data-swatch-for="${id}"]`).forEach(btn => {
      btn.addEventListener('click', () => {
        const hex = btn.dataset.hex;
        picker.value = hex;
        text.value = hex;
      });
    });
  };
})(); // core.js 끝