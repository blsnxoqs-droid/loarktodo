(() => {
  'use strict';

  const App = (window.App = window.App || {});

  App.STORAGE_KEY = 'loark_custom_todo_v2';
  const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
  App.WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

  App.THEME_PRESETS = {
    bynnDark: {
      name: '빈아크 다크', isLight: false,
      colors: { bgMain: '#0f141e', bgCard: '#161d2b', bgElevated: '#1e2738', textMain: '#e6edf7', textMuted: '#8b9bb4', border: '#29354d', accent: '#4c8bf5', checkDone: '#2ecc71', checkMid: '#f59e0b', gold: '#fbbf24' }
    },
    oledBlack: {
      name: '미드나잇 OLED', isLight: false,
      colors: { bgMain: '#050608', bgCard: '#101218', bgElevated: '#181c24', textMain: '#f1f5f9', textMuted: '#94a3b8', border: '#262b36', accent: '#38bdf8', checkDone: '#22c55e', checkMid: '#f97316', gold: '#facc15' }
    },
    mokokoDark: {
      name: '모코코 포레스트', isLight: false,
      colors: { bgMain: '#0d1712', bgCard: '#14241c', bgElevated: '#1b3126', textMain: '#e7f5ec', textMuted: '#8ab39b', border: '#274435', accent: '#4ade80', checkDone: '#84cc16', checkMid: '#eab308', gold: '#fde047' }
    },
    estherGold: {
      name: '에스더 골드', isLight: false,
      colors: { bgMain: '#14110f', bgCard: '#1f1a16', bgElevated: '#2a231d', textMain: '#f5efe6', textMuted: '#b0a08d', border: '#3e342a', accent: '#d99b38', checkDone: '#4ade80', checkMid: '#fb923c', gold: '#ffd166' }
    },
    acrasiaLight: {
      name: '아크라시아 라이트', isLight: true,
      colors: { bgMain: '#f1f5f9', bgCard: '#ffffff', bgElevated: '#f8fafc', textMain: '#1e293b', textMuted: '#64748b', border: '#cbd5e1', accent: '#2563eb', checkDone: '#16a34a', checkMid: '#d97706', gold: '#eab308' }
    },
    lavenderLight: {
      name: '라벤더 소프트', isLight: true,
      colors: { bgMain: '#f5f3ff', bgCard: '#ffffff', bgElevated: '#ede9fe', textMain: '#2e1065', textMuted: '#6d28d9', border: '#ddd6fe', accent: '#7c3aed', checkDone: '#10b981', checkMid: '#f59e0b', gold: '#f59e0b' }
    }
  };

  App.makeBadgeSvg = (abbr, color) =>
    `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect x="1.5" y="1.5" width="29" height="29" rx="7" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="2"/><text x="16" y="20.5" text-anchor="middle" font-size="11.5" font-weight="800" fill="${color}" font-family="sans-serif">${abbr}</text></svg>`;

  const DEFAULT_CLASSES = [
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

  function buildDefaultIcons() {
    const map = {};
    DEFAULT_CLASSES.forEach(([name, abbr, color]) => {
      map[name] = { type: 'svg', value: App.makeBadgeSvg(abbr, color), colorMode: 'original' };
    });
    return map;
  }

  /* Utilities */
  App.uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  App.clone = (obj) => JSON.parse(JSON.stringify(obj));
  App.esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  App.hexToRgba = (hex, alpha) => {
    if (!hex || typeof hex !== 'string') return '';
    const clean = hex.replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    if (full.length !== 6) return '';
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return '';
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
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

  /* State Management */
  App.createDefaultState = () => {
    const now = Date.now();
    return {
      version: 2,
      apiKey: '',
      autoResetPaused: false,
      theme: { preset: 'bynnDark', isLight: false, colors: App.clone(App.THEME_PRESETS.bynnDark.colors), density: 'normal', fontSize: 13 },
      cycles: [
        { id: 'daily', name: '일일 (06시)', type: 'daily', time: '06:00', lastAppliedAt: now },
        { id: 'weekly', name: '주간 (수 06시)', type: 'weekly', time: '06:00', days: [3], lastAppliedAt: now },
        { id: 'none', name: '무기한', type: 'none', time: '06:00', lastAppliedAt: now }
      ],
      classIcons: buildDefaultIcons(),
      characters: [
        { id: 'ch_1', name: '아크라시아전사', className: '슬레이어', itemLevel: '1,680.00', server: '루페온', isGold: true, hidden: false },
        { id: 'ch_2', name: '빛의선율', className: '바드', itemLevel: '1,660.00', server: '루페온', isGold: true, hidden: false },
        { id: 'ch_3', name: '그림자칼날', className: '소울이터', itemLevel: '1,640.00', server: '루페온', isGold: true, hidden: false }
      ],
      boards: [
        {
          id: 'bd_roster_1', title: '원정대 일일 · 주간 숙제', type: 'roster', orientation: 'char-row',
          color: '', cycleId: 'weekly', collapsed: false, charMeta: {}, rows: [],
          cols: [
            { id: 'c_chaos', label: '쿠르잔 전선', color: '', cycleId: 'daily', defaultCell: { type: 'checkbox', count: 1 } },
            { id: 'c_guard', label: '가디언 토벌', color: '', cycleId: 'daily', defaultCell: { type: 'checkbox', count: 1 } },
            { id: 'c_una', label: '에포나', color: '', cycleId: 'daily', defaultCell: { type: 'checkbox', count: 3 } },
            { id: 'c_r1', label: '카제로스 1막', color: '', cycleId: 'weekly', defaultCell: { type: 'checkbox', count: 2 } },
            { id: 'c_r2', label: '카제로스 2막', color: '', cycleId: 'weekly', defaultCell: { type: 'checkbox', count: 2 } },
            { id: 'c_r3', label: '카제로스 3막', color: '', cycleId: 'weekly', defaultCell: { type: 'checkbox', count: 3 } },
            { id: 'c_memo', label: '메모', color: '', cycleId: 'none', defaultCell: { type: 'text', clearOnReset: false } }
          ],
          cells: {}
        },
        {
          id: 'bd_custom_1', title: '원정대 공통 / 자유 커스텀 표', type: 'custom', orientation: 'char-row',
          color: '', cycleId: 'weekly', collapsed: false, charMeta: {},
          rows: [
            { id: 'r_1', label: '필드보스 / 카오스게이트', color: '', cycleId: 'daily' },
            { id: 'r_2', label: '혈석 상점 / 도전 콘텐츠', color: '', cycleId: 'weekly' },
            { id: 'r_3', label: '목표 골드 / 재료 카운트', color: '', cycleId: 'none' }
          ],
          cols: [
            { id: 'cc_1', label: '진행', color: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } },
            { id: 'cc_2', label: '수량', color: '', cycleId: '', defaultCell: { type: 'counter', step: 10, goal: 0 } },
            { id: 'cc_3', label: '비고', color: '', cycleId: '', defaultCell: { type: 'text', clearOnReset: false } }
          ],
          cells: { 'r_1::cc_2': { type: 'empty' }, 'r_3::cc_1': { type: 'empty' }, 'r_3::cc_2': { type: 'counter', value: 0, step: 100, goal: 1000 } }
        }
      ]
    };
  };

  App.normalizeState = (raw) => {
    const def = App.createDefaultState();
    const s = Object.assign({}, def, raw || {});
    s.theme = Object.assign({}, def.theme, raw?.theme || {});
    s.theme.colors = Object.assign({}, def.theme.colors, raw?.theme?.colors || {});
    if (!Array.isArray(s.cycles) || !s.cycles.length) s.cycles = def.cycles;
    if (!s.classIcons || typeof s.classIcons !== 'object') s.classIcons = def.classIcons;
    if (!Array.isArray(s.characters)) s.characters = [];
    if (!Array.isArray(s.boards)) s.boards = [];
    s.boards.forEach(b => {
      b.cells = b.cells || {}; b.rows = b.rows || []; b.cols = b.cols || [];
      b.charMeta = b.charMeta || {}; b.orientation = b.orientation || 'char-row';
    });
    return s;
  };

  App.load = () => {
    try {
      const raw = localStorage.getItem(App.STORAGE_KEY);
      return raw ? App.normalizeState(JSON.parse(raw)) : App.createDefaultState();
    } catch { return App.createDefaultState(); }
  };

  App.save = () => {
    try { localStorage.setItem(App.STORAGE_KEY, JSON.stringify(App.state)); }
    catch { App.toast('브라우저 저장 공간이 부족합니다. 업로드 이미지 크기를 줄여주세요.', true); }
  };

  App.state = App.load();
  App.activeCounterKey = null;

  /* Theme & Inheritance Helpers */
  App.applyTheme = () => {
    const r = document.documentElement;
    const c = App.state.theme.colors;
    const map = {
      '--bg-main': c.bgMain, '--bg-card': c.bgCard, '--bg-elevated': c.bgElevated,
      '--text-main': c.textMain, '--text-muted': c.textMuted, '--border-color': c.border,
      '--accent': c.accent, '--check-done': c.checkDone, '--check-mid': c.checkMid, '--gold-color': c.gold,
      '--font-size': `${App.state.theme.fontSize || 13}px`
    };
    Object.entries(map).forEach(([k, v]) => r.style.setProperty(k, v));
    document.body.classList.remove('density-compact', 'density-normal', 'density-comfortable');
    document.body.classList.add(`density-${App.state.theme.density || 'normal'}`);
    document.body.classList.toggle('is-light', !!App.state.theme.isLight);
  };

  App.getCycleById = (id) => App.state.cycles.find(c => c.id === id) || null;
  App.getCellKey = (rId, cId) => `${rId}::${cId}`;

  App.getBoardAxes = (board) => {
    const chars = App.state.characters.filter(c => !c.hidden);
    if (board.type === 'roster') {
      if (board.orientation === 'char-col') {
        return {
          rows: board.rows.map(r => ({ ...r, isChar: false })),
          cols: chars.map(c => ({ id: c.id, label: c.name, char: c, isChar: true, color: board.charMeta?.[c.id]?.color || '', cycleId: board.charMeta?.[c.id]?.cycleId || '' }))
        };
      }
      return {
        rows: chars.map(c => ({ id: c.id, label: c.name, char: c, isChar: true, color: board.charMeta?.[c.id]?.color || '', cycleId: board.charMeta?.[c.id]?.cycleId || '' })),
        cols: board.cols.map(c => ({ ...c, isChar: false }))
      };
    }
    return { rows: board.rows.map(r => ({ ...r, isChar: false })), cols: board.cols.map(c => ({ ...c, isChar: false })) };
  };

  App.getResolvedCell = (board, rowObj, colObj) => {
    const key = App.getCellKey(rowObj.id, colObj.id);
    const own = board.cells[key] || {};
    const tpl = colObj.defaultCell || rowObj.defaultCell || { type: 'checkbox', count: 1 };
    const type = own.type || tpl.type || 'checkbox';
    const count = Math.max(1, Math.min(6, parseInt(own.count ?? tpl.count ?? 1, 10) || 1));
    const checks = Array.isArray(own.checks) ? own.checks.slice(0, count) : [];
    while (checks.length < count) checks.push(0);
    return {
      key, type, count, checks,
      value: Number.isFinite(Number(own.value)) ? Number(own.value) : 0,
      step: Math.max(1, parseInt(own.step ?? tpl.step ?? 1, 10) || 1),
      goal: Math.max(0, parseInt(own.goal ?? tpl.goal ?? 0, 10) || 0),
      text: own.text ?? '',
      clearOnReset: own.clearOnReset !== undefined ? !!own.clearOnReset : (tpl.clearOnReset !== undefined ? !!tpl.clearOnReset : true),
      color: own.color || '',
      cycleId: own.cycleId || ''
    };
  };

  App.ensureCellObj = (board, rowId, colId) => {
    const key = App.getCellKey(rowId, colId);
    if (!board.cells[key]) board.cells[key] = {};
    return board.cells[key];
  };

  // 상속 우선순위: 셀 → 행 → 열 → 표
  App.getEffectiveColor = (board, row, col, cell) => cell?.color || row?.color || col?.color || board.color || '';
  App.getEffectiveCycleId = (board, row, col, cell) => cell?.cycleId || row?.cycleId || col?.cycleId || board.cycleId || 'none';

  App.resetSingleCell = (board, rowObj, colObj) => {
    const cell = App.getResolvedCell(board, rowObj, colObj);
    const raw = board.cells[cell.key];
    if (!raw) return;
    if (cell.type === 'checkbox') raw.checks = Array(cell.count).fill(0);
    else if (cell.type === 'counter') raw.value = 0;
    else if (cell.type === 'text' && cell.clearOnReset) raw.text = '';
  };

  App.applyResetForCycle = (cycleId, isManual = false) => {
    App.state.boards.forEach(board => {
      const { rows, cols } = App.getBoardAxes(board);
      rows.forEach(r => cols.forEach(c => {
        const cell = App.getResolvedCell(board, r, c);
        if (App.getEffectiveCycleId(board, r, c, cell) === cycleId && board.cells[cell.key]) {
          App.resetSingleCell(board, r, c);
        }
      }));
    });
    const cyc = App.getCycleById(cycleId);
    if (cyc) cyc.lastAppliedAt = Date.now();
    App.save();
    App.renderBoards?.();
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
  App.openModal = ({ title, bodyHtml, footerHtml = '', large = false, onMount = null }) => {
    document.getElementById('modal-title').textContent = title;
    const body = document.getElementById('modal-body');
    const footer = document.getElementById('modal-footer');
    body.innerHTML = bodyHtml;
    footer.innerHTML = footerHtml;
    document.getElementById('modal-box').classList.toggle('modal-lg', !!large);
    document.getElementById('modal-backdrop').classList.add('open');
    if (typeof onMount === 'function') onMount(body, footer);
  };

  App.closeModal = () => document.getElementById('modal-backdrop').classList.remove('open');

  App.buildCycleOptions = (selectedId, includeInherit = true, inheritLabel = '상위 설정 상속') => {
    let html = includeInherit ? `<option value="" ${!selectedId ? 'selected' : ''}>${App.esc(inheritLabel)}</option>` : '';
    App.state.cycles.forEach(c => {
      html += `<option value="${App.esc(c.id)}" ${selectedId === c.id ? 'selected' : ''}>${App.esc(c.name)} (${App.esc(App.describeCycle(c))})</option>`;
    });
    return html;
  };

  App.buildColorField = (id, value, label = '배경 강조 색상 (비워두면 상속)') => `
    <div class="field">
      <label>${App.esc(label)}</label>
      <div class="color-picker-row">
        <input type="color" id="${id}_picker" value="${value ? App.esc(value) : '#4c8bf5'}" />
        <input type="text" class="input" id="${id}_text" value="${App.esc(value || '')}" placeholder="예: #3b82f6 (비우면 상속)" />
        <button type="button" class="btn btn-sm" id="${id}_clear">초기화</button>
      </div>
    </div>
  `;

  App.bindColorField = (root, id) => {
    const picker = root.querySelector(`#${id}_picker`);
    const text = root.querySelector(`#${id}_text`);
    const clear = root.querySelector(`#${id}_clear`);
    if (!picker || !text) return;
    picker.addEventListener('input', () => { text.value = picker.value; });
    text.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(text.value.trim())) picker.value = text.value.trim(); });
    clear?.addEventListener('click', () => { text.value = ''; });
  };
})();