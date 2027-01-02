(() => {
  'use strict';

  const App = window.App;
  let hoveredTarget = null;
  let bootReady = false;

  const CELL_TYPE_CFG_KEYS = [
    'type', 'count',
    'step', 'min', 'max', 'resetDelta', 'defaultVal', 'showGauge',
    'restMax', 'restGain', 'restCost',
    'showSubText', 'clearSubTextOnReset',
    'clearOnReset'
  ];

  const CELL_CONFIG_KEYS = [...CELL_TYPE_CFG_KEYS, 'point', 'cellColor', 'cycleId'];

  function setOrInherit(obj, key, val, inheritedVal) {
    if (val === inheritedVal) delete obj[key];
    else obj[key] = val;
  }

  function flashEl(el) {
    if (!el) return;
    el.style.outline = '2px solid var(--accent)';
    el.style.outlineOffset = '-2px';
    setTimeout(() => { el.style.outline = ''; el.style.outlineOffset = ''; }, 320);
  }

  function flashCell(boardId, rowId, colId) {
    flashEl(document.querySelector(
      `td.todo-cell[data-board-id="${CSS.escape(boardId)}"][data-row-id="${CSS.escape(rowId)}"][data-col-id="${CSS.escape(colId)}"]`
    ));
  }

  function flashHeader(boardId, axis, id) {
    const attr = axis === 'row' ? 'data-row-id' : 'data-col-id';
    flashEl(document.querySelector(
      `th[data-ctx="${axis}"][data-board-id="${CSS.escape(boardId)}"][${attr}="${CSS.escape(id)}"]`
    ));
  }

  function pickCellConfig(rawCell) {
    if (!rawCell) return null;
    const out = {};
    CELL_CONFIG_KEYS.forEach(k => {
      if (rawCell[k] !== undefined) out[k] = rawCell[k];
    });
    return Object.keys(out).length ? out : null;
  }

  function applyCheckValueToCell(board, r, c, nextVal) {
    const cell = App.getResolvedCell(board, r, c);
    const raw = App.ensureCellObj(board, r.id, c.id);

    if (cell.type === 'rest') {
      const checks = cell.checks.slice();
      const consumed = cell.restConsumed.slice();
      let restVal = App.round2(cell.rest || 0);

      for (let i = 0; i < cell.count; i++) {
        const cur = checks[i] || 0;
        if (cur !== 1 && nextVal === 1) {
          if (cell.restCost > 0 && restVal >= cell.restCost) {
            restVal = App.round2(restVal - cell.restCost);
            consumed[i] = cell.restCost;
          } else {
            consumed[i] = 0;
          }
        } else if (cur === 1 && nextVal !== 1) {
          if (consumed[i] > 0) {
            restVal = App.round2(Math.min(cell.restMax, restVal + consumed[i]));
            consumed[i] = 0;
          }
        }
        checks[i] = nextVal;
      }
      raw.checks = checks;
      raw.rest = restVal;
      raw.restConsumed = consumed;
      return;
    }

    raw.checks = Array(cell.count).fill(nextVal);
  }

  function setCellCheckState(boardId, rowId, colId, nextVal) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;
    applyCheckValueToCell(board, r, c, nextVal);
    App.save();
    App.renderAll();
  }

  /* ===== Cell Point Toggle (Reset-Persistent Highlight) ===== */
  function toggleCellPoint(boardId, rowId, colId) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;
    const res = App.getResolvedCell(board, r, c);
    if (res.type === 'empty') return;

    const key = App.getCellKey(rowId, colId);
    const obj = App.ensureCellObj(board, rowId, colId);
    if (obj.point) delete obj.point;
    else obj.point = true;
    if (Object.keys(obj).length === 0) delete board.cells[key];

    App.save();
    App.refreshCell(boardId, rowId, colId);
  }

  function bulkTogglePoint(boardId, scope, targetId) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const targetRows = scope === 'row' ? rows.filter(r => r.id === targetId) : rows;
    const targetCols = scope === 'col' ? cols.filter(c => c.id === targetId) : cols;

    const targets = [];
    targetRows.forEach(r => targetCols.forEach(c => {
      const cell = App.getResolvedCell(board, r, c);
      if (cell.type !== 'empty') targets.push({ r, c, cell });
    }));

    if (!targets.length) return App.toast('포인트를 표시할 셀이 없습니다.', true);

    const turnOn = !targets.every(({ cell }) => cell.point);
    targets.forEach(({ r, c }) => {
      const key = App.getCellKey(r.id, c.id);
      if (turnOn) {
        App.ensureCellObj(board, r.id, c.id).point = true;
      } else if (board.cells[key]) {
        delete board.cells[key].point;
        if (Object.keys(board.cells[key]).length === 0) delete board.cells[key];
      }
    });

    App.save();
    App.renderBoards();
  }

  /* ===== Cell Copy / Paste ===== */
  function copyCell(boardId, rowId, colId) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;

    const raw = board.cells[App.getCellKey(rowId, colId)] || {};
    const res = App.getResolvedCell(board, r, c);

    App.copiedCell = {
      sourceLabel: `${r.label} × ${c.label}`,
      config: {
        type: res.type,
        count: res.count,
        step: res.step,
        min: res.min,
        max: res.max,
        resetDelta: res.resetDelta,
        defaultVal: res.defaultVal,
        showGauge: res.showGauge,
        restMax: res.restMax,
        restGain: res.restGain,
        restCost: res.restCost,
        showSubText: res.showSubText,
        clearSubTextOnReset: res.clearSubTextOnReset,
        clearOnReset: res.clearOnReset,
        point: res.point,
        cellColor: raw.cellColor || '',
        cycleId: raw.cycleId || ''
      },
      data: {
        checks: res.checks.slice(),
        value: res.value,
        rest: res.rest,
        restConsumed: res.restConsumed.slice(),
        subText: res.subText,
        text: res.text
      }
    };

    flashCell(boardId, rowId, colId);
    App.toast(`📋 칸을 복사했습니다 (${r.label} × ${c.label})`);
  }

  function applyCopiedToCell(board, rowId, colId, configOnly = false) {
    const snap = App.copiedCell;
    if (!snap) return;
    const key = App.getCellKey(rowId, colId);
    const obj = App.ensureCellObj(board, rowId, colId);
    const cfg = snap.config;

    const { rows, cols } = App.getBoardAxes(board, { includeAllChars: true });
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    const tpl = (r && c) ? App.getCellTemplate(board, r, c) : { type: 'checkbox', count: 1 };
    const baseType = tpl.type || 'checkbox';
    const sameAsTpl = cfg.type === baseType;

    CELL_TYPE_CFG_KEYS.forEach(k => delete obj[k]);
    if (!sameAsTpl) obj.type = cfg.type;
    if (cfg.type !== 'empty' && cfg.point) obj.point = true; else delete obj.point;
    if (cfg.cellColor) obj.cellColor = cfg.cellColor; else delete obj.cellColor;
    if (cfg.cycleId) obj.cycleId = cfg.cycleId; else delete obj.cycleId;

    if (cfg.type === 'checkbox') {
      if (sameAsTpl) {
        setOrInherit(obj, 'count', cfg.count, Math.max(1, Math.min(20, parseInt(tpl.count ?? 1, 10) || 1)));
        setOrInherit(obj, 'showSubText', !!cfg.showSubText, !!tpl.showSubText);
        setOrInherit(obj, 'clearSubTextOnReset', !!cfg.clearSubTextOnReset, !!tpl.clearSubTextOnReset);
      } else {
        obj.count = cfg.count;
        obj.showSubText = !!cfg.showSubText;
        obj.clearSubTextOnReset = !!cfg.clearSubTextOnReset;
      }
      if (!configOnly) {
        obj.checks = snap.data.checks.slice();
        if (snap.data.subText) obj.subText = snap.data.subText; else delete obj.subText;
      }
    } else if (cfg.type === 'rest') {
      if (sameAsTpl) {
        setOrInherit(obj, 'count', cfg.count, Math.max(1, Math.min(20, parseInt(tpl.count ?? 1, 10) || 1)));
        setOrInherit(obj, 'restMax', cfg.restMax, Math.max(0, App.parseNum(tpl.restMax, 100)));
        setOrInherit(obj, 'restGain', cfg.restGain, Math.max(0, App.parseNum(tpl.restGain, 20)));
        setOrInherit(obj, 'restCost', cfg.restCost, Math.max(0, App.parseNum(tpl.restCost, 40)));
        setOrInherit(obj, 'showSubText', !!cfg.showSubText, !!tpl.showSubText);
        setOrInherit(obj, 'clearSubTextOnReset', !!cfg.clearSubTextOnReset, !!tpl.clearSubTextOnReset);
      } else {
        obj.count = cfg.count;
        obj.restMax = cfg.restMax;
        obj.restGain = cfg.restGain;
        obj.restCost = cfg.restCost;
        obj.showSubText = !!cfg.showSubText;
        obj.clearSubTextOnReset = !!cfg.clearSubTextOnReset;
      }
      if (!configOnly) {
        obj.checks = snap.data.checks.slice();
        obj.rest = App.round2(Math.max(0, Math.min(cfg.restMax, App.parseNum(snap.data.rest, 0))));
        obj.restConsumed = snap.data.restConsumed.slice();
        if (snap.data.subText) obj.subText = snap.data.subText; else delete obj.subText;
      }
    } else if (cfg.type === 'counter') {
      if (sameAsTpl) {
        const tplMin = App.parseNum(tpl.min, 0);
        const rawTplMax = tpl.max;
        let tplMax = (rawTplMax === '' || rawTplMax === null || rawTplMax === undefined) ? null
          : (Number.isFinite(Number(rawTplMax)) ? App.round2(rawTplMax) : null);
        if (tplMax !== null && tplMax < tplMin) tplMax = tplMin;
        const tplDelta = App.parseNum(tpl.resetDelta, 0);
        const tplDef = App.clampCounter(App.parseNum(tpl.defaultVal, tplMin), tplMin, tplMax);
        const rawTplStep = App.parseNum(tpl.step, 1);
        const tplStep = rawTplStep > 0 ? Math.max(0.01, rawTplStep) : 1;

        setOrInherit(obj, 'min', cfg.min, tplMin);
        setOrInherit(obj, 'max', cfg.max, tplMax);
        setOrInherit(obj, 'resetDelta', cfg.resetDelta, tplDelta);
        setOrInherit(obj, 'defaultVal', cfg.defaultVal, tplDef);
        setOrInherit(obj, 'step', cfg.step, tplStep);
        setOrInherit(obj, 'showGauge', !!cfg.showGauge, !!tpl.showGauge);
        setOrInherit(obj, 'showSubText', !!cfg.showSubText, !!tpl.showSubText);
        setOrInherit(obj, 'clearSubTextOnReset', !!cfg.clearSubTextOnReset, !!tpl.clearSubTextOnReset);
      } else {
        obj.min = cfg.min;
        obj.max = cfg.max;
        obj.resetDelta = cfg.resetDelta;
        obj.defaultVal = cfg.defaultVal;
        obj.step = cfg.step;
        obj.showGauge = !!cfg.showGauge;
        obj.showSubText = !!cfg.showSubText;
        obj.clearSubTextOnReset = !!cfg.clearSubTextOnReset;
      }
      if (!configOnly) {
        const val = App.clampCounter(snap.data.value, cfg.min, cfg.max);
        setOrInherit(obj, 'value', val, cfg.defaultVal);
        if (snap.data.subText) obj.subText = snap.data.subText; else delete obj.subText;
      }
    } else if (cfg.type === 'text') {
      if (sameAsTpl) setOrInherit(obj, 'clearOnReset', !!cfg.clearOnReset, tpl.clearOnReset !== false);
      else obj.clearOnReset = !!cfg.clearOnReset;
      delete obj.subText;
      if (!configOnly) {
        if (snap.data.text) obj.text = snap.data.text; else delete obj.text;
      }
    } else {
      delete obj.subText;
    }

    if (Object.keys(obj).length === 0) delete board.cells[key];
  }

  function pasteCell(boardId, rowId, colId, configOnly = false) {
    if (!App.copiedCell) return App.toast('먼저 복사할 칸을 선택해 주세요.', true);
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    applyCopiedToCell(board, rowId, colId, configOnly);
    App.save();
    if (App.state.settings.dimCompleted || App.state.settings.hideCompleted) {
      App.renderBoards();
    } else {
      App.refreshCell(boardId, rowId, colId);
    }
    flashCell(boardId, rowId, colId);
    App.toast(configOnly ? '📥 칸 설정만 붙여넣었습니다.' : '📥 칸을 붙여넣었습니다.');
  }

  function pasteCellToAxis(boardId, scope, targetId, configOnly = true) {
    if (!App.copiedCell) return App.toast('먼저 복사할 칸을 선택해 주세요.', true);
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const targetRows = scope === 'row' ? rows.filter(r => r.id === targetId) : rows;
    const targetCols = scope === 'col' ? cols.filter(c => c.id === targetId) : cols;

    let count = 0;
    targetRows.forEach(r => targetCols.forEach(c => {
      applyCopiedToCell(board, r.id, c.id, configOnly);
      count++;
    }));

    if (!count) return;
    App.save();
    App.renderAll();
    App.toast(`📥 ${count}개 칸에 복사한 ${configOnly ? '설정을' : '내용을'} 일괄 붙여넣었습니다.`);
  }

  /* ===== Row / Col Header (Axis) Copy / Paste / Duplicate ===== */
  function copyAxis(boardId, axis, itemId) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const axes = App.getBoardAxes(board, { includeAllChars: true });
    const list = axis === 'row' ? axes.rows : axes.cols;
    const otherList = axis === 'row' ? axes.cols : axes.rows;
    const item = list.find(x => x.id === itemId);
    if (!item) return;

    let meta;
    if (item.isChar) {
      const m = board.charMeta?.[itemId] || {};
      meta = {
        label: '',
        icon: '',
        iconMode: 'original',
        color: m.color || '',
        cellColor: m.cellColor || '',
        cycleId: m.cycleId || '',
        size: axis === 'row' ? (Number(m.height) || 0) : (Number(m.width) || 0),
        defaultCell: null
      };
    } else {
      const rawArr = axis === 'row' ? board.rows : board.cols;
      const raw = rawArr.find(x => x.id === itemId);
      if (!raw) return;
      meta = {
        label: raw.label || '',
        icon: raw.icon || '',
        iconMode: raw.iconMode || 'original',
        color: raw.color || '',
        cellColor: raw.cellColor || '',
        cycleId: raw.cycleId || '',
        size: axis === 'row' ? (Number(raw.height) || 0) : (Number(raw.width) || 0),
        defaultCell: raw.defaultCell ? App.clone(raw.defaultCell) : null
      };
    }

    const cellsByOtherId = {};
    const cellsList = [];
    otherList.forEach(other => {
      const rId = axis === 'row' ? itemId : other.id;
      const cId = axis === 'row' ? other.id : itemId;
      const rawCell = board.cells[App.getCellKey(rId, cId)];
      const cloned = rawCell ? App.clone(rawCell) : null;
      cellsByOtherId[other.id] = cloned;
      cellsList.push({ otherId: other.id, isChar: !!other.isChar, raw: cloned });
    });

    App.copiedAxis = {
      sourceBoardId: boardId,
      sourceAxis: axis,
      isChar: !!item.isChar,
      sourceLabel: item.label,
      meta,
      cellsByOtherId,
      cellsList
    };

    flashHeader(boardId, axis, itemId);
    App.toast(`📋 ${axis === 'row' ? '행' : '열'}을 복사했습니다 (${item.label})`);
  }

  function applyAxisCellsFromSnap(board, axis, targetId, snap, configOnly = false) {
    const axes = App.getBoardAxes(board, { includeAllChars: true });
    const otherList = axis === 'row' ? axes.cols : axes.rows;

    otherList.forEach((other, idx) => {
      let srcRaw = null;
      if (Object.prototype.hasOwnProperty.call(snap.cellsByOtherId, other.id)) {
        srcRaw = snap.cellsByOtherId[other.id];
      } else if (!other.isChar && idx < snap.cellsList.length) {
        srcRaw = snap.cellsList[idx].raw;
      }

      const rId = axis === 'row' ? targetId : other.id;
      const cId = axis === 'row' ? other.id : targetId;
      const key = App.getCellKey(rId, cId);

      if (!configOnly) {
        if (srcRaw && Object.keys(srcRaw).length) board.cells[key] = App.clone(srcRaw);
        else delete board.cells[key];
      } else {
        const cur = board.cells[key] ? App.clone(board.cells[key]) : {};
        CELL_CONFIG_KEYS.forEach(k => delete cur[k]);
        const cfg = pickCellConfig(srcRaw);
        if (cfg) Object.assign(cur, cfg);
        if (Object.keys(cur).length) board.cells[key] = cur;
        else delete board.cells[key];
      }
    });
  }

  function pasteAxis(boardId, axis, targetId, configOnly = false) {
    const snap = App.copiedAxis;
    if (!snap) return App.toast('먼저 복사할 행/열 제목칸을 선택해 주세요.', true);
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    const isCharAxis = board.type === 'roster' &&
      ((axis === 'row' && board.orientation === 'char-row') || (axis === 'col' && board.orientation === 'char-col'));

    if (isCharAxis) {
      const nextMeta = Object.assign({}, board.charMeta[targetId] || {}, {
        color: snap.meta.color,
        cellColor: snap.meta.cellColor,
        cycleId: snap.meta.cycleId
      });
      if (axis === 'row') nextMeta.height = snap.meta.size;
      else nextMeta.width = snap.meta.size;
      board.charMeta[targetId] = nextMeta;
    } else {
      const rawArr = axis === 'row' ? board.rows : board.cols;
      const target = rawArr.find(x => x.id === targetId);
      if (!target) return;

      if (!snap.isChar) {
        if (snap.meta.label) target.label = snap.meta.label;
        target.icon = snap.meta.icon || '';
        target.iconMode = snap.meta.iconMode || 'original';
      }
      target.color = snap.meta.color;
      target.cellColor = snap.meta.cellColor;
      target.cycleId = snap.meta.cycleId;
      if (axis === 'row') target.height = snap.meta.size;
      else target.width = snap.meta.size;

      const isTaskAxis = (board.orientation === 'char-col') ? (axis === 'row') : (axis === 'col');
      if (isTaskAxis) {
        if (snap.meta.defaultCell) target.defaultCell = App.clone(snap.meta.defaultCell);
        else delete target.defaultCell;
      }
    }

    applyAxisCellsFromSnap(board, axis, targetId, snap, configOnly);
    App.save();
    App.renderAll();
    flashHeader(boardId, axis, targetId);
    App.toast(configOnly
      ? `📥 ${axis === 'row' ? '행' : '열'} 제목·설정만 붙여넣었습니다.`
      : `📥 ${axis === 'row' ? '행' : '열'}을 붙여넣었습니다.`);
  }

  function duplicateAxis(boardId, axis, itemId) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const isCharAxis = board.type === 'roster' &&
      ((axis === 'row' && board.orientation === 'char-row') || (axis === 'col' && board.orientation === 'char-col'));
    if (isCharAxis) return App.toast('캐릭터 줄은 원정대 설정에서 관리됩니다.', true);

    const rawArr = axis === 'row' ? board.rows : board.cols;
    const idx = rawArr.findIndex(x => x.id === itemId);
    if (idx < 0) return;

    const orig = rawArr[idx];
    const copy = App.clone(orig);
    copy.id = App.uid(axis === 'row' ? 'r' : 'c');
    copy.label = `${orig.label} (복사)`;
    delete copy.dividerWidth;
    delete copy.dividerColor;
    rawArr.splice(idx + 1, 0, copy);

    const axes = App.getBoardAxes(board, { includeAllChars: true });
    const otherList = axis === 'row' ? axes.cols : axes.rows;
    otherList.forEach(other => {
      const srcKey = axis === 'row' ? App.getCellKey(orig.id, other.id) : App.getCellKey(other.id, orig.id);
      const dstKey = axis === 'row' ? App.getCellKey(copy.id, other.id) : App.getCellKey(other.id, copy.id);
      const cfg = pickCellConfig(board.cells[srcKey]);
      if (cfg) board.cells[dstKey] = cfg;
    });

    App.save();
    App.renderAll();
    flashHeader(boardId, axis, copy.id);
    App.toast(`➕ "${copy.label}" ${axis === 'row' ? '행' : '열'}을 복제 추가했습니다.`);
  }

  function appendCopiedAxisToBoard(boardId, targetAxis = null) {
    const snap = App.copiedAxis;
    if (!snap) return App.toast('먼저 복사할 행/열 제목칸에서 Ctrl+좌클릭 또는 Ctrl+C를 눌러주세요.', true);
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    const axis = targetAxis || (
      board.type === 'roster'
        ? (board.orientation === 'char-col' ? 'row' : 'col')
        : snap.sourceAxis
    );
    const rawArr = axis === 'row' ? board.rows : board.cols;
    const isTaskAxis = (board.orientation === 'char-col') ? (axis === 'row') : (axis === 'col');

    const newItem = {
      id: App.uid(axis === 'row' ? 'r' : 'c'),
      label: snap.meta.label || snap.sourceLabel || '복사된 항목',
      icon: snap.meta.icon || '',
      iconMode: snap.meta.iconMode || 'original',
      color: snap.meta.color || '',
      cellColor: snap.meta.cellColor || '',
      cycleId: snap.meta.cycleId || ''
    };
    if (axis === 'row') newItem.height = snap.meta.size || 0;
    else newItem.width = snap.meta.size || 0;
    if (isTaskAxis) {
      newItem.defaultCell = snap.meta.defaultCell ? App.clone(snap.meta.defaultCell) : { type: 'checkbox', count: 1 };
    }

    rawArr.push(newItem);
    applyAxisCellsFromSnap(board, axis, newItem.id, snap, true);
    App.save();
    App.renderAll();
    flashHeader(boardId, axis, newItem.id);
    App.toast(`➕ 복사한 "${newItem.label}"을(를) 새 ${axis === 'row' ? '행' : '열'}으로 추가했습니다.`);
  }

  /* ===== Check & Counter Mutations ===== */
  function afterCheckMutation(board, rowId, colId) {
    App.save();
    if (App.state.settings.dimCompleted || App.state.settings.hideCompleted) {
      App.renderBoards();
    } else {
      App.refreshCell(board.id, rowId, colId);
    }
  }

  function toggleCheckbox(boardId, rowId, colId, idx, mode = 'done') {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;

    const resolved = App.getResolvedCell(board, r, c);
    const raw = App.ensureCellObj(board, rowId, colId);
    const checks = resolved.checks.slice();
    const cur = checks[idx] || 0;

    if (resolved.type === 'rest') {
      const consumed = resolved.restConsumed.slice();
      let restVal = App.round2(resolved.rest || 0);

      const setOne = (i, nextVal) => {
        const prev = checks[i] || 0;
        if (prev !== 1 && nextVal === 1) {
          if (resolved.restCost > 0 && restVal >= resolved.restCost) {
            restVal = App.round2(restVal - resolved.restCost);
            consumed[i] = resolved.restCost;
          } else {
            consumed[i] = 0;
          }
        } else if (prev === 1 && nextVal !== 1) {
          if (consumed[i] > 0) {
            restVal = App.round2(Math.min(resolved.restMax, restVal + consumed[i]));
            consumed[i] = 0;
          }
        }
        checks[i] = nextVal;
      };

      if (mode === 'done' && App.state.settings.cascadeGates && resolved.count > 1) {
        if (cur !== 1) {
          for (let i = 0; i <= idx; i++) setOne(i, 1);
        } else {
          for (let i = idx; i < resolved.count; i++) setOne(i, 0);
        }
      } else {
        const next = mode === 'skip'
          ? (cur === 3 ? 0 : 3)
          : mode === 'mid'
          ? (cur === 2 ? 0 : 2)
          : (cur === 1 ? 0 : 1);
        setOne(idx, next);
      }

      raw.checks = checks;
      raw.rest = restVal;
      raw.restConsumed = consumed;
      afterCheckMutation(board, rowId, colId);
      return;
    }

    if (mode === 'done' && App.state.settings.cascadeGates && resolved.count > 1) {
      if (cur !== 1) {
        for (let i = 0; i <= idx; i++) checks[i] = 1;
      } else {
        for (let i = idx; i < resolved.count; i++) checks[i] = 0;
      }
    } else if (mode === 'skip') {
      checks[idx] = cur === 3 ? 0 : 3;
    } else if (mode === 'mid') {
      checks[idx] = cur === 2 ? 0 : 2;
    } else {
      checks[idx] = cur === 1 ? 0 : 1;
    }

    raw.checks = checks;
    afterCheckMutation(board, rowId, colId);
  }

  function toggleWholeCellChecks(boardId, rowId, colId, targetState) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;
    const cell = App.getResolvedCell(board, r, c);
    if (cell.type !== 'checkbox' && cell.type !== 'rest') return;
    const nextVal = cell.checks.every(v => v === targetState) ? 0 : targetState;
    applyCheckValueToCell(board, r, c, nextVal);
    afterCheckMutation(board, rowId, colId);
  }

  function bulkSetCheckboxes(boardId, scope, targetId, mode) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const targetRows = scope === 'row' ? rows.filter(r => r.id === targetId) : rows;
    const targetCols = scope === 'col' ? cols.filter(c => c.id === targetId) : cols;

    const targets = [];
    targetRows.forEach(r => targetCols.forEach(c => {
      const cell = App.getResolvedCell(board, r, c);
      if (cell.type === 'checkbox' || cell.type === 'rest') targets.push({ r, c, cell });
    }));

    if (!targets.length) return App.toast('해당 영역에 체크박스 셀이 없습니다.', true);

    let nextVal = mode;
    if (mode === 'toggle') {
      nextVal = targets.every(({ cell }) => cell.checks.every(v => v === 1)) ? 0 : 1;
    } else if (mode === 'toggle-mid') {
      nextVal = targets.every(({ cell }) => cell.checks.every(v => v === 2)) ? 0 : 2;
    } else if (mode === 'toggle-skip') {
      nextVal = targets.every(({ cell }) => cell.checks.every(v => v === 3)) ? 0 : 3;
    }

    targets.forEach(({ r, c }) => applyCheckValueToCell(board, r, c, nextVal));

    App.save();
    App.renderBoards();
  }

  function stepCounter(boardId, rowId, colId, delta) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;

    const resolved = App.getResolvedCell(board, r, c);
    const next = App.clampCounter(App.round2(resolved.value + delta), resolved.min, resolved.max);
    if (next === resolved.value) return;

    const raw = App.ensureCellObj(board, rowId, colId);
    raw.value = next;
    App.save();
    App.refreshCell(boardId, rowId, colId);
  }

  function setActiveCounter(newKey) {
    const prevKey = App.activeCounterKey;
    if (prevKey === newKey) return;
    App.activeCounterKey = newKey;
    if (prevKey) { const [b, r, c] = prevKey.split('|'); App.refreshCell(b, r, c); }
    if (newKey) { const [b, r, c] = newKey.split('|'); App.refreshCell(b, r, c); }
  }

  function editCharMemo(charId) {
    const ch = App.state.characters.find(c => c.id === charId);
    if (!ch) return;
    const next = prompt(`${ch.name} 캐릭터 메모 (비우면 삭제):`, ch.memo || '');
    if (next === null) return;
    ch.memo = next.trim();
    App.save();
    App.renderBoards();
  }

  /* Expose helpers for modals */
  App.copyCell = copyCell;
  App.pasteCell = pasteCell;
  App.pasteCellToAxis = pasteCellToAxis;
  App.copyAxis = copyAxis;
  App.pasteAxis = pasteAxis;
  App.duplicateAxis = duplicateAxis;
  App.appendCopiedAxisToBoard = appendCopiedAxisToBoard;
  App.bulkSetCheckboxes = bulkSetCheckboxes;
  App.setCellCheckState = setCellCheckState;
  App.toggleCellPoint = toggleCellPoint;
  App.bulkTogglePoint = bulkTogglePoint;

  /* Track Hovered Cell or Row/Col Header for Ctrl+C / Ctrl+V */
  document.addEventListener('mouseover', (e) => {
    const td = e.target.closest('td.todo-cell');
    if (td) {
      hoveredTarget = { kind: 'cell', boardId: td.dataset.boardId, rowId: td.dataset.rowId, colId: td.dataset.colId };
      return;
    }
    const th = e.target.closest('th[data-ctx="row"], th[data-ctx="col"]');
    if (th) {
      const kind = th.dataset.ctx;
      hoveredTarget = { kind, boardId: th.dataset.boardId, id: kind === 'row' ? th.dataset.rowId : th.dataset.colId };
      return;
    }
    hoveredTarget = null;
  });
  document.documentElement.addEventListener('mouseleave', () => { hoveredTarget = null; });

  /* Prevent unwanted text selection or drag start on Ctrl / Alt / Shift + Left-Click */
  document.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (document.getElementById('modal-backdrop')?.classList.contains('open')) return;
    if (e.target.closest('.col-resizer, .row-resizer')) return;

    if (e.ctrlKey || e.metaKey) {
      if (e.target.closest('td.todo-cell, th[data-ctx="row"], th[data-ctx="col"]')) {
        e.preventDefault();
      }
      return;
    }
    if (e.altKey && !e.target.closest('button, .char-memo-tag')) {
      if (e.target.closest('th[data-ctx="row"], th[data-ctx="col"]')) {
        e.preventDefault();
      }
      return;
    }
    if (e.shiftKey) {
      const inp = e.target.closest('input');
      if (inp && document.activeElement === inp) return;
      if (e.target.closest('td.todo-cell')) {
        e.preventDefault();
      } else if (!e.target.closest('button, .char-memo-tag') && e.target.closest('th[data-ctx="row"], th[data-ctx="col"]')) {
        e.preventDefault();
      }
    }
  });

  /* Global Click Delegation */
  document.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') { App.closeModal(); return; }

    const modalOpen = document.getElementById('modal-backdrop')?.classList.contains('open');

    // Ctrl+좌클릭: 칸 또는 행/열 제목칸 복사
    if ((e.ctrlKey || e.metaKey) && !modalOpen) {
      if (!e.target.closest('.col-resizer, .row-resizer')) {
        const td = e.target.closest('td.todo-cell');
        if (td) {
          e.preventDefault();
          copyCell(td.dataset.boardId, td.dataset.rowId, td.dataset.colId);
          return;
        }
        const th = e.target.closest('th[data-ctx="row"], th[data-ctx="col"]');
        if (th) {
          e.preventDefault();
          const kind = th.dataset.ctx;
          copyAxis(th.dataset.boardId, kind, kind === 'row' ? th.dataset.rowId : th.dataset.colId);
          return;
        }
      }
    }

    // Shift+좌클릭: 개별 셀 또는 행/열 줄 전체 포인트 표시 토글 (리셋 유지)
    if (e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !modalOpen) {
      if (!e.target.closest('.col-resizer, .row-resizer')) {
        const td = e.target.closest('td.todo-cell');
        if (td) {
          const inp = e.target.closest('input');
          if (!inp || document.activeElement !== inp) {
            e.preventDefault();
            window.getSelection()?.removeAllRanges();
            toggleCellPoint(td.dataset.boardId, td.dataset.rowId, td.dataset.colId);
            return;
          }
        }
        if (!e.target.closest('button, .char-memo-tag')) {
          const header = e.target.closest('th[data-ctx="row"], th[data-ctx="col"]');
          if (header) {
            e.preventDefault();
            window.getSelection()?.removeAllRanges();
            const kind = header.dataset.ctx;
            const targetId = kind === 'row' ? header.dataset.rowId : header.dataset.colId;
            bulkTogglePoint(header.dataset.boardId, kind, targetId);
            return;
          }
        }
      }
    }

    // Alt+좌클릭 (제목칸): 행/열 줄 전체 중간(-) 일괄 토글
    if (e.altKey && !modalOpen && !e.target.closest('button, .char-memo-tag, .col-resizer, .row-resizer')) {
      const header = e.target.closest('th[data-ctx="row"], th[data-ctx="col"]');
      if (header) {
        e.preventDefault();
        window.getSelection()?.removeAllRanges();
        const kind = header.dataset.ctx;
        const targetId = kind === 'row' ? header.dataset.rowId : header.dataset.colId;
        bulkSetCheckboxes(header.dataset.boardId, kind, targetId, 'toggle-mid');
        return;
      }
    }

    if (!e.target.closest('td.todo-cell[data-cell-type="counter"]') || e.target.closest('input')) {
      setActiveCounter(null);
    }

    const el = e.target.closest('[data-action]');
    if (el) {
      const act = el.dataset.action;

      if (act === 'close-modal') App.closeModal();
      else if (act === 'open-add-board') App.openBoardModal?.(null);
      else if (act === 'open-board-modal') App.openBoardModal?.(el.dataset.boardId);
      else if (act === 'open-roster') App.openRosterModal?.();
      else if (act === 'sync-levels') App.syncAllLevels?.();
      else if (act === 'open-cycles') App.openCyclesModal?.();
      else if (act === 'open-icons') App.openIconsModal?.();
      else if (act === 'open-theme') App.openThemeModal?.();
      else if (act === 'open-cloud') App.openCloudModal?.();
      else if (act === 'open-backup') App.openBackupModal?.();

      else if (act === 'toggle-memo-panel') {
        App.state.memoOpen = !App.state.memoOpen;
        App.save(); App.renderMemoPanel?.();
      }
      else if (act === 'toggle-cascade') {
        App.state.settings.cascadeGates = !App.state.settings.cascadeGates;
        App.save(); App.renderQuickBar?.();
        App.toast(`연속체크: ${App.state.settings.cascadeGates ? 'ON' : 'OFF'}`);
      }
      else if (act === 'toggle-dim-done') {
        App.state.settings.dimCompleted = !App.state.settings.dimCompleted;
        App.save(); App.renderQuickBar?.(); App.renderBoards();
      }
      else if (act === 'toggle-sync-scroll') {
        App.state.settings.syncScrollX = !App.state.settings.syncScrollX;
        App.save(); App.renderQuickBar?.();
        App.toast(`표 가로 스크롤 연동: ${App.state.settings.syncScrollX ? 'ON' : 'OFF'}`);
      }
      else if (act === 'select-server') {
        App.state.settings.selectedServer = el.dataset.server;
        App.save(); App.renderAll();
      }
      else if (act === 'edit-char-memo') {
        e.stopPropagation();
        editCharMemo(el.dataset.charId);
      }
      else if (act === 'edit-rest') {
        const { boardId, rowId, colId } = el.dataset;
        const board = App.state.boards.find(b => b.id === boardId);
        if (!board) return;
        const { rows, cols } = App.getBoardAxes(board);
        const r = rows.find(x => x.id === rowId);
        const c = cols.find(x => x.id === colId);
        if (!r || !c) return;
        const cell = App.getResolvedCell(board, r, c);
        if (cell.restMax <= 0) {
          App.toast('휴식 게이지 최대치가 0입니다. 우클릭 설정에서 최대치를 변경해 주세요.');
          return;
        }
        const input = prompt(`휴식 게이지 입력 (0 ~ ${cell.restMax}, 소수 둘째 자리까지):`, String(cell.rest));
        if (input === null) return;
        const trimmed = input.trim();
        if (trimmed === '' || !Number.isFinite(Number(trimmed))) {
          App.toast('올바른 숫자를 입력해 주세요.', true);
          return;
        }
        const val = App.round2(Math.max(0, Math.min(cell.restMax, Number(trimmed))));
        App.ensureCellObj(board, rowId, colId).rest = val;
        App.save(); App.refreshCell(boardId, rowId, colId);
      }
      else if (act === 'toggle-pause') {
        App.state.autoResetPaused = !App.state.autoResetPaused;
        App.save(); App.renderTimers();
        App.toast(App.state.autoResetPaused ? '자동 리셋을 중지했습니다.' : '자동 리셋을 다시 활성화했습니다.');
      }
      else if (act === 'manual-reset-cycle') {
        const cyc = App.getCycleById(el.dataset.cycleId);
        if (confirm(`"${cyc?.name}" 주기 숙제를 지금 모두 리셋하시겠습니까?`)) {
          App.applyResetForCycle(el.dataset.cycleId, true);
        }
      }
      else if (act === 'toggle-collapse') {
        const b = App.state.boards.find(x => x.id === el.dataset.boardId);
        if (!b) return;
        b.collapsed = !b.collapsed;
        App.save(); App.renderBoards();
      }
      else if (act === 'quick-add-row') {
        const b = App.state.boards.find(x => x.id === el.dataset.boardId);
        if (!b) return;
        const isTaskAxis = b.orientation === 'char-col';
        const name = prompt(isTaskAxis ? '추가할 행(숙제) 이름:' : '추가할 행 이름:', `${isTaskAxis ? '숙제' : '항목'} ${b.rows.length + 1}`);
        if (!name || !name.trim()) return;
        const rowItem = { id: App.uid('r'), label: name.trim(), icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', height: 0 };
        if (isTaskAxis) rowItem.defaultCell = { type: 'checkbox', count: 1 };
        b.rows.push(rowItem);
        App.save(); App.renderAll();
      }
      else if (act === 'quick-add-col') {
        const b = App.state.boards.find(x => x.id === el.dataset.boardId);
        if (!b) return;
        const isTaskAxis = b.orientation !== 'char-col';
        const name = prompt(isTaskAxis ? '추가할 열(숙제) 이름:' : '추가할 열 이름:', `${isTaskAxis ? '숙제' : '항목'} ${b.cols.length + 1}`);
        if (!name || !name.trim()) return;
        const colItem = { id: App.uid('c'), label: name.trim(), icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', width: 0 };
        if (isTaskAxis) colItem.defaultCell = { type: 'checkbox', count: 1 };
        b.cols.push(colItem);
        App.save(); App.renderAll();
      }
      else if (act === 'toggle-cb') {
        toggleCheckbox(el.dataset.boardId, el.dataset.rowId, el.dataset.colId, parseInt(el.dataset.idx, 10), e.altKey ? 'mid' : 'done');
      }
      else if (act === 'step-counter') {
        e.stopPropagation();
        stepCounter(el.dataset.boardId, el.dataset.rowId, el.dataset.colId, App.parseNum(el.dataset.delta, 0));
      }
      return;
    }

    // 셀 빈 여백 클릭: 체크박스/휴게 전체 토글 · 카운터 휠 활성화
    const td = e.target.closest('td.todo-cell');
    if (!td || e.target.closest('input, button, .rest-bar-wrap')) return;
    const { boardId, rowId, colId, cellType } = td.dataset;

    if (cellType === 'counter') {
      const cKey = `${boardId}|${rowId}|${colId}`;
      setActiveCounter(App.activeCounterKey === cKey ? null : cKey);
    } else if (cellType === 'checkbox' || cellType === 'rest') {
      toggleWholeCellChecks(boardId, rowId, colId, e.altKey ? 2 : 1);
    }
  });

  /* Double-Click Row / Col Header to Bulk Toggle Done */
  document.addEventListener('dblclick', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest('button, .char-memo-tag, .col-resizer, .row-resizer')) return;
    const header = e.target.closest('th[data-ctx="row"], th[data-ctx="col"]');
    if (!header) return;
    window.getSelection()?.removeAllRanges();
    const kind = header.dataset.ctx;
    const targetId = kind === 'row' ? header.dataset.rowId : header.dataset.colId;
    bulkSetCheckboxes(header.dataset.boardId, kind, targetId, 'toggle');
  });

  /* Mouse Wheel anywhere inside Active Counter Cell */
  document.addEventListener('wheel', (e) => {
    const td = e.target.closest('td.todo-cell.counter-active');
    if (!td) return;
    e.preventDefault();
    const { boardId, rowId, colId } = td.dataset;
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;
    const step = App.getResolvedCell(board, r, c).step || 1;
    stepCounter(boardId, rowId, colId, e.deltaY < 0 ? step : -step);
  }, { passive: false });

  /* Text Cell, Sub-Text Cell & Global Memo Auto Save */
  document.addEventListener('input', (e) => {
    if (e.target.id === 'global-memo-area') {
      App.state.memo = e.target.value;
      App.save();
      return;
    }
    const subInp = e.target.closest('input[data-subtext-cell]');
    if (subInp) {
      const board = App.state.boards.find(b => b.id === subInp.dataset.boardId);
      if (!board) return;
      const obj = App.ensureCellObj(board, subInp.dataset.rowId, subInp.dataset.colId);
      if (subInp.value) obj.subText = subInp.value;
      else delete obj.subText;
      App.save();
      return;
    }
    const inp = e.target.closest('input[data-input-cell]');
    if (!inp) return;
    const board = App.state.boards.find(b => b.id === inp.dataset.boardId);
    if (!board) return;
    App.ensureCellObj(board, inp.dataset.rowId, inp.dataset.colId).text = inp.value;
    App.save();
  });

  /* Right-Click -> Ctrl+우클릭: 붙여넣기 / Alt+우클릭: 스킵(⏸) / 일반 우클릭: 설정 팝업 */
  document.addEventListener('contextmenu', (e) => {
    const target = e.target.closest('[data-ctx]');
    if (!target) return;
    e.preventDefault();
    const kind = target.dataset.ctx;
    const boardId = target.dataset.boardId;

    if (e.ctrlKey || e.metaKey) {
      if (kind === 'cell') {
        pasteCell(boardId, target.dataset.rowId, target.dataset.colId, e.shiftKey);
      } else if (kind === 'row' || kind === 'col') {
        pasteAxis(boardId, kind, kind === 'row' ? target.dataset.rowId : target.dataset.colId, e.shiftKey);
      }
      return;
    }

    if (e.altKey) {
      if (kind === 'cell') {
        const { rowId, colId } = target.dataset;
        const cbBtn = e.target.closest('.cb-btn');
        if (cbBtn) toggleCheckbox(boardId, rowId, colId, parseInt(cbBtn.dataset.idx, 10), 'skip');
        else toggleWholeCellChecks(boardId, rowId, colId, 3);
      } else if (kind === 'row' || kind === 'col') {
        const id = kind === 'row' ? target.dataset.rowId : target.dataset.colId;
        bulkSetCheckboxes(boardId, kind, id, 'toggle-skip');
      }
      return;
    }

    if (kind === 'board') App.openBoardModal?.(boardId);
    else if (kind === 'corner') App.openCornerModal?.(boardId);
    else if (kind === 'row') App.openAxisModal?.(boardId, 'row', target.dataset.rowId);
    else if (kind === 'col') App.openAxisModal?.(boardId, 'col', target.dataset.colId);
    else if (kind === 'cell') App.openCellModal?.(boardId, target.dataset.rowId, target.dataset.colId);
  });

  /* Keyboard Shortcuts: ESC, Ctrl+C, Ctrl+V, Ctrl+Shift+V (Cell + Row/Col Header) */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      App.closeModal();
      setActiveCounter(null);
      if (document.activeElement?.matches?.('input.text-cell-input, input.sub-text-input')) {
        document.activeElement.blur();
      }
      return;
    }
    if (document.getElementById('modal-backdrop')?.classList.contains('open')) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
    if (!hoveredTarget) return;

    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyC') {
      if (window.getSelection()?.toString()) return;
      e.preventDefault();
      if (hoveredTarget.kind === 'cell') {
        copyCell(hoveredTarget.boardId, hoveredTarget.rowId, hoveredTarget.colId);
      } else {
        copyAxis(hoveredTarget.boardId, hoveredTarget.kind, hoveredTarget.id);
      }
    } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyV') {
      if (hoveredTarget.kind === 'cell') {
        if (!App.copiedCell) return;
        e.preventDefault();
        pasteCell(hoveredTarget.boardId, hoveredTarget.rowId, hoveredTarget.colId, e.shiftKey);
      } else {
        if (!App.copiedAxis) return;
        e.preventDefault();
        pasteAxis(hoveredTarget.boardId, hoveredTarget.kind, hoveredTarget.id, e.shiftKey);
      }
    }
  });

  /* Boot: 클라우드 최신화 확인 후 자동 리셋 실행 */
  App.applyTheme();
  App.renderAll();

  Promise.resolve(App.initCloudSync?.()).finally(() => {
    bootReady = true;
    App.checkAutoResets();
  });

  setInterval(() => {
    App.renderTimers();
    if (bootReady) App.checkAutoResets();
  }, 1000);
})(); // main.js 끝