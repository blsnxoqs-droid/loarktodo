(() => {
  'use strict';

  const App = window.App;
  let hoveredCell = null;
  let bootReady = false;

  function flashCell(boardId, rowId, colId) {
    const td = document.querySelector(`td.todo-cell[data-board-id="${CSS.escape(boardId)}"][data-row-id="${CSS.escape(rowId)}"][data-col-id="${CSS.escape(colId)}"]`);
    if (!td) return;
    td.style.outline = '2px solid var(--accent)';
    td.style.outlineOffset = '-2px';
    setTimeout(() => { td.style.outline = ''; td.style.outlineOffset = ''; }, 320);
  }

  function applyCheckValueToCell(board, r, c, nextVal) {
    const cell = App.getResolvedCell(board, r, c);
    const raw = App.ensureCellObj(board, r.id, c.id);

    if (cell.type === 'rest') {
      const checks = cell.checks.slice();
      const consumed = cell.restConsumed.slice();
      let restVal = cell.rest || 0;

      for (let i = 0; i < cell.count; i++) {
        const cur = checks[i] || 0;
        if (cur !== 1 && nextVal === 1) {
          if (cell.restCost > 0 && restVal >= cell.restCost) {
            restVal -= cell.restCost;
            consumed[i] = cell.restCost;
          } else {
            consumed[i] = 0;
          }
        } else if (cur === 1 && nextVal !== 1) {
          if (consumed[i] > 0) {
            restVal = Math.min(cell.restMax, restVal + consumed[i]);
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
    if (nextVal === 0) raw.bonusChecks = Array(cell.count).fill(0);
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
        goldTradable: res.goldTradable,
        goldBound: res.goldBound,
        bonusCost: res.bonusCost,
        step: res.step,
        goal: res.goal,
        showGauge: res.showGauge,
        restMax: res.restMax,
        restGain: res.restGain,
        restCost: res.restCost,
        clearOnReset: res.clearOnReset,
        cellColor: raw.cellColor || '',
        cycleId: raw.cycleId || ''
      },
      data: {
        checks: res.checks.slice(),
        bonusChecks: res.bonusChecks.slice(),
        value: res.value,
        rest: res.rest,
        restConsumed: res.restConsumed.slice(),
        text: res.text
      }
    };

    flashCell(boardId, rowId, colId);
    App.toast(`📋 칸을 복사했습니다 (${r.label} × ${c.label})`);
  }

  function applyCopiedToCell(board, rowId, colId, configOnly = false) {
    const snap = App.copiedCell;
    if (!snap) return;
    const obj = App.ensureCellObj(board, rowId, colId);
    const cfg = snap.config;

    obj.type = cfg.type;
    obj.cellColor = cfg.cellColor;
    obj.cycleId = cfg.cycleId;

    if (cfg.type === 'checkbox') {
      obj.count = cfg.count;
      obj.goldTradable = cfg.goldTradable;
      obj.goldBound = cfg.goldBound;
      obj.bonusCost = cfg.bonusCost;
      if (!configOnly) {
        obj.checks = snap.data.checks.slice();
        obj.bonusChecks = snap.data.bonusChecks.slice();
      }
    } else if (cfg.type === 'rest') {
      obj.count = cfg.count;
      obj.restMax = cfg.restMax;
      obj.restGain = cfg.restGain;
      obj.restCost = cfg.restCost;
      if (!configOnly) {
        obj.checks = snap.data.checks.slice();
        obj.rest = snap.data.rest;
        obj.restConsumed = snap.data.restConsumed.slice();
      }
    } else if (cfg.type === 'counter') {
      obj.step = cfg.step;
      obj.goal = cfg.goal;
      obj.showGauge = cfg.showGauge;
      if (!configOnly) obj.value = snap.data.value;
    } else if (cfg.type === 'text') {
      obj.clearOnReset = cfg.clearOnReset;
      if (!configOnly) obj.text = snap.data.text;
    }
  }

  function pasteCell(boardId, rowId, colId, configOnly = false) {
    if (!App.copiedCell) return App.toast('먼저 복사할 칸을 선택해 주세요.', true);
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    applyCopiedToCell(board, rowId, colId, configOnly);
    App.save();
    App.renderGoldBar?.();
    if (board.showGoldSummary || App.state.settings.dimCompleted || App.state.settings.hideCompleted) {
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

  function afterCheckMutation(board, rowId, colId, isGoldAffecting) {
    App.save();
    App.renderGoldBar?.();
    if (isGoldAffecting || App.state.settings.dimCompleted || App.state.settings.hideCompleted) {
      App.renderBoards();
    } else {
      App.refreshCell(board.id, rowId, colId);
    }
  }

  function toggleCheckbox(boardId, rowId, colId, idx, forceMid = false) {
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
      let restVal = resolved.rest || 0;
      const next = forceMid ? (cur === 2 ? 0 : 2) : (cur === 1 ? 0 : 1);
      if (cur !== 1 && next === 1) {
        if (resolved.restCost > 0 && restVal >= resolved.restCost) {
          restVal -= resolved.restCost;
          consumed[idx] = resolved.restCost;
        } else {
          consumed[idx] = 0;
        }
      } else if (cur === 1 && next !== 1) {
        if (consumed[idx] > 0) {
          restVal = Math.min(resolved.restMax, restVal + consumed[idx]);
          consumed[idx] = 0;
        }
      }
      checks[idx] = next;
      raw.checks = checks;
      raw.rest = restVal;
      raw.restConsumed = consumed;
      afterCheckMutation(board, rowId, colId, false);
      return;
    }

    if (!forceMid && App.state.settings.cascadeGates && resolved.count > 1) {
      if (cur !== 1) {
        for (let i = 0; i <= idx; i++) checks[i] = 1;
      } else {
        for (let i = idx; i < resolved.count; i++) checks[i] = 0;
      }
    } else {
      checks[idx] = forceMid ? (cur === 2 ? 0 : 2) : (cur === 1 ? 0 : 1);
    }

    raw.checks = checks;
    afterCheckMutation(board, rowId, colId, board.showGoldSummary && App.hasGoldConfig(resolved));
  }

  function toggleBonus(boardId, rowId, colId, idx) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;

    const resolved = App.getResolvedCell(board, r, c);
    const raw = App.ensureCellObj(board, rowId, colId);
    const bArr = resolved.bonusChecks.slice();
    bArr[idx] = bArr[idx] === 1 ? 0 : 1;
    raw.bonusChecks = bArr;
    App.save();
    App.renderGoldBar?.();
    if (board.showGoldSummary) App.renderBoards();
    else App.refreshCell(boardId, rowId, colId);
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
    }

    targets.forEach(({ r, c }) => applyCheckValueToCell(board, r, c, nextVal));

    App.save();
    App.renderGoldBar?.();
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
    const raw = App.ensureCellObj(board, rowId, colId);
    raw.value = Math.max(0, (resolved.value || 0) + delta);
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

  function openGoldLimitModal() {
    const st = App.state.settings;
    App.openModal({
      title: '캐릭터당 골드 레이드 횟수 제한',
      bodyHtml: `
        <div class="hint">지정 6캐릭(★)은 설정된 거래/귀속 골드대로, 7번째 캐릭터(☆)부터는 모든 골드가 자동으로 <b>귀속 골드</b>로 합산됩니다.</div>
        <div class="field">
          <label class="check-label"><input type="checkbox" id="gl_enforce" ${st.enforceGoldLimit ? 'checked' : ''} /> 캐릭터당 골드 획득 횟수 제한 적용</label>
        </div>
        <div class="field">
          <label>캐릭터당 최대 골드 레이드 수 (기본 2회)</label>
          <input type="number" class="input" id="gl_num" min="1" max="10" value="${st.goldLimitPerChar || 2}" />
        </div>
      `,
      footerHtml: `<button class="btn" data-action="close-modal">취소</button><button class="btn btn-primary" id="gl_save">저장</button>`,
      onMount: (body, footer) => {
        footer.querySelector('#gl_save').addEventListener('click', () => {
          st.enforceGoldLimit = body.querySelector('#gl_enforce').checked;
          st.goldLimitPerChar = Math.max(1, Math.min(10, parseInt(body.querySelector('#gl_num').value, 10) || 2));
          App.save(); App.renderAll(); App.closeModal();
        });
      }
    });
  }

  App.copyCell = copyCell;
  App.pasteCell = pasteCell;
  App.pasteCellToAxis = pasteCellToAxis;
  App.bulkSetCheckboxes = bulkSetCheckboxes;
  App.setCellCheckState = setCellCheckState;

  /* Track Hovered Cell for Ctrl+C / Ctrl+V */
  document.addEventListener('mouseover', (e) => {
    const td = e.target.closest('td.todo-cell');
    hoveredCell = td ? { boardId: td.dataset.boardId, rowId: td.dataset.rowId, colId: td.dataset.colId } : null;
  });
  document.documentElement.addEventListener('mouseleave', () => { hoveredCell = null; });

  /* Global Click Delegation */
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.counter-wrap')) setActiveCounter(null);
    if (e.target.id === 'modal-backdrop') { App.closeModal(); return; }

    const el = e.target.closest('[data-action]');
    if (!el) return;
    const act = el.dataset.action;

    if (act === 'close-modal') App.closeModal();
    else if (act === 'open-add-board') App.openBoardModal?.(null);
    else if (act === 'open-board-modal') App.openBoardModal?.(el.dataset.boardId);
    else if (act === 'open-row-modal') App.openAxisModal?.(el.dataset.boardId, 'row', el.dataset.rowId);
    else if (act === 'open-col-modal') App.openAxisModal?.(el.dataset.boardId, 'col', el.dataset.colId);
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
      App.save(); App.renderGoldBar?.();
      App.toast(`관문 연동 체크: ${App.state.settings.cascadeGates ? 'ON' : 'OFF'}`);
    }
    else if (act === 'config-gold-limit') openGoldLimitModal();
    else if (act === 'toggle-dim-done') {
      App.state.settings.dimCompleted = !App.state.settings.dimCompleted;
      App.save(); App.renderGoldBar?.(); App.renderBoards();
    }
    else if (act === 'toggle-hide-done') {
      App.state.settings.hideCompleted = !App.state.settings.hideCompleted;
      App.save(); App.renderGoldBar?.(); App.renderBoards();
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
      const input = prompt(`휴식 게이지 입력 (0 ~ ${cell.restMax}):`, String(cell.rest));
      if (input === null) return;
      const val = Math.max(0, Math.min(cell.restMax, parseInt(input, 10) || 0));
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
      const rowItem = { id: App.uid('r'), label: name.trim(), color: '', cellColor: '', cycleId: '', height: 0 };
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
      const colItem = { id: App.uid('c'), label: name.trim(), color: '', cellColor: '', cycleId: '', width: 0 };
      if (isTaskAxis) colItem.defaultCell = { type: 'checkbox', count: 1 };
      b.cols.push(colItem);
      App.save(); App.renderAll();
    }
    else if (act === 'toggle-cb') {
      toggleCheckbox(el.dataset.boardId, el.dataset.rowId, el.dataset.colId, parseInt(el.dataset.idx, 10), e.altKey);
    }
    else if (act === 'toggle-bonus') {
      toggleBonus(el.dataset.boardId, el.dataset.rowId, el.dataset.colId, parseInt(el.dataset.idx, 10));
    }
    else if (act === 'step-counter') {
      e.stopPropagation();
      stepCounter(el.dataset.boardId, el.dataset.rowId, el.dataset.colId, parseInt(el.dataset.delta, 10));
    }
    else if (act === 'activate-counter') {
      setActiveCounter(el.dataset.counterKey);
    }
  });

  /* Double-Click Row / Col Header to Bulk Toggle */
  document.addEventListener('dblclick', (e) => {
    if (e.target.closest('button, .char-memo-tag, .col-resizer, .row-resizer')) return;
    const header = e.target.closest('th[data-ctx="row"], th[data-ctx="col"]');
    if (!header) return;
    window.getSelection()?.removeAllRanges();
    const kind = header.dataset.ctx;
    const targetId = kind === 'row' ? header.dataset.rowId : header.dataset.colId;
    bulkSetCheckboxes(header.dataset.boardId, kind, targetId, e.altKey ? 'toggle-mid' : 'toggle');
  });

  /* Mouse Wheel on Active Counter */
  document.addEventListener('wheel', (e) => {
    const wrap = e.target.closest('.counter-wrap.active');
    if (!wrap) return;
    e.preventDefault();
    const { boardId, rowId, colId } = wrap.dataset;
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;
    const step = App.getResolvedCell(board, r, c).step || 1;
    stepCounter(boardId, rowId, colId, e.deltaY < 0 ? step : -step);
  }, { passive: false });

  /* Text Cell & Global Memo Auto Save */
  document.addEventListener('input', (e) => {
    if (e.target.id === 'global-memo-area') {
      App.state.memo = e.target.value;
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

  /* Right-Click -> Open Settings Modal Directly */
  document.addEventListener('contextmenu', (e) => {
    const target = e.target.closest('[data-ctx]');
    if (!target) return;
    e.preventDefault();
    const kind = target.dataset.ctx;
    const boardId = target.dataset.boardId;
    if (kind === 'board') App.openBoardModal?.(boardId);
    else if (kind === 'row') App.openAxisModal?.(boardId, 'row', target.dataset.rowId);
    else if (kind === 'col') App.openAxisModal?.(boardId, 'col', target.dataset.colId);
    else if (kind === 'cell') App.openCellModal?.(boardId, target.dataset.rowId, target.dataset.colId);
  });

  /* Keyboard Shortcuts: ESC, Ctrl+C, Ctrl+V, Ctrl+Shift+V */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      App.closeModal(); setActiveCounter(null);
      return;
    }
    if (document.getElementById('modal-backdrop')?.classList.contains('open')) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;

    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyC') {
      if (window.getSelection()?.toString()) return;
      if (!hoveredCell) return;
      e.preventDefault();
      copyCell(hoveredCell.boardId, hoveredCell.rowId, hoveredCell.colId);
    } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyV') {
      if (!hoveredCell || !App.copiedCell) return;
      e.preventDefault();
      pasteCell(hoveredCell.boardId, hoveredCell.rowId, hoveredCell.colId, e.shiftKey);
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