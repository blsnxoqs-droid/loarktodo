(() => {
  'use strict';

  const App = window.App;

  const AXIS_CELL_OVERRIDE_KEYS = [
    'type', 'count', 'step', 'min', 'max', 'resetDelta', 'defaultVal', 'showGauge',
    'restMax', 'restGain', 'restCost', 'showSubText', 'clearSubTextOnReset', 'clearOnReset'
  ];

  const DIVIDER_PRESETS = [0, 2, 3, 5, 8];

  function setOrInherit(obj, key, val, inheritedVal) {
    if (val === inheritedVal) delete obj[key];
    else obj[key] = val;
  }

  function clampSize(rawVal, min, max) {
    const n = parseInt(rawVal, 10) || 0;
    return n > 0 ? Math.max(min, Math.min(max, n)) : 0;
  }

  function cleanupAxisCells(board, axis, itemId) {
    if (!board.cells) return;
    const prefix = `${itemId}::`;
    const suffix = `::${itemId}`;
    Object.keys(board.cells).forEach(k => {
      if ((axis === 'row' && k.startsWith(prefix)) || (axis === 'col' && k.endsWith(suffix))) {
        delete board.cells[k];
      }
    });
  }

  function countAxisCellOverrides(board, axis, itemId) {
    if (!board.cells) return 0;
    const prefix = `${itemId}::`;
    const suffix = `::${itemId}`;
    let count = 0;
    Object.entries(board.cells).forEach(([k, cell]) => {
      if (!cell) return;
      if ((axis === 'row' && k.startsWith(prefix)) || (axis === 'col' && k.endsWith(suffix))) {
        if (AXIS_CELL_OVERRIDE_KEYS.some(key => cell[key] !== undefined)) count++;
      }
    });
    return count;
  }

  function clearAxisCellOverrides(board, axis, itemId) {
    if (!board.cells) return;
    const prefix = `${itemId}::`;
    const suffix = `::${itemId}`;
    Object.keys(board.cells).forEach(k => {
      if ((axis === 'row' && k.startsWith(prefix)) || (axis === 'col' && k.endsWith(suffix))) {
        const cell = board.cells[k];
        if (!cell) return;
        AXIS_CELL_OVERRIDE_KEYS.forEach(key => delete cell[key]);
        if (Object.keys(cell).length === 0) delete board.cells[k];
      }
    });
  }

  function buildDividerFields(axis, widthVal = 0, colorVal = '', prefix = 'ax_div', customLabel = '') {
    const curW = Math.max(0, Math.min(16, Number(widthVal) || 0));
    const posLabel = customLabel || (axis === 'row' ? '아래쪽 행 구분선' : '오른쪽 열 구분선');
    const presetsHtml = DIVIDER_PRESETS.map(px => `
      <button type="button" class="btn btn-sm ${curW === px ? 'btn-active' : ''}" data-div-preset="${px}" data-div-for="${prefix}">
        ${px === 0 ? '없음' : `${px}px`}
      </button>
    `).join('');

    return `
      <div class="sub-box">
        <div class="field-row">
          <div class="field" style="max-width:210px;">
            <label>${App.esc(posLabel)} 굵기 (px, 0=없음)</label>
            <input type="number" class="input" id="${prefix}_w" min="0" max="16" value="${curW}" />
          </div>
          <div class="field">
            <label>빠른 선택</label>
            <div class="quick-bar" id="${prefix}_presets">${presetsHtml}</div>
          </div>
        </div>
        ${App.buildColorField(`${prefix}_color`, colorVal || '', '구분선 색상 (비우면 테마 기본 구분선 색 자동 적용)')}
      </div>
    `;
  }

  function bindDividerFields(body, prefix = 'ax_div') {
    App.bindColorField(body, `${prefix}_color`);
    const wInp = body.querySelector(`#${prefix}_w`);
    const presetBtns = Array.from(body.querySelectorAll(`[data-div-for="${prefix}"]`));
    if (!wInp) return;

    const syncActive = () => {
      const val = Math.max(0, Math.min(16, parseInt(wInp.value, 10) || 0));
      presetBtns.forEach(btn => {
        btn.classList.toggle('btn-active', parseInt(btn.dataset.divPreset, 10) === val);
      });
    };

    wInp.addEventListener('input', syncActive);
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        wInp.value = btn.dataset.divPreset;
        syncActive();
      });
    });
  }

  function readDividerInputs(body, prefix = 'ax_div') {
    const rawW = parseInt(body.querySelector(`#${prefix}_w`)?.value, 10) || 0;
    const dividerWidth = rawW > 0 ? Math.max(1, Math.min(16, rawW)) : 0;
    const dividerColor = body.querySelector(`#${prefix}_color_text`)?.value.trim() || '';
    return { dividerWidth, dividerColor };
  }

  function parseRestInputs(body, prefix, isCellModal) {
    const count = Math.max(1, Math.min(20, parseInt(body.querySelector(`#${prefix}_rest_cnt`).value, 10) || 1));
    const restGain = Math.max(0, App.parseNum(body.querySelector(`#${prefix}_rest_gain`).value, 0));
    const restCost = Math.max(0, App.parseNum(body.querySelector(`#${prefix}_rest_cost`).value, 0));
    const restMax = Math.max(0, App.parseNum(body.querySelector(`#${prefix}_rest_max`).value, 0));
    const out = { count, restGain, restCost, restMax };
    if (isCellModal) {
      out.rest = App.round2(Math.max(0, Math.min(restMax, App.parseNum(body.querySelector(`#${prefix}_rest_cur`).value, 0))));
    }
    return out;
  }

  function parseCounterInputs(body, prefix, isCellModal) {
    const min = App.parseNum(body.querySelector(`#${prefix}_cnt_min`).value, 0);
    const maxStr = body.querySelector(`#${prefix}_cnt_max`).value.trim();
    const parsedMax = maxStr === '' ? null : Number(maxStr);
    const max = (parsedMax === null || !Number.isFinite(parsedMax)) ? null : Math.max(min, App.round2(parsedMax));
    const resetDelta = App.parseNum(body.querySelector(`#${prefix}_cnt_rdelta`).value, 0);
    const defaultVal = App.clampCounter(App.parseNum(body.querySelector(`#${prefix}_cnt_def`).value, min), min, max);
    const rawStep = App.parseNum(body.querySelector(`#${prefix}_cnt_step`).value, 1);
    const step = rawStep > 0 ? Math.max(0.01, rawStep) : 1;
    const showGauge = body.querySelector(`#${prefix}_cnt_gauge`).checked;

    const out = { min, max, resetDelta, defaultVal, step, showGauge };
    if (isCellModal) {
      out.value = App.clampCounter(App.parseNum(body.querySelector(`#${prefix}_cnt_val`).value, defaultVal), min, max);
    }
    return out;
  }

  function renderOrientOptions(type, selected) {
    if (type === 'roster') {
      return `
        <option value="char-col" ${selected === 'char-col' ? 'selected' : ''}>열(가로): 캐릭터별 / 행(세로): 숙제별 — 기본</option>
        <option value="char-row" ${selected === 'char-row' ? 'selected' : ''}>행(세로): 캐릭터별 / 열(가로): 숙제별</option>
      `;
    }
    return `
      <option value="char-col" ${selected === 'char-col' ? 'selected' : ''}>열(가로): 항목 / 행(세로): 숙제·속성 — 가로 배치</option>
      <option value="char-row" ${selected === 'char-row' ? 'selected' : ''}>행(세로): 항목 / 열(가로): 숙제·속성 — 세로 배치</option>
    `;
  }

  App.openBoardModal = (boardId = null) => {
    const isNew = !boardId;
    const board = isNew
      ? {
          title: '새 숙제 표', type: 'roster', orientation: 'char-col',
          headerWidth: 0, headerHeight: 0, defaultColWidth: 0, defaultRowHeight: 0,
          stretchCols: false, color: '', cellColor: '', cycleId: 'weekly'
        }
      : App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    const appendAxisBtn = (!isNew && App.copiedAxis)
      ? `<button type="button" class="btn btn-sm" id="bm_append_axis">➕ 복사한 "${App.esc(App.copiedAxis.sourceLabel)}" 추가</button>`
      : '';

    const quickBar = !isNew ? `
      <div class="quick-bar">
        <button type="button" class="btn btn-sm" id="bm_bulk_done">✓ 표 전체 완료</button>
        <button type="button" class="btn btn-sm" id="bm_bulk_clear">↺ 표 전체 해제</button>
        ${appendAxisBtn}
      </div>
    ` : '';

    const bodyHtml = `
      ${quickBar}
      <div class="field">
        <label>표 제목</label>
        <input class="input" id="bm_title" value="${App.esc(board.title)}" />
      </div>
      <div class="field-row">
        <div class="field">
          <label>표 유형</label>
          <select class="select" id="bm_type" ${isNew ? '' : 'disabled'}>
            <option value="roster" ${board.type === 'roster' ? 'selected' : ''}>원정대 연동 표 (캐릭터 자동 연동)</option>
            <option value="custom" ${board.type === 'custom' ? 'selected' : ''}>일반 자유 커스텀 표</option>
          </select>
        </div>
        <div class="field">
          <label id="bm_orient_label">${board.type === 'roster' ? '원정대 배치 방향' : '배치 방향 (행 ↔ 열 전환)'}</label>
          <select class="select" id="bm_orient">${renderOrientOptions(board.type, board.orientation || 'char-col')}</select>
        </div>
      </div>
      <div class="sub-box">
        <div class="field-row">
          <div class="field">
            <label>행 제목칸 가로 폭 (px, 0=자동)</label>
            <input type="number" class="input" id="bm_header_w" min="0" max="500" value="${Number(board.headerWidth) || 0}" />
          </div>
          <div class="field">
            <label>열 제목칸 세로 높이 (px, 0=자동)</label>
            <input type="number" class="input" id="bm_header_h" min="0" max="600" value="${Number(board.headerHeight) || 0}" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>기본 열 가로 폭 (px, 0=자동)</label>
            <input type="number" class="input" id="bm_col_w" min="0" max="500" value="${Number(board.defaultColWidth) || 0}" />
          </div>
          <div class="field">
            <label>기본 행 세로 높이 (px, 0=자동)</label>
            <input type="number" class="input" id="bm_row_h" min="0" max="600" value="${Number(board.defaultRowHeight) || 0}" />
          </div>
        </div>
      </div>
      <div class="field">
        <label>표 기본 리셋 주기 (상속 기준)</label>
        <select class="select" id="bm_cycle">${App.buildCycleOptions(board.cycleId || 'none', false)}</select>
      </div>
      <div>
        <label class="check-label">
          <input type="checkbox" id="bm_stretch" ${board.stretchCols ? 'checked' : ''} />
          창이 넓을 때 안쪽 칸도 창 너비에 맞춰 늘리기 (해제 시 안쪽 칸 길이 고정)
        </label>
      </div>
      ${App.buildColorField('bm_color', board.color, '표 색상 (제목 글씨 · 상단 강조선)')}
      ${App.buildColorField('bm_cell_color', board.cellColor, '표 기본 셀 색상 (행/열/개별 색이 없을 때 적용)')}
    `;

    const footerHtml = `
      ${!isNew ? `<button class="btn btn-danger" id="bm_del" style="margin-right:auto;">표 삭제</button>` : ''}
      ${!isNew ? `<button class="btn" id="bm_dup">표 복제</button>` : ''}
      <button class="btn" data-action="close-modal">취소</button>
      <button class="btn btn-primary" id="bm_save">${isNew ? '생성' : '저장'}</button>
    `;

    App.openModal({
      title: isNew ? '새 표 만들기' : '표 설정',
      bodyHtml,
      footerHtml,
      onMount: (body, footer) => {
        App.bindColorField(body, 'bm_color');
        App.bindColorField(body, 'bm_cell_color');
        const typeEl = body.querySelector('#bm_type');
        const orientEl = body.querySelector('#bm_orient');
        const orientLabel = body.querySelector('#bm_orient_label');

        typeEl.addEventListener('change', () => {
          const curOrient = orientEl.value;
          orientLabel.textContent = typeEl.value === 'roster' ? '원정대 배치 방향' : '배치 방향 (행 ↔ 열 전환)';
          orientEl.innerHTML = renderOrientOptions(typeEl.value, curOrient);
        });

        body.querySelector('#bm_bulk_done')?.addEventListener('click', () => { App.bulkSetCheckboxes?.(board.id, 'board', null, 1); App.closeModal(); });
        body.querySelector('#bm_bulk_clear')?.addEventListener('click', () => { App.bulkSetCheckboxes?.(board.id, 'board', null, 0); App.closeModal(); });
        body.querySelector('#bm_append_axis')?.addEventListener('click', () => { App.appendCopiedAxisToBoard?.(board.id); App.closeModal(); });

        footer.querySelector('#bm_save').addEventListener('click', () => {
          const title = body.querySelector('#bm_title').value.trim() || '제목 없는 표';
          const type = typeEl.value;
          const orientation = orientEl.value;
          const headerWidth = clampSize(body.querySelector('#bm_header_w').value, 60, 500);
          const headerHeight = clampSize(body.querySelector('#bm_header_h').value, 26, 600);
          const defaultColWidth = clampSize(body.querySelector('#bm_col_w').value, 46, 500);
          const defaultRowHeight = clampSize(body.querySelector('#bm_row_h').value, 26, 600);
          const stretchCols = body.querySelector('#bm_stretch').checked;
          const cycleId = body.querySelector('#bm_cycle').value;
          const color = body.querySelector('#bm_color_text').value.trim();
          const cellColor = body.querySelector('#bm_cell_color_text').value.trim();

          if (isNew) {
            let initRows = [];
            let initCols = [];
            if (type === 'roster') {
              if (orientation === 'char-col') {
                initRows = [{ id: App.uid('r'), label: '숙제 1', icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', height: 0, defaultCell: { type: 'checkbox', count: 1 } }];
              } else {
                initCols = [{ id: App.uid('c'), label: '숙제 1', icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', width: 0, defaultCell: { type: 'checkbox', count: 1 } }];
              }
            } else {
              if (orientation === 'char-col') {
                initRows = [{ id: App.uid('r'), label: '진행', icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', height: 0, defaultCell: { type: 'checkbox', count: 1 } }];
                initCols = [{ id: App.uid('c'), label: '항목 1', icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', width: 0 }];
              } else {
                initRows = [{ id: App.uid('r'), label: '항목 1', icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', height: 0 }];
                initCols = [{ id: App.uid('c'), label: '진행', icon: '', iconMode: 'original', color: '', cellColor: '', cycleId: '', width: 0, defaultCell: { type: 'checkbox', count: 1 } }];
              }
            }

            App.state.boards.push({
              id: App.uid('bd'), title, type, orientation,
              headerWidth, headerHeight, defaultColWidth, defaultRowHeight,
              stretchCols, color, cellColor, cycleId, collapsed: false, charMeta: {},
              rows: initRows, cols: initCols, cells: {}
            });
          } else {
            if (board.orientation !== orientation) {
              const swapped = {};
              Object.entries(board.cells || {}).forEach(([k, v]) => {
                const [r, c] = k.split('::');
                swapped[`${c}::${r}`] = v;
              });
              const tmp = board.cols;
              board.cols = board.rows;
              board.rows = tmp;
              board.cells = swapped;
              const tmpDivW = board.headerRowDividerWidth;
              const tmpDivC = board.headerRowDividerColor;
              board.headerRowDividerWidth = board.headerColDividerWidth || 0;
              board.headerRowDividerColor = board.headerColDividerColor || '';
              board.headerColDividerWidth = tmpDivW || 0;
              board.headerColDividerColor = tmpDivC || '';
              board.orientation = orientation;
            }
            board.title = title;
            board.headerWidth = headerWidth;
            board.headerHeight = headerHeight;
            board.defaultColWidth = defaultColWidth;
            board.defaultRowHeight = defaultRowHeight;
            board.stretchCols = stretchCols;
            board.cycleId = cycleId;
            board.color = color;
            board.cellColor = cellColor;
          }
          App.save(); App.renderAll(); App.closeModal();
        });

        footer.querySelector('#bm_dup')?.addEventListener('click', () => {
          const copy = App.clone(board);
          copy.id = App.uid('bd'); copy.title = `${board.title} (사본)`;
          App.state.boards.push(copy);
          App.save(); App.renderAll(); App.closeModal();
          App.toast('표를 복제했습니다.');
        });

        footer.querySelector('#bm_del')?.addEventListener('click', () => {
          if (!confirm(`"${board.title}" 표를 삭제하시겠습니까?`)) return;
          App.state.boards = App.state.boards.filter(b => b.id !== board.id);
          App.save(); App.renderAll(); App.closeModal();
          App.toast('표를 삭제했습니다.');
        });
      }
    });
  };

  App.openCornerModal = (boardId) => {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    const bodyHtml = `
      <div class="hint">
        제목칸의 가로·세로 크기와, 상단 제목줄·좌측 제목열과 본문 사이 구분선을 설정합니다.
      </div>
      <div class="sub-box">
        <div class="field-row">
          <div class="field">
            <label>행 제목칸 가로 폭 (px, 0=자동)</label>
            <input type="number" class="input" id="cn_header_w" min="0" max="500" value="${Number(board.headerWidth) || 0}" />
          </div>
          <div class="field">
            <label>열 제목칸 세로 높이 (px, 0=자동)</label>
            <input type="number" class="input" id="cn_header_h" min="0" max="600" value="${Number(board.headerHeight) || 0}" />
          </div>
        </div>
      </div>
      ${buildDividerFields('row', board.headerRowDividerWidth, board.headerRowDividerColor, 'cn_row_div', '상단 제목줄 아래 가로 구분선')}
      ${buildDividerFields('col', board.headerColDividerWidth, board.headerColDividerColor, 'cn_col_div', '좌측 제목열 오른쪽 세로 구분선')}
    `;

    App.openModal({
      title: `제목칸 크기 · 구분선 설정 (${board.title})`,
      bodyHtml,
      footerHtml: `
        <button class="btn" id="cn_reset" style="margin-right:auto;">구분선 모두 없애기</button>
        <button class="btn" data-action="close-modal">취소</button>
        <button class="btn btn-primary" id="cn_save">저장</button>
      `,
      onMount: (body, footer) => {
        bindDividerFields(body, 'cn_row_div');
        bindDividerFields(body, 'cn_col_div');

        footer.querySelector('#cn_reset').addEventListener('click', () => {
          delete board.headerRowDividerWidth;
          delete board.headerRowDividerColor;
          delete board.headerColDividerWidth;
          delete board.headerColDividerColor;
          App.save(); App.renderBoards(); App.closeModal();
          App.toast('제목칸 구분선을 모두 해제했습니다.');
        });

        footer.querySelector('#cn_save').addEventListener('click', () => {
          const rDiv = readDividerInputs(body, 'cn_row_div');
          const cDiv = readDividerInputs(body, 'cn_col_div');
          board.headerWidth = clampSize(body.querySelector('#cn_header_w').value, 60, 500);
          board.headerHeight = clampSize(body.querySelector('#cn_header_h').value, 26, 600);
          board.headerRowDividerWidth = rDiv.dividerWidth;
          board.headerRowDividerColor = rDiv.dividerColor;
          board.headerColDividerWidth = cDiv.dividerWidth;
          board.headerColDividerColor = cDiv.dividerColor;
          App.save(); App.renderBoards(); App.closeModal();
        });
      }
    });
  };

  function buildCellConfigFields(prefix, cfg, isCellModal = false) {
    const maxVal = cfg.max !== null && cfg.max !== undefined ? cfg.max : '';
    const minVal = cfg.min ?? 0;
    const resetDelta = cfg.resetDelta ?? 0;
    const defaultVal = cfg.defaultVal ?? minVal;

    return `
      <div class="sub-box" id="${prefix}_cb_box">
        <div class="field-row">
          <div class="field" style="max-width:160px;">
            <label>체크박스 수 (1~20)</label>
            <input type="number" class="input" id="${prefix}_cb_count" min="1" max="20" step="1" value="${cfg.count || 1}" />
          </div>
        </div>
      </div>

      <div class="sub-box" id="${prefix}_rest_box">
        <div class="field-row">
          <div class="field"><label>체크박스 수</label><input type="number" class="input" id="${prefix}_rest_cnt" min="1" max="20" step="1" value="${cfg.count || 1}" /></div>
          ${isCellModal ? `<div class="field"><label>현재 휴식 게이지</label><input type="number" class="input" id="${prefix}_rest_cur" min="0" step="any" value="${cfg.rest ?? 0}" /></div>` : ''}
          <div class="field"><label>미완료당 증가</label><input type="number" class="input" id="${prefix}_rest_gain" min="0" step="any" value="${cfg.restGain ?? 20}" /></div>
          <div class="field"><label>클리어당 소모</label><input type="number" class="input" id="${prefix}_rest_cost" min="0" step="any" value="${cfg.restCost ?? 40}" /></div>
          <div class="field"><label>최대치 (0=바 숨김)</label><input type="number" class="input" id="${prefix}_rest_max" min="0" step="any" value="${cfg.restMax ?? 100}" /></div>
        </div>
      </div>

      <div class="sub-box" id="${prefix}_cnt_box">
        <div class="field-row">
          ${isCellModal ? `<div class="field"><label>값</label><input type="number" class="input" id="${prefix}_cnt_val" step="any" value="${cfg.value ?? 0}" /></div>` : ''}
          <div class="field"><label>최대 (비우면 무제한)</label><input type="number" class="input" id="${prefix}_cnt_max" step="any" value="${App.esc(maxVal)}" placeholder="무제한" /></div>
          <div class="field"><label>최소</label><input type="number" class="input" id="${prefix}_cnt_min" step="any" value="${minVal}" /></div>
        </div>
        <div class="field-row">
          <div class="field"><label>리셋 증감 (0 이외 시 기본값 무시)</label><input type="number" class="input" id="${prefix}_cnt_rdelta" step="any" value="${resetDelta}" /></div>
          <div class="field"><label>기본값 (리셋 초기화)</label><input type="number" class="input" id="${prefix}_cnt_def" step="any" value="${defaultVal}" /></div>
          <div class="field"><label>클릭 · 휠 단위</label><input type="number" class="input" id="${prefix}_cnt_step" min="0.01" step="any" value="${cfg.step || 1}" /></div>
        </div>
        <label class="check-label"><input type="checkbox" id="${prefix}_cnt_gauge" ${cfg.showGauge ? 'checked' : ''} /> 칸별 게이지 바 표시 (최대치 설정 시 표시)</label>
      </div>

      <div class="sub-box" id="${prefix}_subtext_box">
        <label class="check-label"><input type="checkbox" id="${prefix}_sub_show" ${cfg.showSubText ? 'checked' : ''} /> 하단 입력칸 표시 (난이도 · 고정팟 · 메모 등)</label>
        <label class="check-label"><input type="checkbox" id="${prefix}_sub_clear" ${cfg.clearSubTextOnReset ? 'checked' : ''} /> 리셋 시 하단 입력칸도 비우기 (기본: 유지)</label>
        ${isCellModal ? `
          <div class="field">
            <label>하단 입력칸 내용</label>
            <input class="input" id="${prefix}_sub_val" value="${App.esc(cfg.subText || '')}" placeholder="예: 하드, 노노하, 싱글, 목 9시" />
          </div>
        ` : ''}
      </div>

      <div id="${prefix}_txt_box">
        <label class="check-label"><input type="checkbox" id="${prefix}_txt_clear" ${cfg.clearOnReset !== false ? 'checked' : ''} /> 리셋 시 텍스트 비우기 (해제 시 유지)</label>
      </div>
    `;
  }

  function syncCellConfigVisibility(body, prefix, effType) {
    body.querySelector(`#${prefix}_cb_box`).style.display = effType === 'checkbox' ? '' : 'none';
    body.querySelector(`#${prefix}_rest_box`).style.display = effType === 'rest' ? '' : 'none';
    body.querySelector(`#${prefix}_cnt_box`).style.display = effType === 'counter' ? '' : 'none';
    body.querySelector(`#${prefix}_subtext_box`).style.display = (effType === 'checkbox' || effType === 'rest' || effType === 'counter') ? '' : 'none';
    body.querySelector(`#${prefix}_txt_box`).style.display = effType === 'text' ? '' : 'none';
    const pointRow = body.querySelector(`#${prefix}_point_wrap`);
    if (pointRow) pointRow.style.display = effType === 'empty' ? 'none' : '';
  }

  function buildAxisQuickBar(axisKo, isCharAxis) {
    return `
      <div class="quick-bar">
        <button type="button" class="btn btn-sm" id="ax_q_done">✓ 모두 완료</button>
        <button type="button" class="btn btn-sm" id="ax_q_mid">▬ 중간(-)</button>
        <button type="button" class="btn btn-sm" id="ax_q_skip">⏸ 스킵</button>
        <button type="button" class="btn btn-sm" id="ax_q_clear">↺ 해제</button>
        <button type="button" class="btn btn-sm" id="ax_q_point">✦ 포인트</button>
        <button type="button" class="btn btn-sm" id="ax_q_copy">📋 이 ${axisKo} 복사</button>
        ${!isCharAxis ? `<button type="button" class="btn btn-sm" id="ax_q_dup">➕ 새 ${axisKo}으로 복제</button>` : ''}
        ${App.copiedAxis ? `<button type="button" class="btn btn-sm" id="ax_q_paste_all">📥 붙여넣기 (전체)</button><button type="button" class="btn btn-sm" id="ax_q_paste_cfg">📥 제목·설정만</button>` : ''}
        ${App.copiedCell ? `<button type="button" class="btn btn-sm" id="ax_q_paste_cell">📥 복사한 칸 일괄 적용</button>` : ''}
      </div>
    `;
  }

  function bindAxisQuickBar(body, boardId, axis, itemId) {
    body.querySelector('#ax_q_done')?.addEventListener('click', () => { App.bulkSetCheckboxes?.(boardId, axis, itemId, 1); App.closeModal(); });
    body.querySelector('#ax_q_mid')?.addEventListener('click', () => { App.bulkSetCheckboxes?.(boardId, axis, itemId, 2); App.closeModal(); });
    body.querySelector('#ax_q_skip')?.addEventListener('click', () => { App.bulkSetCheckboxes?.(boardId, axis, itemId, 3); App.closeModal(); });
    body.querySelector('#ax_q_clear')?.addEventListener('click', () => { App.bulkSetCheckboxes?.(boardId, axis, itemId, 0); App.closeModal(); });
    body.querySelector('#ax_q_point')?.addEventListener('click', () => { App.bulkTogglePoint?.(boardId, axis, itemId); App.closeModal(); });
    body.querySelector('#ax_q_copy')?.addEventListener('click', () => { App.copyAxis?.(boardId, axis, itemId); App.closeModal(); });
    body.querySelector('#ax_q_dup')?.addEventListener('click', () => { App.duplicateAxis?.(boardId, axis, itemId); App.closeModal(); });
    body.querySelector('#ax_q_paste_all')?.addEventListener('click', () => { App.pasteAxis?.(boardId, axis, itemId, false); App.closeModal(); });
    body.querySelector('#ax_q_paste_cfg')?.addEventListener('click', () => { App.pasteAxis?.(boardId, axis, itemId, true); App.closeModal(); });
    body.querySelector('#ax_q_paste_cell')?.addEventListener('click', () => { App.pasteCellToAxis?.(boardId, axis, itemId, true); App.closeModal(); });
  }

  function buildAxisSizeFields(axis, board, itemOrMeta) {
    const widthVal = axis === 'row' ? (Number(board.headerWidth) || 0) : (Number(itemOrMeta.width) || 0);
    const heightVal = axis === 'row' ? (Number(itemOrMeta.height) || 0) : (Number(board.headerHeight) || 0);
    const widthLabel = axis === 'row'
      ? '행 제목칸 가로 폭 (표 공통 · px, 0=자동)'
      : '이 열 가로 폭 (px, 0=표 기본)';
    const heightLabel = axis === 'row'
      ? '이 행 세로 높이 (px, 0=표 기본)'
      : '열 제목칸 세로 높이 (표 공통 · px, 0=자동)';
    const widthMax = axis === 'row' ? 500 : 600;

    return `
      <div class="field-row">
        <div class="field">
          <label>${widthLabel}</label>
          <input type="number" class="input" id="ax_w" min="0" max="${widthMax}" value="${widthVal}" />
        </div>
        <div class="field">
          <label>${heightLabel}</label>
          <input type="number" class="input" id="ax_h" min="0" max="600" value="${heightVal}" />
        </div>
      </div>
    `;
  }

  function buildIconPaletteHtml(selectedVal) {
    const list = App.state.customIcons || [];
    const cur = String(selectedVal || '').trim();
    const noneBtn = `<button type="button" class="icon-tile is-none ${!cur ? 'active' : ''}" data-pick-icon="" title="아이콘 없음">⊘</button>`;
    if (!list.length) {
      return `${noneBtn}<span class="icon-palette-empty">보관함이 비어 있습니다. 아래 <b>✨ 보관함 관리</b>에서 아이콘을 모아두세요.</span>`;
    }
    const tiles = list.map(ic => `
      <button type="button" class="icon-tile ${cur === ic.value ? 'active' : ''}" data-pick-icon="${App.esc(ic.id)}" title="${App.esc(ic.name || '아이콘')}">
        ${App.renderAxisIcon?.(ic.value, ic.colorMode) || ''}
      </button>
    `).join('');
    return noneBtn + tiles;
  }

  App.openAxisModal = (boardId, axis, itemId) => {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const isCharAxis = board.type === 'roster' &&
      ((axis === 'row' && board.orientation === 'char-row') || (axis === 'col' && board.orientation === 'char-col'));
    const axisKo = axis === 'row' ? '행' : '열';

    if (isCharAxis) {
      const ch = App.state.characters.find(c => c.id === itemId);
      if (!ch) return;
      const meta = board.charMeta[itemId] || {};

      App.openModal({
        title: `캐릭터 라인 설정: ${ch.name}`,
        bodyHtml: `
          ${buildAxisQuickBar(axisKo, true)}
          <div class="field-row">
            <div class="field">
              <label>캐릭터 메모</label>
              <input class="input" id="ax_cmemo" value="${App.esc(ch.memo || '')}" placeholder="예: 고정팟 목 9시 / 1막 하드 예정" />
            </div>
            <div class="field">
              <label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label>
              <select class="select" id="ax_cycle">${App.buildCycleOptions(meta.cycleId || '', true)}</select>
            </div>
          </div>
          ${buildAxisSizeFields(axis, board, meta)}
          ${App.buildColorField('ax_color', meta.color || '', `${axisKo} 색상 (${axis === 'row' ? '이름' : '상단선 · 이름'} + ${axisKo} 전체 셀 적용)`)}
          ${App.buildColorField('ax_cell_color', meta.cellColor || '', `셀 색상 따로 지정 (비우면 위 ${axisKo} 색상 적용)`)}
          ${buildDividerFields(axis, meta.dividerWidth, meta.dividerColor)}
        `,
        footerHtml: `<button class="btn" data-action="close-modal">취소</button><button class="btn btn-primary" id="ax_save">저장</button>`,
        onMount: (body, footer) => {
          bindAxisQuickBar(body, boardId, axis, itemId);
          App.bindColorField(body, 'ax_color');
          App.bindColorField(body, 'ax_cell_color');
          bindDividerFields(body);
          footer.querySelector('#ax_save').addEventListener('click', () => {
            ch.memo = body.querySelector('#ax_cmemo').value.trim();
            const div = readDividerInputs(body);
            const nextMeta = Object.assign({}, meta, {
              cycleId: body.querySelector('#ax_cycle').value,
              color: body.querySelector('#ax_color_text').value.trim(),
              cellColor: body.querySelector('#ax_cell_color_text').value.trim(),
              dividerWidth: div.dividerWidth,
              dividerColor: div.dividerColor
            });
            if (axis === 'row') {
              board.headerWidth = clampSize(body.querySelector('#ax_w').value, 60, 500);
              nextMeta.height = clampSize(body.querySelector('#ax_h').value, 26, 600);
            } else {
              nextMeta.width = clampSize(body.querySelector('#ax_w').value, 46, 600);
              board.headerHeight = clampSize(body.querySelector('#ax_h').value, 26, 600);
            }
            board.charMeta[itemId] = nextMeta;
            App.save(); App.renderAll(); App.closeModal();
          });
        }
      });
      return;
    }

    const list = axis === 'row' ? board.rows : board.cols;
    const idx = list.findIndex(x => x.id === itemId);
    if (idx < 0) return;
    const item = list[idx];
    const def = item.defaultCell || { type: 'checkbox', count: 1, min: 0, max: null, resetDelta: 0, defaultVal: 0, step: 1, showSubText: false, clearSubTextOnReset: false, clearOnReset: true };
    const showDefault = (board.orientation === 'char-col') ? (axis === 'row') : (axis === 'col');
    const overrideCount = showDefault ? countAxisCellOverrides(board, axis, item.id) : 0;
    const curIcon = item.icon || '';
    const curIconMode = item.iconMode || 'original';

    const bodyHtml = `
      ${buildAxisQuickBar(axisKo, false)}
      <div class="field-row">
        <div class="field"><label>${axisKo} 이름</label><input class="input" id="ax_label" value="${App.esc(item.label)}" /></div>
        <div class="field"><label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label><select class="select" id="ax_cycle">${App.buildCycleOptions(item.cycleId || '', true)}</select></div>
      </div>
      ${buildAxisSizeFields(axis, board, item)}

      <div class="field">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <label>제목칸 아이콘 (보관함 클릭 선택 · 직접 입력)</label>
          <button type="button" class="btn btn-sm" id="ax_open_lib">✨ 보관함 관리</button>
        </div>
        <div class="icon-palette" id="ax_icon_palette">${buildIconPaletteHtml(curIcon)}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px;">
          <div class="axis-icon-preview" id="ax_icon_preview">${App.renderAxisIcon?.(curIcon, curIconMode) || '<span style="opacity:.35;font-size:0.78em;">없음</span>'}</div>
          <input class="input" id="ax_icon" value="${App.esc(curIcon)}" placeholder="이미지 URL 또는 이모지 직접 입력" style="flex:2;min-width:140px;" />
          <select class="select" id="ax_icon_mode" style="width:auto;min-width:100px;">
            <option value="original" ${curIconMode === 'original' ? 'selected' : ''}>원본 색상</option>
            <option value="mono" ${curIconMode === 'mono' ? 'selected' : ''}>테마 단색</option>
            <option value="invert-dark" ${curIconMode === 'invert-dark' ? 'selected' : ''}>다크 반전</option>
            <option value="invert-light" ${curIconMode === 'invert-light' ? 'selected' : ''}>라이트 반전</option>
          </select>
          <input type="file" id="ax_icon_file" accept="image/*" style="display:none;" />
          <button type="button" class="btn btn-sm" id="ax_icon_upload">📁 업로드</button>
          <button type="button" class="btn btn-sm" id="ax_icon_save_lib" title="현재 아이콘을 보관함에 저장">💾 보관함 저장</button>
        </div>
      </div>

      ${App.buildColorField('ax_color', item.color || '', `${axisKo} 색상 (${axis === 'row' ? '글씨' : '상단선 · 글씨'} + ${axisKo} 전체 셀 적용)`)}
      ${App.buildColorField('ax_cell_color', item.cellColor || '', `셀 색상 따로 지정 (비우면 위 ${axisKo} 색상 적용)`)}
      ${buildDividerFields(axis, item.dividerWidth, item.dividerColor)}
      ${showDefault ? `
        <div class="field">
          <label>기본 셀 타입</label>
          <select class="select" id="ax_ctype">
            <option value="checkbox" ${def.type === 'checkbox' ? 'selected' : ''}>체크박스 (4상태 · 연속체크 지원)</option>
            <option value="rest" ${def.type === 'rest' ? 'selected' : ''}>휴식 게이지 (일일 리셋 시 자동 누적/소모)</option>
            <option value="counter" ${def.type === 'counter' ? 'selected' : ''}>카운터 / 게이지 (최대·최소·리셋증감·휠)</option>
            <option value="text" ${def.type === 'text' ? 'selected' : ''}>텍스트 메모</option>
            <option value="empty" ${def.type === 'empty' ? 'selected' : ''}>빈 칸</option>
          </select>
          <label class="check-label" style="font-size:0.86em;margin-top:4px;">
            <input type="checkbox" id="ax_reset_overrides" ${overrideCount > 0 ? 'checked' : ''} />
            이 ${axisKo}의 모든 칸에 기본 셀 타입·설정 일괄 적용${overrideCount > 0 ? ` <span style="color:var(--accent);">(개별 고정 ${overrideCount}칸 해제)</span>` : ''}
          </label>
        </div>
        ${buildCellConfigFields('ax', def, false)}
      ` : ''}
    `;

    App.openModal({
      title: `${axisKo} 설정`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-danger" id="ax_del" style="margin-right:auto;">삭제</button>
        <button class="btn" data-action="close-modal">취소</button>
        <button class="btn btn-primary" id="ax_save">저장</button>
      `,
      onMount: (body, footer) => {
        bindAxisQuickBar(body, boardId, axis, itemId);
        App.bindColorField(body, 'ax_color');
        App.bindColorField(body, 'ax_cell_color');
        bindDividerFields(body);

        const paletteEl = body.querySelector('#ax_icon_palette');
        const iconInp = body.querySelector('#ax_icon');
        const iconModeSel = body.querySelector('#ax_icon_mode');
        const iconPrev = body.querySelector('#ax_icon_preview');
        const iconFile = body.querySelector('#ax_icon_file');

        const refreshIconUI = () => {
          const val = iconInp.value.trim();
          const html = App.renderAxisIcon?.(val, iconModeSel.value);
          iconPrev.innerHTML = html || '<span style="opacity:.35;font-size:0.78em;">없음</span>';
          paletteEl.innerHTML = buildIconPaletteHtml(val);
          bindPaletteClicks();
        };

        function bindPaletteClicks() {
          paletteEl.querySelectorAll('[data-pick-icon]').forEach(btn => {
            btn.addEventListener('click', () => {
              const id = btn.dataset.pickIcon;
              if (!id) {
                iconInp.value = '';
                iconModeSel.value = 'original';
              } else {
                const found = (App.state.customIcons || []).find(x => x.id === id);
                if (!found) return;
                iconInp.value = found.value;
                iconModeSel.value = found.colorMode || 'original';
              }
              refreshIconUI();
            });
          });
        }
        bindPaletteClicks();

        iconInp.addEventListener('input', refreshIconUI);
        iconModeSel.addEventListener('change', refreshIconUI);
        body.querySelector('#ax_icon_upload').addEventListener('click', () => iconFile.click());
        body.querySelector('#ax_open_lib').addEventListener('click', () => {
          App.openIconsModal?.({
            tab: 'custom',
            onReturn: () => App.openAxisModal(boardId, axis, itemId)
          });
        });

        body.querySelector('#ax_icon_save_lib').addEventListener('click', () => {
          const val = iconInp.value.trim();
          if (!val) return App.toast('먼저 아이콘 URL·이모지 입력 또는 업로드를 해주세요.', true);
          const lib = App.state.customIcons;
          if (lib.some(x => x.value === val)) return App.toast('이미 보관함에 있는 아이콘입니다.');
          const labelName = body.querySelector('#ax_label').value.trim() || '아이콘';
          lib.push({ id: App.uid('ic'), name: labelName, value: val, colorMode: iconModeSel.value || 'original' });
          App.save();
          refreshIconUI();
          App.toast(`"${labelName}" 아이콘을 보관함에 저장했습니다.`);
        });

        iconFile.addEventListener('change', async () => {
          const file = iconFile.files?.[0];
          iconFile.value = '';
          if (!file) return;
          try {
            iconInp.value = await App.compressIconFile(file, 48);
            refreshIconUI();
            App.toast('아이콘 이미지를 48px로 압축해 적용했습니다.');
          } catch (err) {
            App.toast(err.message || '이미지 처리에 실패했습니다.', true);
          }
        });

        const ctype = body.querySelector('#ax_ctype');
        const resetOv = body.querySelector('#ax_reset_overrides');
        if (ctype) {
          ctype.addEventListener('change', () => {
            syncCellConfigVisibility(body, 'ax', ctype.value);
            if (resetOv) resetOv.checked = true;
          });
          body.querySelector('#ax_sub_show')?.addEventListener('change', () => {
            if (resetOv) resetOv.checked = true;
          });
          syncCellConfigVisibility(body, 'ax', ctype.value);
        }
        footer.querySelector('#ax_del').addEventListener('click', () => {
          if (!confirm(`"${item.label}" ${axisKo}을 삭제하시겠습니까?`)) return;
          list.splice(idx, 1);
          cleanupAxisCells(board, axis, item.id);
          App.save(); App.renderAll(); App.closeModal();
        });
        footer.querySelector('#ax_save').addEventListener('click', () => {
          const div = readDividerInputs(body);
          item.label = body.querySelector('#ax_label').value.trim() || item.label;
          item.icon = iconInp.value.trim();
          item.iconMode = iconModeSel.value || 'original';
          item.cycleId = body.querySelector('#ax_cycle').value;
          item.color = body.querySelector('#ax_color_text').value.trim();
          item.cellColor = body.querySelector('#ax_cell_color_text').value.trim();
          item.dividerWidth = div.dividerWidth;
          item.dividerColor = div.dividerColor;
          if (axis === 'row') {
            board.headerWidth = clampSize(body.querySelector('#ax_w').value, 60, 500);
            item.height = clampSize(body.querySelector('#ax_h').value, 26, 600);
          } else {
            item.width = clampSize(body.querySelector('#ax_w').value, 46, 600);
            board.headerHeight = clampSize(body.querySelector('#ax_h').value, 26, 600);
          }

          if (showDefault && ctype) {
            const t = ctype.value;
            const restCfg = parseRestInputs(body, 'ax', false);
            const cntCfg = parseCounterInputs(body, 'ax', false);
            const cbCount = Math.max(1, Math.min(20, parseInt(body.querySelector('#ax_cb_count').value, 10) || 1));
            item.defaultCell = {
              type: t,
              count: t === 'rest' ? restCfg.count : cbCount,
              restGain: restCfg.restGain,
              restCost: restCfg.restCost,
              restMax: restCfg.restMax,
              min: cntCfg.min,
              max: cntCfg.max,
              resetDelta: cntCfg.resetDelta,
              defaultVal: cntCfg.defaultVal,
              step: cntCfg.step,
              showGauge: cntCfg.showGauge,
              showSubText: body.querySelector('#ax_sub_show').checked,
              clearSubTextOnReset: body.querySelector('#ax_sub_clear').checked,
              clearOnReset: body.querySelector('#ax_txt_clear').checked
            };
            if (resetOv?.checked) {
              clearAxisCellOverrides(board, axis, item.id);
            }
          }
          App.save(); App.renderAll(); App.closeModal();
        });
      }
    });
  };

  App.openCellModal = (boardId, rowId, colId) => {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const { rows, cols } = App.getBoardAxes(board);
    const r = rows.find(x => x.id === rowId);
    const c = cols.find(x => x.id === colId);
    if (!r || !c) return;

    const key = App.getCellKey(rowId, colId);
    const raw = board.cells[key] || {};
    const tpl = App.getCellTemplate(board, r, c);
    const res = App.getResolvedCell(board, r, c);
    const effCyc = App.getCycleById(App.getEffectiveCycleId(board, r, c, res));

    const isCheckable = res.type === 'checkbox' || res.type === 'rest';
    const quickBar = `
      <div class="quick-bar">
        <button type="button" class="btn btn-sm" id="cm_q_copy">📋 이 칸 복사</button>
        ${App.copiedCell ? `<button type="button" class="btn btn-sm" id="cm_q_paste_all">📥 전체 붙여넣기</button><button type="button" class="btn btn-sm" id="cm_q_paste_cfg">📥 설정만 붙여넣기</button>` : ''}
        ${isCheckable ? `<button type="button" class="btn btn-sm" id="cm_q_done">✓ 완료</button><button type="button" class="btn btn-sm" id="cm_q_mid">▬ 중간(-)</button><button type="button" class="btn btn-sm" id="cm_q_skip">⏸ 스킵</button><button type="button" class="btn btn-sm" id="cm_q_zero">↺ 해제</button>` : ''}
        ${res.type !== 'empty' ? `<button type="button" class="btn btn-sm ${res.point ? 'btn-active' : ''}" id="cm_q_point">✦ 포인트 ${res.point ? '해제' : '표시'}</button>` : ''}
      </div>
    `;

    const bodyHtml = `
      ${quickBar}
      <div class="hint">
        대상 셀: <b>${App.esc(r.label)}</b> × <b>${App.esc(c.label)}</b> · 유효 주기: <b>${App.esc(effCyc?.name || '없음')}</b><br/>
        직접 바꾼 항목만 개별 저장되며, 바꾸지 않은 항목은 행/열 기본값을 계속 상속합니다.
      </div>
      <div class="field-row">
        <div class="field">
          <label>셀 타입</label>
          <select class="select" id="cm_type">
            <option value="" ${!raw.type ? 'selected' : ''}>기본값 따름 (${App.esc(tpl.type || 'checkbox')})</option>
            <option value="checkbox" ${raw.type === 'checkbox' ? 'selected' : ''}>체크박스 (4상태)</option>
            <option value="rest" ${raw.type === 'rest' ? 'selected' : ''}>휴식 게이지</option>
            <option value="counter" ${raw.type === 'counter' ? 'selected' : ''}>카운터 / 게이지</option>
            <option value="text" ${raw.type === 'text' ? 'selected' : ''}>텍스트 메모</option>
            <option value="empty" ${raw.type === 'empty' ? 'selected' : ''}>빈 칸</option>
          </select>
        </div>
        <div class="field">
          <label>개별 리셋 주기</label>
          <select class="select" id="cm_cycle">${App.buildCycleOptions(raw.cycleId || '', true, '상위(행/열/표) 주기 상속')}</select>
        </div>
      </div>
      ${buildCellConfigFields('cm', res, true)}
      <div id="cm_point_wrap">
        <label class="check-label">
          <input type="checkbox" id="cm_point" ${res.point ? 'checked' : ''} />
          ✦ 셀 포인트 표시 (테마 포인트 색 적용 · 리셋 유지 · 단축키 Shift+클릭)
        </label>
      </div>
      ${App.buildColorField('cm_cell_color', raw.cellColor || '', '개별 셀 색상 (포인트 미적용 시 행/열 색상보다 우선)')}
    `;

    App.openModal({
      title: '개별 셀 설정',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-danger" id="cm_clear" style="margin-right:auto;">개별 설정 초기화</button>
        <button class="btn" data-action="close-modal">취소</button>
        <button class="btn btn-primary" id="cm_save">저장</button>
      `,
      onMount: (body, footer) => {
        App.bindColorField(body, 'cm_cell_color');
        const typeSel = body.querySelector('#cm_type');
        const sync = () => syncCellConfigVisibility(body, 'cm', typeSel.value || (tpl.type || 'checkbox'));
        typeSel.addEventListener('change', sync);
        sync();

        body.querySelector('#cm_q_copy')?.addEventListener('click', () => { App.copyCell?.(boardId, rowId, colId); App.closeModal(); });
        body.querySelector('#cm_q_paste_all')?.addEventListener('click', () => { App.pasteCell?.(boardId, rowId, colId, false); App.closeModal(); });
        body.querySelector('#cm_q_paste_cfg')?.addEventListener('click', () => { App.pasteCell?.(boardId, rowId, colId, true); App.closeModal(); });
        body.querySelector('#cm_q_done')?.addEventListener('click', () => { App.setCellCheckState?.(boardId, rowId, colId, 1); App.closeModal(); });
        body.querySelector('#cm_q_mid')?.addEventListener('click', () => { App.setCellCheckState?.(boardId, rowId, colId, 2); App.closeModal(); });
        body.querySelector('#cm_q_skip')?.addEventListener('click', () => { App.setCellCheckState?.(boardId, rowId, colId, 3); App.closeModal(); });
        body.querySelector('#cm_q_zero')?.addEventListener('click', () => { App.setCellCheckState?.(boardId, rowId, colId, 0); App.closeModal(); });
        body.querySelector('#cm_q_point')?.addEventListener('click', () => { App.toggleCellPoint?.(boardId, rowId, colId); App.closeModal(); });

        footer.querySelector('#cm_clear').addEventListener('click', () => {
          delete board.cells[key];
          App.save(); App.renderAll(); App.closeModal();
        });

        footer.querySelector('#cm_save').addEventListener('click', () => {
          const obj = App.ensureCellObj(board, rowId, colId);
          const chosenType = typeSel.value;
          const baseType = tpl.type || 'checkbox';
          if (chosenType && chosenType !== baseType) obj.type = chosenType;
          else delete obj.type;

          const eff = chosenType || baseType;
          const sameAsTpl = eff === baseType;

          if (eff === 'checkbox') {
            const cnt = Math.max(1, Math.min(20, parseInt(body.querySelector('#cm_cb_count').value, 10) || 1));
            if (sameAsTpl) setOrInherit(obj, 'count', cnt, Math.max(1, Math.min(20, parseInt(tpl.count ?? 1, 10) || 1)));
            else obj.count = cnt;
          } else if (eff === 'rest') {
            const restCfg = parseRestInputs(body, 'cm', true);
            setOrInherit(obj, 'rest', restCfg.rest, 0);
            if (sameAsTpl) {
              setOrInherit(obj, 'count', restCfg.count, Math.max(1, Math.min(20, parseInt(tpl.count ?? 1, 10) || 1)));
              setOrInherit(obj, 'restGain', restCfg.restGain, Math.max(0, App.parseNum(tpl.restGain, 20)));
              setOrInherit(obj, 'restCost', restCfg.restCost, Math.max(0, App.parseNum(tpl.restCost, 40)));
              setOrInherit(obj, 'restMax', restCfg.restMax, Math.max(0, App.parseNum(tpl.restMax, 100)));
            } else {
              obj.count = restCfg.count;
              obj.restGain = restCfg.restGain;
              obj.restCost = restCfg.restCost;
              obj.restMax = restCfg.restMax;
            }
          } else if (eff === 'counter') {
            const cntCfg = parseCounterInputs(body, 'cm', true);
            setOrInherit(obj, 'value', cntCfg.value, cntCfg.defaultVal);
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

              setOrInherit(obj, 'min', cntCfg.min, tplMin);
              setOrInherit(obj, 'max', cntCfg.max, tplMax);
              setOrInherit(obj, 'resetDelta', cntCfg.resetDelta, tplDelta);
              setOrInherit(obj, 'defaultVal', cntCfg.defaultVal, tplDef);
              setOrInherit(obj, 'step', cntCfg.step, tplStep);
              setOrInherit(obj, 'showGauge', cntCfg.showGauge, !!tpl.showGauge);
            } else {
              obj.min = cntCfg.min;
              obj.max = cntCfg.max;
              obj.resetDelta = cntCfg.resetDelta;
              obj.defaultVal = cntCfg.defaultVal;
              obj.step = cntCfg.step;
              obj.showGauge = cntCfg.showGauge;
            }
          } else if (eff === 'text') {
            const clr = body.querySelector('#cm_txt_clear').checked;
            if (sameAsTpl) setOrInherit(obj, 'clearOnReset', clr, tpl.clearOnReset !== false);
            else obj.clearOnReset = clr;
          }

          if (eff === 'checkbox' || eff === 'rest' || eff === 'counter') {
            const subShow = body.querySelector('#cm_sub_show').checked;
            const subClear = body.querySelector('#cm_sub_clear').checked;
            const subVal = body.querySelector('#cm_sub_val').value;
            if (sameAsTpl) {
              setOrInherit(obj, 'showSubText', subShow, !!tpl.showSubText);
              setOrInherit(obj, 'clearSubTextOnReset', subClear, !!tpl.clearSubTextOnReset);
            } else {
              obj.showSubText = subShow;
              obj.clearSubTextOnReset = subClear;
            }
            if (subVal) obj.subText = subVal;
            else delete obj.subText;
          } else {
            delete obj.showSubText;
            delete obj.clearSubTextOnReset;
            delete obj.subText;
          }

          if (eff !== 'empty' && body.querySelector('#cm_point')?.checked) obj.point = true;
          else delete obj.point;

          const cyc = body.querySelector('#cm_cycle').value;
          const col = body.querySelector('#cm_cell_color_text').value.trim();
          if (cyc) obj.cycleId = cyc; else delete obj.cycleId;
          if (col) obj.cellColor = col; else delete obj.cellColor;

          if (Object.keys(obj).length === 0) delete board.cells[key];
          App.save(); App.renderAll(); App.closeModal();
        });
      }
    });
  };
})(); // menu-board.js 끝