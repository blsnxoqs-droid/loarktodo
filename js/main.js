(() => {
  'use strict';

  const App = window.App;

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

    targets.forEach(({ r, c, cell }) => {
      const raw = App.ensureCellObj(board, r.id, c.id);
      raw.checks = Array(cell.count).fill(nextVal);
    });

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
      const name = prompt('추가할 행 이름:', `항목 ${b.rows.length + 1}`);
      if (!name || !name.trim()) return;
      b.rows.push({ id: App.uid('r'), label: name.trim(), color: '', cellColor: '', cycleId: '', height: 0, defaultCell: { type: 'checkbox', count: 1 } });
      App.save(); App.renderAll();
    }
    else if (act === 'quick-add-col') {
      const b = App.state.boards.find(x => x.id === el.dataset.boardId);
      if (!b) return;
      const name = prompt('추가할 열(숙제) 이름:', `숙제 ${b.cols.length + 1}`);
      if (!name || !name.trim()) return;
      b.cols.push({ id: App.uid('c'), label: name.trim(), color: '', cellColor: '', cycleId: '', width: 0, defaultCell: { type: 'checkbox', count: 1 } });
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

  /* Double-Click Row / Col Header to Bulk Toggle (Ignoring Resizers & Buttons) */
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
        { label: '⚙ 표 설정 (고정폭/색상/주기/골드)', onClick: () => App.openBoardModal?.(boardId) }
      ]);
    } else if (kind === 'row' || kind === 'col') {
      const id = kind === 'row' ? target.dataset.rowId : target.dataset.colId;
      const axes = App.getBoardAxes(board);
      const item = (kind === 'row' ? axes.rows : axes.cols).find(x => x.id === id);
      const items = [
        { title: `${kind === 'row' ? '행' : '열'}: ${item?.label || ''}` },
        { label: `✓ 이 ${kind === 'row' ? '행' : '열'} 모두 완료 (✓)`, onClick: () => bulkSetCheckboxes(boardId, kind, id, 1) },
        { label: `▬ 이 ${kind === 'row' ? '행' : '열'} 모두 중간 표시 (-)`, onClick: () => bulkSetCheckboxes(boardId, kind, id, 2) },
        { label: `↺ 이 ${kind === 'row' ? '행' : '열'} 모두 해제`, onClick: () => bulkSetCheckboxes(boardId, kind, id, 0) },
        { sep: true }
      ];
      if (item?.isChar) {
        items.push({ label: '📝 캐릭터 메모 편집', onClick: () => editCharMemo(item.char.id) });
      }
      items.push({ label: `⚙ ${kind === 'row' ? '행' : '열'} 설정 (크기/색상/골드/주기)`, onClick: () => App.openAxisModal?.(boardId, kind, id) });
      App.openContextMenu(e.clientX, e.clientY, items);
    } else if (kind === 'cell') {
      const { rowId, colId } = target.dataset;
      const { rows, cols } = App.getBoardAxes(board);
      const r = rows.find(x => x.id === rowId);
      const c = cols.find(x => x.id === colId);
      if (!r || !c) return;
      const cell = App.getResolvedCell(board, r, c);
      const items = [{ title: `${r.label} × ${c.label}` }];

      if (cell.type === 'checkbox' || cell.type === 'rest') {
        const cbBtn = e.target.closest('.cb-btn');
        const idx = cbBtn ? parseInt(cbBtn.dataset.idx, 10) : 0;
        items.push({ label: '▬ 중간 표시(-) 토글', onClick: () => toggleCheckbox(boardId, rowId, colId, idx, true) });
        items.push({
          label: '✓ 이 셀 모두 완료',
          onClick: () => { App.ensureCellObj(board, rowId, colId).checks = Array(cell.count).fill(1); afterCheckMutation(board, rowId, colId, board.showGoldSummary); }
        });
        items.push({
          label: '↺ 이 셀 초기화',
          onClick: () => {
            const raw = App.ensureCellObj(board, rowId, colId);
            raw.checks = Array(cell.count).fill(0);
            raw.bonusChecks = Array(cell.count).fill(0);
            afterCheckMutation(board, rowId, colId, board.showGoldSummary);
          }
        });
        items.push({ sep: true });
      } else if (cell.type === 'counter') {
        items.push({
          label: '↺ 카운터 0으로 초기화',
          onClick: () => { App.ensureCellObj(board, rowId, colId).value = 0; App.save(); App.refreshCell(boardId, rowId, colId); }
        });
        items.push({ sep: true });
      }
      items.push({ label: '⚙ 개별 셀 설정 (골드/더보기/색상)', onClick: () => App.openCellModal?.(boardId, rowId, colId) });
      App.openContextMenu(e.clientX, e.clientY, items);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { App.closeModal(); App.closeContextMenu(); setActiveCounter(null); }
  });

  /* Boot */
  App.applyTheme();
  App.checkAutoResets();
  App.renderAll();
  App.initCloudSync?.();

  setInterval(() => {
    App.renderTimers();
    App.checkAutoResets();
  }, 1000);
})();