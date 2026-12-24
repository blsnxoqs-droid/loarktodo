(() => {
  'use strict';

  const App = window.App;
  let dragBoardId = null;

  App.renderTimers = () => {
    const bar = document.getElementById('timer-bar');
    if (!bar) return;
    const now = Date.now();
    const parts = [
      `<button class="pause-toggle ${App.state.autoResetPaused ? 'paused' : ''}" data-action="toggle-pause">
        ${App.state.autoResetPaused ? '⏸ 자동 리셋 중지됨' : '▶ 자동 리셋 활성 (KST)'}
      </button>`
    ];

    App.state.cycles.forEach(cyc => {
      if (cyc.type === 'none') return;
      const b = App.getCycleBounds(cyc, now);
      const remain = b ? App.formatCountdown(b.nextResetTs - now) : '-';
      parts.push(`
        <span class="timer-chip" title="${App.esc(App.describeCycle(cyc))}">
          <span class="timer-name">${App.esc(cyc.name)}</span>
          <span class="timer-val">${App.esc(remain)}</span>
          <button class="timer-reset-btn" data-action="manual-reset-cycle" data-cycle-id="${App.esc(cyc.id)}" title="${App.esc(cyc.name)} 수동 리셋">↻</button>
        </span>
      `);
    });
    bar.innerHTML = parts.join('');
  };

  App.renderClassIcon = (className) => {
    const icon = App.state.classIcons[className];
    const titleAttr = className ? `title="${App.esc(className)}"` : '';
    if (!icon) {
      return `<span class="class-icon-box" ${titleAttr}>${App.makeBadgeSvg(App.esc((className || '?').slice(0, 1)), '#64748b')}</span>`;
    }
    const cls = icon.colorMode === 'mono' ? 'icon-mono'
      : icon.colorMode === 'invert-dark' ? 'icon-invert-dark'
      : icon.colorMode === 'invert-light' ? 'icon-invert-light' : '';
    const inner = icon.type === 'svg'
      ? icon.value
      : `<img src="${App.esc(icon.value)}" alt="${App.esc(className)}" loading="lazy" />`;
    return `<span class="class-icon-box ${cls}" ${titleAttr}>${inner}</span>`;
  };

  function renderCharBadge(char, centered = false) {
    const star = char.isGold ? `<span class="gold-star" title="골드 획득 캐릭터">★</span>` : '';
    const lvl = char.itemLevel ? `Lv.${App.esc(char.itemLevel)}` : '';
    const cp = char.combatPower ? `<span class="combat-power" title="전투력">⚔ ${App.esc(char.combatPower)}</span>` : '';
    const subParts = [lvl, cp].filter(Boolean).join(' · ');

    return `
      <div class="char-badge ${centered ? 'is-center' : ''}">
        <div class="char-top-row">
          ${App.renderClassIcon(char.className)}
          ${star}
          <span class="char-name">${App.esc(char.name)}</span>
        </div>
        ${subParts ? `<div class="char-sub">${subParts}</div>` : ''}
      </div>
    `;
  }

  function renderCellInner(boardId, rowObj, colObj, cell) {
    if (cell.type === 'empty') return `<span style="opacity:.2;">·</span>`;

    if (cell.type === 'checkbox') {
      const btns = cell.checks.map((st, idx) => {
        const cls = st === 1 ? 'state-done' : st === 2 ? 'state-mid' : '';
        const svg = st === 1
          ? `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 8.5 6.5 12 13 4.5"/></svg>`
          : st === 2
          ? `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="3.5" y1="8" x2="12.5" y2="8"/></svg>` : '';
        return `<button class="cb-btn ${cls}" data-action="toggle-cb" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}" data-idx="${idx}" title="클릭: 완료(✓) / Alt+클릭: 중간 표시(-)">${svg}</button>`;
      }).join('');
      return `<div class="cb-group">${btns}</div>`;
    }

    if (cell.type === 'counter') {
      const cKey = `${boardId}|${rowObj.id}|${colObj.id}`;
      const isActive = App.activeCounterKey === cKey;
      const met = cell.goal > 0 && cell.value >= cell.goal;
      const valText = cell.goal > 0 ? `${cell.value}/${cell.goal}` : `${cell.value}`;
      return `
        <div class="counter-wrap ${isActive ? 'active' : ''}" data-action="activate-counter" data-counter-key="${App.esc(cKey)}" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}" title="클릭 후 마우스 휠로 ±${cell.step} 증감">
          <button class="counter-btn" data-action="step-counter" data-delta="${-cell.step}" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}">−</button>
          <span class="counter-val ${met ? 'goal-met' : ''}">${App.esc(valText)}</span>
          <button class="counter-btn" data-action="step-counter" data-delta="${cell.step}" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}">+</button>
        </div>
      `;
    }

    if (cell.type === 'text') {
      return `<input type="text" class="text-cell-input" value="${App.esc(cell.text)}" placeholder="메모" data-input-cell="1" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}" />`;
    }
    return '';
  }

  function renderBoardCard(board) {
    const { rows, cols } = App.getBoardAxes(board);
    const boardCycle = App.getCycleById(board.cycleId || 'none');
    const borderTop = board.color ? `border-top:3px solid ${App.esc(board.color)};` : '';

    let bodyHtml = '';
    if (!board.collapsed) {
      if (!rows.length && !cols.length) {
        bodyHtml = `<div style="padding:20px;text-align:center;color:var(--text-muted);">행과 열을 추가해 표를 구성해 보세요.</div>`;
      } else {
        const ths = cols.map(col => {
          const cyc = col.cycleId ? App.getCycleById(col.cycleId) : null;
          const bg = col.color ? `background:${App.hexToRgba(col.color, 0.22)};` : '';
          const inner = col.isChar
            ? renderCharBadge(col.char, true)
            : `<div class="col-header-inner"><div class="col-header-top"><span>${App.esc(col.label)}</span><button class="header-gear" data-action="open-col-modal" data-board-id="${App.esc(board.id)}" data-col-id="${App.esc(col.id)}" title="열 설정">⚙</button></div>${cyc ? `<span class="cycle-pill">${App.esc(cyc.name)}</span>` : ''}</div>`;
          return `<th style="${bg}" data-ctx="col" data-board-id="${App.esc(board.id)}" data-col-id="${App.esc(col.id)}">${inner}</th>`;
        }).join('');

        const trs = rows.map(row => {
          const cyc = row.cycleId ? App.getCycleById(row.cycleId) : null;
          const bg = row.color ? `background:${App.hexToRgba(row.color, 0.22)};` : '';
          const rh = row.isChar
            ? `<div class="header-inner">${renderCharBadge(row.char, false)}<button class="header-gear" data-action="open-row-modal" data-board-id="${App.esc(board.id)}" data-row-id="${App.esc(row.id)}" title="행 설정">⚙</button></div>`
            : `<div class="header-inner"><div><div>${App.esc(row.label)}</div>${cyc ? `<div class="cycle-pill">${App.esc(cyc.name)}</div>` : ''}</div><button class="header-gear" data-action="open-row-modal" data-board-id="${App.esc(board.id)}" data-row-id="${App.esc(row.id)}" title="행 설정">⚙</button></div>`;

          const tds = cols.map(col => {
            const cell = App.getResolvedCell(board, row, col);
            const effColor = App.getEffectiveColor(board, row, col, cell);
            const cbg = effColor ? `background:${App.hexToRgba(effColor, 0.16)};` : '';
            return `<td class="todo-cell" style="${cbg}" data-ctx="cell" data-board-id="${App.esc(board.id)}" data-row-id="${App.esc(row.id)}" data-col-id="${App.esc(col.id)}">${renderCellInner(board.id, row, col, cell)}</td>`;
          }).join('');

          return `<tr><th class="row-header" style="${bg}" data-ctx="row" data-board-id="${App.esc(board.id)}" data-row-id="${App.esc(row.id)}">${rh}</th>${tds}</tr>`;
        }).join('');

        bodyHtml = `<div class="table-wrap"><table class="todo-table"><thead><tr><th class="corner-cell"></th>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
      }
    }

    const canAddRow = board.type === 'custom' || (board.type === 'roster' && board.orientation === 'char-col');
    const canAddCol = board.type === 'custom' || (board.type === 'roster' && board.orientation === 'char-row');

    return `
      <section class="board-card" data-board-id="${App.esc(board.id)}" style="${borderTop}">
        <div class="board-header" data-ctx="board" data-board-id="${App.esc(board.id)}">
          <div class="board-header-left">
            <span class="drag-handle" title="드래그하여 표 순서 변경">⋮⋮</span>
            <h2 class="board-title">${App.esc(board.title)}</h2>
            <span class="board-meta-tag">${board.type === 'roster' ? '원정대 연동' : '자유 표'}</span>
            ${boardCycle ? `<span class="board-meta-tag">기본: ${App.esc(boardCycle.name)}</span>` : ''}
          </div>
          <div class="board-actions">
            ${canAddRow ? `<button class="btn btn-sm" data-action="quick-add-row" data-board-id="${App.esc(board.id)}">+ 행</button>` : ''}
            ${canAddCol ? `<button class="btn btn-sm" data-action="quick-add-col" data-board-id="${App.esc(board.id)}">+ 열</button>` : ''}
            <button class="btn btn-sm btn-icon" data-action="toggle-collapse" data-board-id="${App.esc(board.id)}">${board.collapsed ? '▾' : '▴'}</button>
            <button class="btn btn-sm btn-icon" data-action="open-board-modal" data-board-id="${App.esc(board.id)}" title="표 설정">⚙</button>
          </div>
        </div>
        ${bodyHtml}
      </section>
    `;
  }

  function bindBoardDrag() {
    document.querySelectorAll('.board-card').forEach(card => {
      const handle = card.querySelector('.drag-handle');
      handle?.addEventListener('mousedown', () => card.setAttribute('draggable', 'true'));
      handle?.addEventListener('mouseup', () => card.removeAttribute('draggable'));

      card.addEventListener('dragstart', e => {
        dragBoardId = card.dataset.boardId;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragBoardId);
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        card.removeAttribute('draggable');
        document.querySelectorAll('.board-card.drag-over').forEach(el => el.classList.remove('drag-over'));
        dragBoardId = null;
      });
      card.addEventListener('dragover', e => {
        if (!dragBoardId || dragBoardId === card.dataset.boardId) return;
        e.preventDefault();
        card.classList.add('drag-over');
      });
      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
      card.addEventListener('drop', e => {
        e.preventDefault();
        card.classList.remove('drag-over');
        const targetId = card.dataset.boardId;
        if (!dragBoardId || dragBoardId === targetId) return;
        const from = App.state.boards.findIndex(b => b.id === dragBoardId);
        const to = App.state.boards.findIndex(b => b.id === targetId);
        if (from < 0 || to < 0) return;
        const [moved] = App.state.boards.splice(from, 1);
        App.state.boards.splice(to, 0, moved);
        App.save();
        App.renderBoards();
      });
    });
  }

  App.renderBoards = () => {
    const container = document.getElementById('boards-container');
    if (!container) return;
    if (!App.state.boards.length) {
      container.innerHTML = `<div class="empty-state"><p style="font-weight:700;margin:0 0 8px;">아직 생성된 숙제 표가 없습니다.</p><button class="btn btn-primary" data-action="open-add-board">+ 첫 표 만들기</button></div>`;
      return;
    }
    container.innerHTML = App.state.boards.map(renderBoardCard).join('');
    bindBoardDrag();
  };

  App.refreshCell = (boardId, rowId, colId) => {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;
    const td = document.querySelector(`td.todo-cell[data-board-id="${CSS.escape(boardId)}"][data-row-id="${CSS.escape(rowId)}"][data-col-id="${CSS.escape(colId)}"]`);
    if (!td) return;
    const cell = App.getResolvedCell(board, r, c);
    const effColor = App.getEffectiveColor(board, r, c, cell);
    td.style.background = effColor ? App.hexToRgba(effColor, 0.16) : '';
    td.innerHTML = renderCellInner(boardId, r, c, cell);
  };

  /* Context Menu */
  App.openContextMenu = (x, y, items) => {
    const menu = document.getElementById('ctx-menu');
    menu.innerHTML = '';
    items.forEach(item => {
      if (item.sep) {
        const hr = document.createElement('div'); hr.className = 'ctx-sep'; menu.appendChild(hr);
      } else if (item.title) {
        const t = document.createElement('div'); t.className = 'ctx-title'; t.textContent = item.title; menu.appendChild(t);
      } else {
        const btn = document.createElement('button');
        btn.className = `ctx-item${item.danger ? ' danger' : ''}`;
        btn.textContent = item.label;
        btn.addEventListener('click', () => { App.closeContextMenu(); item.onClick(); });
        menu.appendChild(btn);
      }
    });
    menu.classList.add('open');
    const rect = menu.getBoundingClientRect();
    menu.style.left = `${Math.min(x, window.innerWidth - rect.width - 8)}px`;
    menu.style.top = `${Math.min(y, window.innerHeight - rect.height - 8)}px`;
  };

  App.closeContextMenu = () => document.getElementById('ctx-menu')?.classList.remove('open');
})();