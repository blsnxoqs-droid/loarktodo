(() => {
  'use strict';

  const App = window.App;
  let dragState = { kind: null, boardId: null, id: null };
  let lastSyncedScrollLeft = 0;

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

  App.renderAxisIcon = (icon, colorMode = 'original') => {
    const val = String(icon || '').trim();
    if (!val) return '';
    const cls = colorMode === 'mono' ? 'icon-mono'
      : colorMode === 'invert-dark' ? 'icon-invert-dark'
      : colorMode === 'invert-light' ? 'icon-invert-light' : '';

    if (val.startsWith('<svg')) {
      return `<span class="axis-icon-box ${cls}">${val}</span>`;
    }
    if (/^(https?:\/\/|data:image\/|\/|\.\/|\.\.\/)/i.test(val)) {
      return `<span class="axis-icon-box ${cls}"><img src="${App.esc(val)}" alt="" loading="lazy" /></span>`;
    }
    return `<span class="axis-icon-box axis-icon-emoji">${App.esc(val)}</span>`;
  };

  function renderCharBadge(char, centered = false) {
    const star = char.isGold ? `<span class="gold-star" title="주력 캐릭터 (6캐릭 표시)">★</span>` : '';
    const lvlHtml = char.itemLevel ? `<div class="char-sub">Lv.${App.esc(char.itemLevel)}</div>` : '';
    const cpHtml = char.combatPower ? `<div class="char-sub combat-power" title="전투력">⚔ ${App.esc(char.combatPower)}</div>` : '';
    const memoHtml = char.memo
      ? `<div class="char-memo-tag" data-action="edit-char-memo" data-char-id="${App.esc(char.id)}" title="${App.esc(char.memo)}">📝 ${App.esc(char.memo)}</div>`
      : '';

    return `
      <div class="char-badge ${centered ? 'is-center' : ''}">
        <div class="char-top-row">
          ${App.renderClassIcon(char.className)}
          ${star}
          <span class="char-name">${App.esc(char.name)}</span>
        </div>
        ${lvlHtml}
        ${cpHtml}
        ${memoHtml}
      </div>
    `;
  }

  function renderCheckboxButtons(boardId, rowId, colId, cell) {
    return cell.checks.map((st, idx) => {
      const cls = st === 1 ? 'state-done' : st === 2 ? 'state-mid' : st === 3 ? 'state-skip' : '';
      const svg = st === 1
        ? `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 8.5 6.5 12 13 4.5"/></svg>`
        : st === 2
        ? `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="3.5" y1="8" x2="12.5" y2="8"/></svg>`
        : st === 3
        ? `<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3.8" y="2.2" width="3" height="11.6" rx="0.7"/><rect x="9.2" y="2.2" width="3" height="11.6" rx="0.7"/></svg>` : '';
      return `<button class="cb-btn ${cls}" data-action="toggle-cb" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowId)}" data-col-id="${App.esc(colId)}" data-idx="${idx}" title="클릭: 완료(✓) / Alt+클릭: 중간(-) / Alt+우클릭: 스킵(⏸) / Shift+클릭: 포인트">${svg}</button>`;
    }).join('');
  }

  function renderSubTextInput(boardId, rowId, colId, cell) {
    if (!cell.showSubText) return '';
    return `<input type="text" class="sub-text-input" value="${App.esc(cell.subText)}" placeholder="메모" data-subtext-cell="1" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowId)}" data-col-id="${App.esc(colId)}" />`;
  }

  function renderCellInner(boardId, rowObj, colObj, cell) {
    if (cell.type === 'empty') return `<span style="opacity:.2;">·</span>`;

    const subHtml = renderSubTextInput(boardId, rowObj.id, colObj.id, cell);

    if (cell.type === 'checkbox') {
      const cbHtml = `<div class="cb-group">${renderCheckboxButtons(boardId, rowObj.id, colObj.id, cell)}</div>`;
      return subHtml ? `<div class="cell-stack">${cbHtml}${subHtml}</div>` : cbHtml;
    }

    if (cell.type === 'rest') {
      let barsHtml = '';
      if (cell.restMax > 0) {
        const unitBase = cell.restGain > 0 ? cell.restGain : (cell.restMax >= 20 ? 20 : cell.restMax);
        const segCount = Math.min(5, Math.max(1, Math.ceil(App.round2(cell.restMax / Math.max(0.01, unitBase)))));
        const segUnit = cell.restMax / segCount;
        const segs = [];
        for (let i = 0; i < segCount; i++) {
          const fill = Math.max(0, Math.min(100, ((cell.rest - i * segUnit) / segUnit) * 100));
          segs.push(`<span class="rest-seg"><span class="rest-seg-fill" style="display:block;width:${fill}%;"></span></span>`);
        }
        barsHtml = `<span class="rest-bars">${segs.join('')}</span>`;
      }
      const restTitle = cell.restMax > 0
        ? `휴식 게이지 ${cell.rest}/${cell.restMax} (클릭하여 수정)`
        : '휴식 게이지 최대치 0 (우클릭 설정에서 변경)';
      const restHtml = `
        <div class="rest-cell">
          <div class="cb-group">${renderCheckboxButtons(boardId, rowObj.id, colObj.id, cell)}</div>
          <div class="rest-bar-wrap" data-action="edit-rest" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}" title="${App.esc(restTitle)}">
            ${barsHtml}
            <span class="rest-num">${App.esc(cell.rest)}</span>
          </div>
        </div>
      `;
      return subHtml ? `<div class="cell-stack">${restHtml}${subHtml}</div>` : restHtml;
    }

    if (cell.type === 'counter') {
      const hasMax = cell.max !== null && cell.max !== undefined;
      const atMin = cell.value <= cell.min;
      const atMax = hasMax && cell.value >= cell.max;
      const met = hasMax && cell.value >= cell.max && cell.max > cell.min;
      const valText = hasMax ? `${cell.value}/${cell.max}` : `${cell.value}`;

      let gaugeHtml = '';
      if (cell.showGauge && hasMax && cell.max > cell.min) {
        const range = App.round2(cell.max - cell.min);
        const blocks = Math.min(5, Math.max(1, Math.ceil(App.round2(range / Math.max(0.01, cell.step)))));
        const unit = range / blocks;
        const prog = cell.value - cell.min;
        const bList = [];
        for (let i = 0; i < blocks; i++) {
          const pct = Math.max(0, Math.min(100, ((prog - i * unit) / unit) * 100));
          bList.push(`<span class="seg-block ${pct >= 100 ? 'full' : ''}"><span class="seg-block-fill" style="display:block;width:${pct}%;"></span></span>`);
        }
        gaugeHtml = `<div class="seg-gauge">${bList.join('')}</div>`;
      }

      const stepDown = App.round2(-cell.step);
      const stepUp = App.round2(cell.step);
      const cntHtml = `
        <div class="counter-stack">
          <div class="counter-wrap" title="칸 아무 데나 클릭 후 마우스 휠로 ±${cell.step} 증감 / Shift+클릭: 포인트">
            <button class="counter-btn ${atMin ? 'at-limit' : ''}" data-action="step-counter" data-delta="${stepDown}" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}">−</button>
            <span class="counter-val ${met ? 'goal-met' : ''}">${App.esc(valText)}</span>
            <button class="counter-btn ${atMax ? 'at-limit' : ''}" data-action="step-counter" data-delta="${stepUp}" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}">+</button>
          </div>
          ${gaugeHtml}
        </div>
      `;
      return subHtml ? `<div class="cell-stack">${cntHtml}${subHtml}</div>` : cntHtml;
    }

    if (cell.type === 'text') {
      return `<input type="text" class="text-cell-input" value="${App.esc(cell.text)}" placeholder="메모" data-input-cell="1" data-board-id="${App.esc(boardId)}" data-row-id="${App.esc(rowObj.id)}" data-col-id="${App.esc(colObj.id)}" />`;
    }
    return '';
  }

  function isCharCompleted(board, chAxis, taskAxes) {
    let hasCheckable = false;
    for (const tAxis of taskAxes) {
      const r = board.orientation === 'char-col' ? tAxis : chAxis;
      const c = board.orientation === 'char-col' ? chAxis : tAxis;
      const cell = App.getResolvedCell(board, r, c);
      if (cell.type === 'checkbox' || cell.type === 'rest') {
        hasCheckable = true;
        if (cell.checks.some(v => v === 0 || v === 2)) return false;
      }
    }
    return hasCheckable;
  }

  function getDividerProps(item, axis) {
    const w = Math.max(0, Math.min(16, Number(item?.dividerWidth) || 0));
    if (w <= 0) return { cls: '', style: '' };
    const cls = axis === 'row' ? 'has-row-divider' : 'has-col-divider';
    const prefix = axis === 'row' ? '--row-div' : '--col-div';
    const colorPart = item.dividerColor ? `${prefix}-color:${App.esc(item.dividerColor)};` : '';
    return { cls, style: `${prefix}-w:${w}px;${colorPart}` };
  }

  const HEADER_TITLE = '드래그: 이동 · 더블클릭: 일괄완료 · Alt+클릭: 일괄중간 · Alt+우클릭: 일괄스킵 · Shift+클릭: 일괄포인트 · 우클릭: 설정 · Ctrl+좌/우클릭: 복붙';

  function renderBoardCard(board) {
    const axes = App.getBoardAxes(board);
    let { rows, cols } = axes;
    const st = App.state.settings;
    const doneCharIds = new Set();

    if (board.type === 'roster') {
      const charList = board.orientation === 'char-col' ? cols : rows;
      const taskList = board.orientation === 'char-col' ? rows : cols;
      charList.forEach(ch => { if (isCharCompleted(board, ch, taskList)) doneCharIds.add(ch.id); });
      if (st.hideCompleted) {
        if (board.orientation === 'char-col') cols = cols.filter(c => !doneCharIds.has(c.id));
        else rows = rows.filter(r => !doneCharIds.has(r.id));
      }
    }

    const boardCycle = App.getCycleById(board.cycleId || 'none');
    const borderTop = board.color ? `border-top:2.5px solid ${App.esc(board.color)};` : '';
    const titleStyle = board.color ? `color:${App.esc(board.color)};` : '';

    let bodyHtml = '';
    if (!board.collapsed) {
      if (!rows.length && !cols.length) {
        bodyHtml = `<div style="padding:20px;text-align:center;color:var(--text-muted);">표시할 항목이 없습니다.</div>`;
      } else {
        const isStretch = !!board.stretchCols;
        const headerW = Number(board.headerWidth) > 0
          ? Number(board.headerWidth)
          : (board.type === 'roster' && board.orientation === 'char-row' ? 165 : 145);
        const headerH = Number(board.headerHeight) > 0 ? Number(board.headerHeight) : 0;
        const headerHStyle = headerH > 0 ? `height:${headerH}px;` : '';
        const boardColW = Number(board.defaultColWidth) > 0 ? Number(board.defaultColWidth) : 0;
        const boardRowH = Number(board.defaultRowHeight) > 0 ? Number(board.defaultRowHeight) : 0;
        const colEls = [`<col style="width:${headerW}px;" />`];
        let totalW = headerW;

        cols.forEach(col => {
          const customW = Number(col.width) || 0;
          const fallbackW = boardColW || (
            col.isChar ? 108
              : col.defaultCell?.type === 'text' ? 130
              : (col.defaultCell?.type === 'counter' || col.defaultCell?.type === 'rest') ? 96
              : 84
          );
          if (customW > 0) {
            colEls.push(`<col style="width:${customW}px;" />`);
            totalW += customW;
          } else if (isStretch) {
            colEls.push(`<col />`);
            totalW += fallbackW;
          } else {
            colEls.push(`<col style="width:${fallbackW}px;" />`);
            totalW += fallbackW;
          }
        });

        const tableStyle = isStretch ? `min-width:${totalW}px;` : `width:${totalW}px;`;
        const tableCls = isStretch ? 'todo-table mode-stretch' : 'todo-table';

        const hRowDiv = getDividerProps({ dividerWidth: board.headerRowDividerWidth, dividerColor: board.headerRowDividerColor }, 'row');
        const hColDiv = getDividerProps({ dividerWidth: board.headerColDividerWidth, dividerColor: board.headerColDividerColor }, 'col');
        const colDivMap = cols.map(col => getDividerProps(col, 'col'));

        const ths = cols.map((col, ci) => {
          const cyc = col.cycleId ? App.getCycleById(col.cycleId) : null;
          const accentCls = col.color ? 'has-col-accent' : '';
          const accentStyle = col.color ? `--col-accent:${App.esc(col.color)};` : '';
          const dim = st.dimCompleted && col.isChar && doneCharIds.has(col.id) ? 'char-dimmed' : '';
          const cDiv = colDivMap[ci];
          const inner = col.isChar
            ? renderCharBadge(col.char, true)
            : `<div class="col-header-inner">
                <div class="axis-col-top">${App.renderAxisIcon(col.icon, col.iconMode)}<span class="col-label-text" title="${App.esc(col.label)}">${App.esc(col.label)}</span></div>
                ${cyc ? `<span class="cycle-pill">${App.esc(cyc.name)}</span>` : ''}
              </div>`;
          return `<th draggable="true" class="${accentCls} ${dim} ${cDiv.cls}" style="${accentStyle}${cDiv.style}" data-ctx="col" data-board-id="${App.esc(board.id)}" data-col-id="${App.esc(col.id)}" title="${HEADER_TITLE}">${inner}<span class="col-resizer" data-resize-col="${App.esc(col.id)}" data-board-id="${App.esc(board.id)}" title="드래그: 가로 폭 조절 / 더블클릭: 내용 맞춤 ↔ 초기화"></span></th>`;
        }).join('');

        const trs = rows.map(row => {
          const cyc = row.cycleId ? App.getCycleById(row.cycleId) : null;
          const accentCls = row.color ? 'has-row-accent' : '';
          const accentStyle = row.color ? `--row-accent:${App.esc(row.color)};` : '';
          const rowDim = st.dimCompleted && row.isChar && doneCharIds.has(row.id) ? 'char-dimmed' : '';
          const effRowH = Number(row.height) > 0 ? Number(row.height) : boardRowH;
          const rowHStyle = effRowH > 0 ? `height:${effRowH}px;` : '';
          const rDiv = getDividerProps(row, 'row');
          const rh = row.isChar
            ? renderCharBadge(row.char, false)
            : `<div class="axis-header-row">${App.renderAxisIcon(row.icon, row.iconMode)}<div class="header-label-wrap"><div class="row-label-text" title="${App.esc(row.label)}">${App.esc(row.label)}</div>${cyc ? `<div class="cycle-pill">${App.esc(cyc.name)}</div>` : ''}</div></div>`;

          const tds = cols.map((col, ci) => {
            const cell = App.getResolvedCell(board, row, col);
            const effCellColor = App.getEffectiveCellColor(board, row, col, cell);
            const cellColorCls = effCellColor ? 'has-cell-color' : '';
            const cellColorStyle = effCellColor ? `--cell-accent:${App.esc(effCellColor)};` : '';
            const colDim = st.dimCompleted && col.isChar && doneCharIds.has(col.id) ? 'char-dimmed' : '';
            const clickableCls = (cell.type === 'checkbox' || cell.type === 'rest' || cell.type === 'counter') ? 'is-clickable' : '';
            const activeCls = (cell.type === 'counter' && App.activeCounterKey === `${board.id}|${row.id}|${col.id}`) ? 'counter-active' : '';
            const cDiv = colDivMap[ci];
            return `<td class="todo-cell ${cellColorCls} ${colDim} ${clickableCls} ${activeCls} ${cDiv.cls}" style="${cellColorStyle}${cDiv.style}" data-ctx="cell" data-cell-type="${App.esc(cell.type)}" data-board-id="${App.esc(board.id)}" data-row-id="${App.esc(row.id)}" data-col-id="${App.esc(col.id)}">${renderCellInner(board.id, row, col, cell)}</td>`;
          }).join('');

          return `<tr class="${rowDim} ${rDiv.cls}" style="${rowHStyle}${rDiv.style}" data-board-id="${App.esc(board.id)}" data-row-id="${App.esc(row.id)}"><th draggable="true" class="row-header ${accentCls} ${hColDiv.cls}" style="${accentStyle}${hColDiv.style}" data-ctx="row" data-board-id="${App.esc(board.id)}" data-row-id="${App.esc(row.id)}" title="${HEADER_TITLE}">${rh}<span class="row-resizer" data-resize-row="${App.esc(row.id)}" data-board-id="${App.esc(board.id)}" title="드래그: 행 높이 조절 / 더블클릭: 자동 높이 초기화"></span></th>${tds}</tr>`;
        }).join('');

        bodyHtml = `
          <div class="table-wrap">
            <table class="${tableCls}" style="${tableStyle}">
              <colgroup>${colEls.join('')}</colgroup>
              <thead>
                <tr class="${hRowDiv.cls}" style="${headerHStyle}${hRowDiv.style}">
                  <th class="corner-cell ${hColDiv.cls}" style="${hColDiv.style}" data-ctx="corner" data-board-id="${App.esc(board.id)}" title="우클릭: 제목칸 크기 · 구분선 설정"><span class="col-resizer" data-resize-corner="1" data-board-id="${App.esc(board.id)}" title="드래그: 행 제목칸 가로 폭 조절 / 더블클릭: 내용 맞춤 ↔ 초기화"></span><span class="row-resizer" data-resize-header-row="1" data-board-id="${App.esc(board.id)}" title="드래그: 열 제목칸 세로 높이 조절 / 더블클릭: 자동 높이 초기화"></span></th>
                  ${ths}
                </tr>
              </thead>
              <tbody>${trs}</tbody>
            </table>
          </div>
        `;
      }
    }

    const canAddRow = board.type === 'custom' || (board.type === 'roster' && board.orientation === 'char-col');
    const canAddCol = board.type === 'custom' || (board.type === 'roster' && board.orientation === 'char-row');

    return `
      <section class="board-card" data-board-id="${App.esc(board.id)}" style="${borderTop}">
        <div class="board-header" data-ctx="board" data-board-id="${App.esc(board.id)}">
          <div class="board-header-left">
            <span class="drag-handle" title="드래그하여 표 순서 변경">⋮⋮</span>
            <h2 class="board-title" style="${titleStyle}">${App.esc(board.title)}</h2>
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

  function clearDropIndicators() {
    document.querySelectorAll('.drag-over, .drop-row-before, .drop-row-after, .drop-col-before, .drop-col-after, .dragging')
      .forEach(el => el.classList.remove('drag-over', 'drop-row-before', 'drop-row-after', 'drop-col-before', 'drop-col-after', 'dragging'));
  }

  function measureAutoFitWidth(table, colIdx) {
    const minW = colIdx === 0 ? 60 : 46;
    const maxCap = 360;
    let maxW = minW;

    const probe = document.createElement('div');
    probe.className = 'measure-probe';
    document.body.appendChild(probe);

    try {
      for (const row of table.rows) {
        const cell = row.cells[colIdx];
        if (!cell || cell.classList.contains('corner-cell')) continue;

        const cs = getComputedStyle(cell);
        const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const borderX = (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);

        probe.innerHTML = '';
        const box = document.createElement('div');
        box.style.display = 'inline-block';
        box.style.whiteSpace = 'nowrap';
        box.style.fontSize = cs.fontSize;
        box.style.fontWeight = cs.fontWeight;
        box.style.lineHeight = cs.lineHeight;

        const origInputs = Array.from(cell.querySelectorAll('input.text-cell-input, input.sub-text-input'));
        const clone = cell.cloneNode(true);
        clone.querySelectorAll('.col-resizer, .row-resizer').forEach(el => el.remove());

        const cloneInputs = Array.from(clone.querySelectorAll('input.text-cell-input, input.sub-text-input'));
        origInputs.forEach((inp, i) => {
          const cInp = cloneInputs[i];
          if (!cInp) return;
          const inpCs = getComputedStyle(inp);
          const span = document.createElement('span');
          span.style.display = 'inline-block';
          span.style.fontFamily = inpCs.fontFamily;
          span.style.fontSize = inpCs.fontSize;
          span.style.fontWeight = inpCs.fontWeight;
          span.style.letterSpacing = inpCs.letterSpacing;
          span.style.paddingLeft = inpCs.paddingLeft;
          span.style.paddingRight = inpCs.paddingRight;
          span.style.borderLeftWidth = inpCs.borderLeftWidth;
          span.style.borderRightWidth = inpCs.borderRightWidth;
          span.style.borderStyle = 'solid';
          span.textContent = inp.value || inp.placeholder || '';
          cInp.replaceWith(span);
        });

        while (clone.firstChild) box.appendChild(clone.firstChild);
        probe.appendChild(box);

        const needed = Math.ceil(box.getBoundingClientRect().width + padX + borderX + 4);
        if (needed > maxW) maxW = needed;
      }
    } finally {
      probe.remove();
    }

    return Math.max(minW, Math.min(maxCap, maxW));
  }

  function bindScrollSync(container) {
    const wraps = Array.from(container.querySelectorAll('.table-wrap'));
    wraps.forEach(wrap => {
      wrap._lastScrollLeft = wrap.scrollLeft;
      wrap._syncedLeft = wrap.scrollLeft;
      wrap._syncedAt = 0;

      wrap.addEventListener('scroll', () => {
        const curLeft = wrap.scrollLeft;
        if (!App.state.settings.syncScrollX) {
          wrap._lastScrollLeft = curLeft;
          return;
        }
        const now = performance.now();
        if (now - wrap._syncedAt < 150 && Math.abs(curLeft - wrap._syncedLeft) <= 1.5) {
          wrap._lastScrollLeft = curLeft;
          return;
        }
        if (Math.abs(curLeft - wrap._lastScrollLeft) < 0.5) return;

        wrap._lastScrollLeft = curLeft;
        lastSyncedScrollLeft = curLeft;

        wraps.forEach(other => {
          if (other === wrap) return;
          const maxLeft = Math.max(0, other.scrollWidth - other.clientWidth);
          if (maxLeft <= 0) return;
          const target = Math.min(curLeft, maxLeft);
          if (Math.abs(other.scrollLeft - target) <= 0.5) return;
          other._syncedLeft = target;
          other._syncedAt = now;
          other.scrollLeft = target;
          const actual = other.scrollLeft;
          other._lastScrollLeft = actual;
          other._syncedLeft = actual;
        });
      }, { passive: true });
    });
  }

  function bindDragAndResize() {
    // 1. Board Card Drag
    document.querySelectorAll('.board-card').forEach(card => {
      const handle = card.querySelector('.drag-handle');
      handle?.addEventListener('mousedown', () => card.setAttribute('draggable', 'true'));
      handle?.addEventListener('mouseup', () => card.removeAttribute('draggable'));

      card.addEventListener('dragstart', e => {
        if (e.target !== card) return;
        dragState = { kind: 'board', boardId: card.dataset.boardId, id: card.dataset.boardId };
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragState.id);
      });
      card.addEventListener('dragend', () => {
        card.removeAttribute('draggable');
        clearDropIndicators();
        dragState = { kind: null, boardId: null, id: null };
      });
      card.addEventListener('dragover', e => {
        if (dragState.kind !== 'board' || dragState.id === card.dataset.boardId) return;
        e.preventDefault();
        card.classList.add('drag-over');
      });
      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
      card.addEventListener('drop', e => {
        if (dragState.kind !== 'board' || dragState.id === card.dataset.boardId) return;
        e.preventDefault();
        clearDropIndicators();
        const rect = card.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        if (App.moveItemById(App.state.boards, dragState.id, card.dataset.boardId, after)) {
          App.save(); App.renderBoards();
        }
      });
    });

    // 2. Row Drag-and-Drop
    document.querySelectorAll('tbody tr[data-row-id]').forEach(tr => {
      const boardId = tr.dataset.boardId;
      const rowId = tr.dataset.rowId;
      const th = tr.querySelector('th.row-header');
      if (!th) return;

      th.addEventListener('dragstart', e => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('button, input, .row-resizer, .char-memo-tag')) {
          e.preventDefault();
          return;
        }
        e.stopPropagation();
        dragState = { kind: 'row', boardId, id: rowId };
        tr.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', rowId);
      });
      th.addEventListener('dragend', () => {
        clearDropIndicators();
        dragState = { kind: null, boardId: null, id: null };
      });
      tr.addEventListener('dragover', e => {
        if (dragState.kind !== 'row' || dragState.boardId !== boardId || dragState.id === rowId) return;
        e.preventDefault();
        document.querySelectorAll('.drop-row-before, .drop-row-after').forEach(el => {
          if (el !== tr) el.classList.remove('drop-row-before', 'drop-row-after');
        });
        const rect = tr.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        tr.classList.toggle('drop-row-before', !after);
        tr.classList.toggle('drop-row-after', after);
      });
      tr.addEventListener('dragleave', () => tr.classList.remove('drop-row-before', 'drop-row-after'));
      tr.addEventListener('drop', e => {
        if (dragState.kind !== 'row' || dragState.boardId !== boardId || dragState.id === rowId) return;
        e.preventDefault();
        clearDropIndicators();
        const rect = tr.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        const board = App.state.boards.find(b => b.id === boardId);
        if (!board) return;
        const targetArr = (board.type === 'roster' && board.orientation === 'char-row') ? App.state.characters : board.rows;
        if (App.moveItemById(targetArr, dragState.id, rowId, after)) {
          App.save(); App.renderAll();
        }
      });
    });

    // 3. Column Drag-and-Drop
    document.querySelectorAll('thead th[data-ctx="col"]').forEach(th => {
      const boardId = th.dataset.boardId;
      const colId = th.dataset.colId;

      th.addEventListener('dragstart', e => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('button, input, .col-resizer, .char-memo-tag')) {
          e.preventDefault();
          return;
        }
        e.stopPropagation();
        dragState = { kind: 'col', boardId, id: colId };
        th.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', colId);
      });
      th.addEventListener('dragend', () => {
        clearDropIndicators();
        dragState = { kind: null, boardId: null, id: null };
      });
      th.addEventListener('dragover', e => {
        if (dragState.kind !== 'col' || dragState.boardId !== boardId || dragState.id === colId) return;
        e.preventDefault();
        document.querySelectorAll('.drop-col-before, .drop-col-after').forEach(el => {
          if (el !== th) el.classList.remove('drop-col-before', 'drop-col-after');
        });
        const rect = th.getBoundingClientRect();
        const after = e.clientX > rect.left + rect.width / 2;
        th.classList.toggle('drop-col-before', !after);
        th.classList.toggle('drop-col-after', after);
      });
      th.addEventListener('dragleave', () => th.classList.remove('drop-col-before', 'drop-col-after'));
      th.addEventListener('drop', e => {
        if (dragState.kind !== 'col' || dragState.boardId !== boardId || dragState.id === colId) return;
        e.preventDefault();
        clearDropIndicators();
        const rect = th.getBoundingClientRect();
        const after = e.clientX > rect.left + rect.width / 2;
        const board = App.state.boards.find(b => b.id === boardId);
        if (!board) return;
        const targetArr = (board.type === 'roster' && board.orientation === 'char-col') ? App.state.characters : board.cols;
        if (App.moveItemById(targetArr, dragState.id, colId, after)) {
          App.save(); App.renderAll();
        }
      });
    });

    // 4. Column Edge Resize (3px 이상 드래그 · 더블클릭 시 내용 딱 맞춤 ↔ 기본값 초기화 토글)
    document.querySelectorAll('.col-resizer').forEach(handle => {
      handle.addEventListener('mousedown', e => {
        e.preventDefault(); e.stopPropagation();
        if (e.detail >= 2) return;
        const th = handle.closest('th');
        const table = th?.closest('table');
        const colEl = table?.querySelectorAll('colgroup col')[th.cellIndex];
        const board = App.state.boards.find(b => b.id === handle.dataset.boardId);
        if (!th || !table || !colEl || !board) return;

        const startX = e.clientX;
        const startW = th.getBoundingClientRect().width;
        const isStretch = !!board.stretchCols;
        const startTableW = parseFloat(isStretch ? table.style.minWidth : table.style.width) || table.getBoundingClientRect().width;
        let finalW = Math.round(startW);
        let moved = false;

        const onMove = ev => {
          const dx = ev.clientX - startX;
          if (!moved && Math.abs(dx) < 3) return;
          if (!moved) {
            moved = true;
            handle.classList.add('resizing');
          }
          finalW = Math.max(46, Math.round(startW + dx));
          colEl.style.width = `${finalW}px`;
          const nextTableW = Math.max(200, Math.round(startTableW + (finalW - startW)));
          if (isStretch) table.style.minWidth = `${nextTableW}px`;
          else table.style.width = `${nextTableW}px`;
        };
        const onUp = () => {
          handle.classList.remove('resizing');
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          if (!moved) return;
          if (handle.dataset.resizeCorner) {
            board.headerWidth = finalW;
          } else {
            const colId = handle.dataset.resizeCol;
            if (board.type === 'roster' && board.orientation === 'char-col') {
              board.charMeta[colId] = board.charMeta[colId] || {};
              board.charMeta[colId].width = finalW;
            } else {
              const item = board.cols.find(c => c.id === colId);
              if (item) item.width = finalW;
            }
          }
          App.save();
          App.renderBoards();
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      handle.addEventListener('dblclick', e => {
        e.preventDefault(); e.stopPropagation();
        const th = handle.closest('th');
        const table = th?.closest('table');
        const board = App.state.boards.find(b => b.id === handle.dataset.boardId);
        if (!th || !table || !board) return;

        const fitW = measureAutoFitWidth(table, th.cellIndex);
        let curStored = 0;

        if (handle.dataset.resizeCorner) {
          curStored = Number(board.headerWidth) || 0;
          const reset = curStored > 0 && Math.abs(curStored - fitW) <= 4;
          board.headerWidth = reset ? 0 : fitW;
          App.save(); App.renderBoards();
          App.toast(reset
            ? '행 제목칸 가로 폭을 기본값으로 초기화했습니다.'
            : `행 제목칸을 내용에 맞췄습니다 (${fitW}px) · 다시 더블클릭 시 초기화`);
          return;
        }

        const colId = handle.dataset.resizeCol;
        const isCharCol = board.type === 'roster' && board.orientation === 'char-col';
        if (isCharCol) {
          curStored = Number(board.charMeta[colId]?.width) || 0;
          const reset = curStored > 0 && Math.abs(curStored - fitW) <= 4;
          board.charMeta[colId] = board.charMeta[colId] || {};
          board.charMeta[colId].width = reset ? 0 : fitW;
          App.save(); App.renderBoards();
          App.toast(reset
            ? '열 가로 폭을 기본값으로 초기화했습니다.'
            : `열을 내용에 맞췄습니다 (${fitW}px) · 다시 더블클릭 시 초기화`);
        } else {
          const item = board.cols.find(c => c.id === colId);
          if (!item) return;
          curStored = Number(item.width) || 0;
          const reset = curStored > 0 && Math.abs(curStored - fitW) <= 4;
          item.width = reset ? 0 : fitW;
          App.save(); App.renderBoards();
          App.toast(reset
            ? '열 가로 폭을 기본값으로 초기화했습니다.'
            : `열을 내용에 맞췄습니다 (${fitW}px) · 다시 더블클릭 시 초기화`);
        }
      });
    });

    // 5. Row Edge Resize (3px 이상 드래그 · 더블클릭 시 자동 높이 초기화)
    document.querySelectorAll('.row-resizer').forEach(handle => {
      handle.addEventListener('mousedown', e => {
        e.preventDefault(); e.stopPropagation();
        if (e.detail >= 2) return;
        const tr = handle.closest('tr');
        const board = App.state.boards.find(b => b.id === handle.dataset.boardId);
        if (!tr || !board) return;

        const startY = e.clientY;
        const startH = tr.getBoundingClientRect().height;
        let finalH = Math.round(startH);
        let moved = false;

        const onMove = ev => {
          const dy = ev.clientY - startY;
          if (!moved && Math.abs(dy) < 3) return;
          if (!moved) {
            moved = true;
            handle.classList.add('resizing');
          }
          finalH = Math.max(26, Math.round(startH + dy));
          tr.style.height = `${finalH}px`;
        };
        const onUp = () => {
          handle.classList.remove('resizing');
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          if (!moved) return;
          if (handle.dataset.resizeHeaderRow) {
            board.headerHeight = finalH;
            App.save();
            return;
          }
          const rowId = handle.dataset.resizeRow;
          if (board.type === 'roster' && board.orientation === 'char-row') {
            board.charMeta[rowId] = board.charMeta[rowId] || {};
            board.charMeta[rowId].height = finalH;
          } else {
            const item = board.rows.find(r => r.id === rowId);
            if (item) item.height = finalH;
          }
          App.save();
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      handle.addEventListener('dblclick', e => {
        e.preventDefault(); e.stopPropagation();
        const board = App.state.boards.find(b => b.id === handle.dataset.boardId);
        if (!board) return;
        if (handle.dataset.resizeHeaderRow) {
          board.headerHeight = 0;
          App.save(); App.renderBoards();
          App.toast('열 제목칸 세로 높이를 자동으로 초기화했습니다.');
          return;
        }
        const rowId = handle.dataset.resizeRow;
        if (board.type === 'roster' && board.orientation === 'char-row') {
          if (board.charMeta[rowId]) board.charMeta[rowId].height = 0;
        } else {
          const item = board.rows.find(r => r.id === rowId);
          if (item) item.height = 0;
        }
        App.save(); App.renderBoards();
        App.toast('행 높이를 기본값으로 초기화했습니다.');
      });
    });
  }

  App.renderBoards = () => {
    const container = document.getElementById('boards-container');
    if (!container) return;

    const scrollMap = {};
    container.querySelectorAll('.board-card').forEach(card => {
      const wrap = card.querySelector('.table-wrap');
      if (wrap) scrollMap[card.dataset.boardId] = { left: wrap.scrollLeft, top: wrap.scrollTop };
    });

    if (!App.state.boards.length) {
      container.innerHTML = `<div class="empty-state"><p style="font-weight:700;margin:0 0 8px;">아직 생성된 숙제 표가 없습니다.</p><button class="btn btn-primary" data-action="open-add-board">+ 첫 표 만들기</button></div>`;
      return;
    }
    container.innerHTML = App.state.boards.map(renderBoardCard).join('');
    bindDragAndResize();

    container.querySelectorAll('.board-card').forEach(card => {
      const wrap = card.querySelector('.table-wrap');
      if (!wrap) return;
      const saved = scrollMap[card.dataset.boardId];
      if (saved) {
        wrap.scrollLeft = saved.left;
        wrap.scrollTop = saved.top;
      } else if (App.state.settings.syncScrollX && lastSyncedScrollLeft > 0) {
        wrap.scrollLeft = Math.min(lastSyncedScrollLeft, Math.max(0, wrap.scrollWidth - wrap.clientWidth));
      }
    });

    bindScrollSync(container);
  };

  App.renderAll = () => {
    App.renderTimers();
    App.renderQuickBar?.();
    App.renderServerFilterBar?.();
    App.renderMemoPanel?.();
    App.renderBoards();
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
    const effCellColor = App.getEffectiveCellColor(board, r, c, cell);
    td.dataset.cellType = cell.type;
    td.classList.toggle('is-clickable', cell.type === 'checkbox' || cell.type === 'rest' || cell.type === 'counter');
    td.classList.toggle('counter-active', cell.type === 'counter' && App.activeCounterKey === `${boardId}|${rowId}|${colId}`);
    td.classList.toggle('has-cell-color', !!effCellColor);
    if (effCellColor) td.style.setProperty('--cell-accent', effCellColor);
    else td.style.removeProperty('--cell-accent');
    td.innerHTML = renderCellInner(boardId, r, c, cell);
  };
})(); // render.js 끝