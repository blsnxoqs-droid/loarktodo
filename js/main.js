(() => {
  'use strict';

  const App = window.App;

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
    checks[idx] = forceMid ? (cur === 2 ? 0 : 2) : (cur === 1 ? 0 : 1);
    raw.checks = checks;
    App.save();
    App.refreshCell(boardId, rowId, colId);
  }

  // 행 / 열 / 표 전체 체크박스 일괄 변경
  function bulkSetCheckboxes(boardId, scope, targetId, mode) {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const targetRows = scope === 'row' ? rows.filter(r => r.id === targetId) : rows;
    const targetCols = scope === 'col' ? cols.filter(c => c.id === targetId) : cols;

    const targets = [];
    targetRows.forEach(r => {
      targetCols.forEach(c => {
        const cell = App.getResolvedCell(board, r, c);
        if (cell.type === 'checkbox') targets.push({ r, c, cell });
      });
    });

    if (!targets.length) {
      App.toast('해당 영역에 체크박스 셀이 없습니다.', true);
      return;
    }

    let nextVal = mode;
    if (mode === 'toggle') {
      const allDone = targets.every(({ cell }) => cell.checks.every(v => v === 1));
      nextVal = allDone ? 0 : 1;
    } else if (mode === 'toggle-mid') {
      const allMid = targets.every(({ cell }) => cell.checks.every(v => v === 2));
      nextVal = allMid ? 0 : 2;
    }

    targets.forEach(({ r, c, cell }) => {
      const raw = App.ensureCellObj(board, r.id, c.id);
      raw.checks = Array(cell.count).fill(nextVal);
    });

    App.save();
    targets.forEach(({ r, c }) => App.refreshCell(boardId, r.id, c.id));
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
    raw.value = (resolved.value || 0) + delta;
    App.save();
    App.refreshCell(boardId, rowId, colId);
  }

  function setActiveCounter(newKey) {
    const prevKey = App.activeCounterKey;
    if (prevKey === newKey) return;
    App.activeCounterKey = newKey;
    if (prevKey) {
      const [b, r, c] = prevKey.split('|');
      App.refreshCell(b, r, c);
    }
    if (newKey) {
      const [b, r, c] = newKey.split('|');
      App.refreshCell(b, r, c);
    }
  }

  /* Global Click Delegation */
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#ctx-menu')) App.closeContextMenu();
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
    else if (act === 'open-backup') App.openBackupModal?.();

    else if (act === 'toggle-pause') {
      App.state.autoResetPaused = !App.state.autoResetPaused;
      App.save();
      App.renderTimers();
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
      App.save();
      App.renderBoards();
    }
    else if (act === 'quick-add-row') {
      const b = App.state.boards.find(x => x.id === el.dataset.boardId);
      if (!b) return;
      const name = prompt('추가할 행 이름:', `항목 ${b.rows.length + 1}`);
      if (!name || !name.trim()) return;
      b.rows.push({ id: App.uid('r'), label: name.trim(), color: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } });
      App.save();
      App.renderBoards();
    }
    else if (act === 'quick-add-col') {
      const b = App.state.boards.find(x => x.id === el.dataset.boardId);
      if (!b) return;
      const name = prompt('추가할 열(숙제) 이름:', `숙제 ${b.cols.length + 1}`);
      if (!name || !name.trim()) return;
      b.cols.push({ id: App.uid('c'), label: name.trim(), color: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } });
      App.save();
      App.renderBoards();
    }
    else if (act === 'toggle-cb') {
      toggleCheckbox(el.dataset.boardId, el.dataset.rowId, el.dataset.colId, parseInt(el.dataset.idx, 10), e.altKey);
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
    if (e.target.closest('button')) return;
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

  /* Text Memo Auto Save */
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('input[data-input-cell]');
    if (!inp) return;
    const board = App.state.boards.find(b => b.id === inp.dataset.boardId);
    if (!board) return;
    const raw = App.ensureCellObj(board, inp.dataset.rowId, inp.dataset.colId);
    raw.text = inp.value;
    App.save();
  });

  /* Right-Click Context Menu */
  document.addEventListener('contextmenu', (e) => {
    const target = e.target.closest('[data-ctx]');
    if (!target) return;
    e.preventDefault();

    const kind = target.dataset.ctx;
    const boardId = target.dataset.boardId;
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    if (kind === 'board') {
      App.openContextMenu(e.clientX, e.clientY, [
        { title: `표: ${board.title}` },
        { label: '✓ 표 전체 체크박스 완료', onClick: () => bulkSetCheckboxes(boardId, 'board', null, 1) },
        { label: '↺ 표 전체 체크박스 해제', onClick: () => bulkSetCheckboxes(boardId, 'board', null, 0) },
        { sep: true },
        { label: '⚙ 표 설정 (제목/색상/주기/삭제)', onClick: () => App.openBoardModal?.(boardId) }
      ]);
    } else if (kind === 'row') {
      const rowId = target.dataset.rowId;
      const r = App.getBoardAxes(board).rows.find(x => x.id === rowId);
      App.openContextMenu(e.clientX, e.clientY, [
        { title: `행: ${r?.label || ''}` },
        { label: '✓ 이 행 모두 완료 (✓)', onClick: () => bulkSetCheckboxes(boardId, 'row', rowId, 1) },
        { label: '▬ 이 행 모두 중간 표시 (-)', onClick: () => bulkSetCheckboxes(boardId, 'row', rowId, 2) },
        { label: '↺ 이 행 모두 해제', onClick: () => bulkSetCheckboxes(boardId, 'row', rowId, 0) },
        { sep: true },
        { label: '⚙ 행 설정 (이름/색상/주기/순서)', onClick: () => App.openAxisModal?.(boardId, 'row', rowId) }
      ]);
    } else if (kind === 'col') {
      const colId = target.dataset.colId;
      const c = App.getBoardAxes(board).cols.find(x => x.id === colId);
      App.openContextMenu(e.clientX, e.clientY, [
        { title: `열: ${c?.label || ''}` },
        { label: '✓ 이 열 모두 완료 (✓)', onClick: () => bulkSetCheckboxes(boardId, 'col', colId, 1) },
        { label: '▬ 이 열 모두 중간 표시 (-)', onClick: () => bulkSetCheckboxes(boardId, 'col', colId, 2) },
        { label: '↺ 이 열 모두 해제', onClick: () => bulkSetCheckboxes(boardId, 'col', colId, 0) },
        { sep: true },
        { label: '⚙ 열 설정 (이름/색상/주기/기본셀)', onClick: () => App.openAxisModal?.(boardId, 'col', colId) }
      ]);
    } else if (kind === 'cell') {
      const { rowId, colId } = target.dataset;
      const { rows, cols } = App.getBoardAxes(board);
      const r = rows.find(x => x.id === rowId);
      const c = cols.find(x => x.id === colId);
      if (!r || !c) return;
      const cell = App.getResolvedCell(board, r, c);
      const items = [{ title: `${r.label} × ${c.label}` }];

      if (cell.type === 'checkbox') {
        const cbBtn = e.target.closest('.cb-btn');
        const idx = cbBtn ? parseInt(cbBtn.dataset.idx, 10) : 0;
        items.push({ label: '▬ 중간 표시(-) 토글', onClick: () => toggleCheckbox(boardId, rowId, colId, idx, true) });
        items.push({
          label: '✓ 이 셀 모두 완료',
          onClick: () => { App.ensureCellObj(board, rowId, colId).checks = Array(cell.count).fill(1); App.save(); App.refreshCell(boardId, rowId, colId); }
        });
        items.push({
          label: '↺ 이 셀 초기화',
          onClick: () => { App.ensureCellObj(board, rowId, colId).checks = Array(cell.count).fill(0); App.save(); App.refreshCell(boardId, rowId, colId); }
        });
        items.push({ sep: true });
      } else if (cell.type === 'counter') {
        items.push({
          label: '↺ 카운터 0으로 초기화',
          onClick: () => { App.ensureCellObj(board, rowId, colId).value = 0; App.save(); App.refreshCell(boardId, rowId, colId); }
        });
        items.push({ sep: true });
      }
      items.push({ label: '⚙ 개별 셀 설정 (타입/색상/주기)', onClick: () => App.openCellModal?.(boardId, rowId, colId) });
      App.openContextMenu(e.clientX, e.clientY, items);
    }
  });

  /* ESC to Close Modal / Context Menu */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { App.closeModal(); App.closeContextMenu(); setActiveCounter(null); }
  });

  /* Boot */
  App.applyTheme();
  App.checkAutoResets();
  App.renderTimers();
  App.renderBoards();

  setInterval(() => {
    App.renderTimers();
    App.checkAutoResets();
  }, 1000);
})();