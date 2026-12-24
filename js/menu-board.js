(() => {
  'use strict';

  const App = window.App;

  App.openBoardModal = (boardId = null) => {
    const isNew = !boardId;
    const board = isNew
      ? { title: '새 숙제 표', type: 'roster', orientation: 'char-row', color: '', cellColor: '', cycleId: 'weekly', showGoldSummary: true }
      : App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    const bodyHtml = `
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
        <div class="field" id="bm_orient_wrap" style="${board.type === 'roster' ? '' : 'display:none;'}">
          <label>원정대 배치 방향</label>
          <select class="select" id="bm_orient">
            <option value="char-row" ${board.orientation === 'char-row' ? 'selected' : ''}>캐릭터가 행(세로) / 숙제가 열(가로)</option>
            <option value="char-col" ${board.orientation === 'char-col' ? 'selected' : ''}>캐릭터가 열(가로) / 숙제가 행(세로)</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label>표 기본 리셋 주기 (상속 기준)</label>
        <select class="select" id="bm_cycle">${App.buildCycleOptions(board.cycleId || 'none', false)}</select>
      </div>
      <div>
        <label class="check-label">
          <input type="checkbox" id="bm_gold_sum" ${board.showGoldSummary ? 'checked' : ''} />
          이 표의 골드 합계 표시 및 상단 총합에 포함
        </label>
      </div>
      ${App.buildColorField('bm_color', board.color, '표 색상 (제목 글씨 · 상단 강조선)')}
      ${App.buildColorField('bm_cell_color', board.cellColor, '표 기본 셀 색상 (체크박스 · 카운터 · 글씨)')}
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
        const orientWrap = body.querySelector('#bm_orient_wrap');
        typeEl.addEventListener('change', () => {
          orientWrap.style.display = typeEl.value === 'roster' ? '' : 'none';
        });

        footer.querySelector('#bm_save').addEventListener('click', () => {
          const title = body.querySelector('#bm_title').value.trim() || '제목 없는 표';
          const type = typeEl.value;
          const orientation = body.querySelector('#bm_orient').value;
          const cycleId = body.querySelector('#bm_cycle').value;
          const color = body.querySelector('#bm_color_text').value.trim();
          const cellColor = body.querySelector('#bm_cell_color_text').value.trim();
          const showGoldSummary = body.querySelector('#bm_gold_sum').checked;

          if (isNew) {
            App.state.boards.push({
              id: App.uid('bd'), title, type, orientation, color, cellColor, cycleId, collapsed: false, showGoldSummary, charMeta: {},
              rows: type === 'custom'
                ? [{ id: App.uid('r'), label: '항목 1', color: '', cellColor: '', cycleId: '' }]
                : (orientation === 'char-col' ? [{ id: App.uid('r'), label: '숙제 1', color: '', cellColor: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } }] : []),
              cols: type === 'custom'
                ? [{ id: App.uid('c'), label: '완료', color: '', cellColor: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } }]
                : (orientation === 'char-row' ? [{ id: App.uid('c'), label: '숙제 1', color: '', cellColor: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } }] : []),
              cells: {}
            });
          } else {
            if (board.type === 'roster' && board.orientation !== orientation) {
              const swapped = {};
              Object.entries(board.cells || {}).forEach(([k, v]) => {
                const [r, c] = k.split('::');
                swapped[`${c}::${r}`] = v;
              });
              const tmp = board.cols; board.cols = board.rows; board.rows = tmp;
              board.cells = swapped;
              board.orientation = orientation;
            }
            board.title = title; board.cycleId = cycleId; board.color = color; board.cellColor = cellColor; board.showGoldSummary = showGoldSummary;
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

  function buildCellConfigFields(prefix, cfg, isCellModal = false) {
    return `
      <div class="sub-box" id="${prefix}_cb_box">
        <div class="field-row">
          <div class="field" style="max-width:130px;">
            <label>체크박스(관문) 수</label>
            <input type="number" class="input" id="${prefix}_cb_count" min="1" max="6" value="${cfg.count || 1}" />
          </div>
          <div class="field">
            <label>거래가능 골드 (관문별 쉼표 구분)</label>
            <input class="input" id="${prefix}_gold_t" value="${App.esc(cfg.goldTradable || '')}" placeholder="예: 7000, 11000" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>귀속 골드 (혼합 보상·싱글 등)</label>
            <input class="input" id="${prefix}_gold_b" value="${App.esc(cfg.goldBound || '')}" placeholder="예: 3000, 5000" />
          </div>
          <div class="field">
            <label>더보기 비용 (입력 시 '더' 버튼 생성)</label>
            <input class="input" id="${prefix}_bonus" value="${App.esc(cfg.bonusCost || '')}" placeholder="예: 1500, 2000" />
          </div>
        </div>
      </div>

      <div class="sub-box" id="${prefix}_rest_box">
        <div class="field-row">
          <div class="field"><label>일일 체크 수</label><input type="number" class="input" id="${prefix}_rest_cnt" min="1" max="4" value="${cfg.count || 1}" /></div>
          ${isCellModal ? `<div class="field"><label>현재 휴식 게이지</label><input type="number" class="input" id="${prefix}_rest_cur" min="0" max="200" value="${cfg.rest || 0}" /></div>` : ''}
          <div class="field"><label>미완료당 증가</label><input type="number" class="input" id="${prefix}_rest_gain" min="0" value="${cfg.restGain ?? 20}" /></div>
          <div class="field"><label>클리어당 소모</label><input type="number" class="input" id="${prefix}_rest_cost" min="0" value="${cfg.restCost ?? 40}" /></div>
          <div class="field"><label>최대치</label><input type="number" class="input" id="${prefix}_rest_max" min="20" value="${cfg.restMax ?? 100}" /></div>
        </div>
      </div>

      <div class="sub-box" id="${prefix}_cnt_box">
        <div class="field-row">
          ${isCellModal ? `<div class="field"><label>현재 값</label><input type="number" class="input" id="${prefix}_cnt_val" value="${cfg.value || 0}" /></div>` : ''}
          <div class="field"><label>증감 단위 (예: 100)</label><input type="number" class="input" id="${prefix}_cnt_step" min="1" value="${cfg.step || 1}" /></div>
          <div class="field"><label>목표치 (예: 600, 0=없음)</label><input type="number" class="input" id="${prefix}_cnt_goal" min="0" value="${cfg.goal || 0}" /></div>
        </div>
        <label class="check-label"><input type="checkbox" id="${prefix}_cnt_gauge" ${cfg.showGauge ? 'checked' : ''} /> 칸별 게이지 바 표시 (황금 나침반 등)</label>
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
    body.querySelector(`#${prefix}_txt_box`).style.display = effType === 'text' ? '' : 'none';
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
      const meta = board.charMeta[itemId] || { color: '', cellColor: '', cycleId: '' };
      App.openModal({
        title: `캐릭터 라인 설정: ${ch.name}`,
        bodyHtml: `
          <div class="hint">현재 표("${App.esc(board.title)}")에서 <b>${App.esc(ch.name)}</b> 라인에만 적용됩니다.</div>
          <div class="field">
            <label>캐릭터 메모</label>
            <input class="input" id="ax_cmemo" value="${App.esc(ch.memo || '')}" placeholder="예: 고정팟 목 9시 / 1막 하드 예정" />
          </div>
          <div class="field">
            <label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label>
            <select class="select" id="ax_cycle">${App.buildCycleOptions(meta.cycleId, true)}</select>
          </div>
          ${App.buildColorField('ax_color', meta.color, `${axisKo} 색상 (구분선 · 캐릭터 이름색)`)}
          ${App.buildColorField('ax_cell_color', meta.cellColor, '셀 색상 (체크박스 · 카운터 · 메모 글씨색)')}
        `,
        footerHtml: `<button class="btn" data-action="close-modal">취소</button><button class="btn btn-primary" id="ax_save">저장</button>`,
        onMount: (body, footer) => {
          App.bindColorField(body, 'ax_color');
          App.bindColorField(body, 'ax_cell_color');
          footer.querySelector('#ax_save').addEventListener('click', () => {
            ch.memo = body.querySelector('#ax_cmemo').value.trim();
            board.charMeta[itemId] = {
              cycleId: body.querySelector('#ax_cycle').value,
              color: body.querySelector('#ax_color_text').value.trim(),
              cellColor: body.querySelector('#ax_cell_color_text').value.trim()
            };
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
    const def = item.defaultCell || { type: 'checkbox', count: 1, step: 1, goal: 0, clearOnReset: true };
    const showDefault = axis === 'col' || (board.type === 'roster' && board.orientation === 'char-col' && axis === 'row');

    const bodyHtml = `
      <div class="field-row">
        <div class="field"><label>${axisKo} 이름</label><input class="input" id="ax_label" value="${App.esc(item.label)}" /></div>
        <div class="field"><label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label><select class="select" id="ax_cycle">${App.buildCycleOptions(item.cycleId || '', true)}</select></div>
      </div>
      ${App.buildColorField('ax_color', item.color || '', `${axisKo} 색상 (${axis === 'row' ? '왼쪽 세로선' : '상단선'} · 항목 글씨색)`)}
      ${App.buildColorField('ax_cell_color', item.cellColor || '', '셀 색상 (체크박스 · 카운터 · 메모 글씨색)')}
      ${showDefault ? `
        <div class="field">
          <label>기본 셀 타입</label>
          <select class="select" id="ax_ctype">
            <option value="checkbox" ${def.type === 'checkbox' ? 'selected' : ''}>체크박스 (3상태 · 골드/더보기 지원)</option>
            <option value="rest" ${def.type === 'rest' ? 'selected' : ''}>휴식 게이지 (일일 리셋 시 자동 누적/소모)</option>
            <option value="counter" ${def.type === 'counter' ? 'selected' : ''}>카운터 / 게이지 (황금 나침반 · 휠/±)</option>
            <option value="text" ${def.type === 'text' ? 'selected' : ''}>텍스트 메모</option>
            <option value="empty" ${def.type === 'empty' ? 'selected' : ''}>빈 칸</option>
          </select>
        </div>
        ${buildCellConfigFields('ax', def, false)}
      ` : ''}
      <div class="field-row">
        <button type="button" class="btn btn-sm" id="ax_prev" ${idx === 0 ? 'disabled' : ''}>${axis === 'row' ? '▲ 위로 이동' : '◀ 왼쪽 이동'}</button>
        <button type="button" class="btn btn-sm" id="ax_next" ${idx === list.length - 1 ? 'disabled' : ''}>${axis === 'row' ? '▼ 아래로 이동' : '▶ 오른쪽 이동'}</button>
      </div>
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
        App.bindColorField(body, 'ax_color');
        App.bindColorField(body, 'ax_cell_color');
        const ctype = body.querySelector('#ax_ctype');
        if (ctype) {
          ctype.addEventListener('change', () => syncCellConfigVisibility(body, 'ax', ctype.value));
          syncCellConfigVisibility(body, 'ax', ctype.value);
        }
        body.querySelector('#ax_prev').addEventListener('click', () => {
          if (idx <= 0) return;
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          App.save(); App.renderAll(); App.openAxisModal(boardId, axis, itemId);
        });
        body.querySelector('#ax_next').addEventListener('click', () => {
          if (idx >= list.length - 1) return;
          [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
          App.save(); App.renderAll(); App.openAxisModal(boardId, axis, itemId);
        });
        footer.querySelector('#ax_del').addEventListener('click', () => {
          if (!confirm(`"${item.label}" ${axisKo}을 삭제하시겠습니까?`)) return;
          list.splice(idx, 1);
          App.save(); App.renderAll(); App.closeModal();
        });
        footer.querySelector('#ax_save').addEventListener('click', () => {
          item.label = body.querySelector('#ax_label').value.trim() || item.label;
          item.cycleId = body.querySelector('#ax_cycle').value;
          item.color = body.querySelector('#ax_color_text').value.trim();
          item.cellColor = body.querySelector('#ax_cell_color_text').value.trim();
          if (showDefault && ctype) {
            const t = ctype.value;
            item.defaultCell = {
              type: t,
              count: t === 'rest'
                ? Math.max(1, Math.min(4, parseInt(body.querySelector('#ax_rest_cnt').value, 10) || 1))
                : Math.max(1, Math.min(6, parseInt(body.querySelector('#ax_cb_count').value, 10) || 1)),
              goldTradable: body.querySelector('#ax_gold_t').value.trim(),
              goldBound: body.querySelector('#ax_gold_b').value.trim(),
              bonusCost: body.querySelector('#ax_bonus').value.trim(),
              restGain: Math.max(0, parseInt(body.querySelector('#ax_rest_gain').value, 10) || 0),
              restCost: Math.max(0, parseInt(body.querySelector('#ax_rest_cost').value, 10) || 0),
              restMax: Math.max(20, parseInt(body.querySelector('#ax_rest_max').value, 10) || 100),
              step: Math.max(1, parseInt(body.querySelector('#ax_cnt_step').value, 10) || 1),
              goal: Math.max(0, parseInt(body.querySelector('#ax_cnt_goal').value, 10) || 0),
              showGauge: body.querySelector('#ax_cnt_gauge').checked,
              clearOnReset: body.querySelector('#ax_txt_clear').checked
            };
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
    const res = App.getResolvedCell(board, r, c);
    const effCyc = App.getCycleById(App.getEffectiveCycleId(board, r, c, res));

    const bodyHtml = `
      <div class="hint">
        대상 셀: <b>${App.esc(r.label)}</b> × <b>${App.esc(c.label)}</b> · 유효 주기: <b>${App.esc(effCyc?.name || '없음')}</b><br/>
        캐릭터별로 난이도(노말/하드/싱글)나 체크박스 색상을 다르게 주고 싶을 때 여기서 개별 덮어쓰기할 수 있습니다.
      </div>
      <div class="field-row">
        <div class="field">
          <label>셀 타입</label>
          <select class="select" id="cm_type">
            <option value="" ${!raw.type ? 'selected' : ''}>기본값 따름 (${App.esc(res.type)})</option>
            <option value="checkbox" ${raw.type === 'checkbox' ? 'selected' : ''}>체크박스 (골드/더보기)</option>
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
      ${App.buildColorField('cm_cell_color', raw.cellColor || raw.color || '', '개별 셀 색상 (체크박스 · 카운터 · 글씨색)')}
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
        const sync = () => syncCellConfigVisibility(body, 'cm', typeSel.value || res.type);
        typeSel.addEventListener('change', sync);
        sync();

        footer.querySelector('#cm_clear').addEventListener('click', () => {
          delete board.cells[key];
          App.save(); App.renderAll(); App.closeModal();
        });

        footer.querySelector('#cm_save').addEventListener('click', () => {
          const obj = App.ensureCellObj(board, rowId, colId);
          if (typeSel.value) obj.type = typeSel.value; else delete obj.type;
          const eff = typeSel.value || res.type;

          if (eff === 'checkbox') {
            obj.count = Math.max(1, Math.min(6, parseInt(body.querySelector('#cm_cb_count').value, 10) || 1));
            obj.goldTradable = body.querySelector('#cm_gold_t').value.trim();
            obj.goldBound = body.querySelector('#cm_gold_b').value.trim();
            obj.bonusCost = body.querySelector('#cm_bonus').value.trim();
          } else if (eff === 'rest') {
            obj.count = Math.max(1, Math.min(4, parseInt(body.querySelector('#cm_rest_cnt').value, 10) || 1));
            obj.rest = Math.max(0, Math.min(200, parseInt(body.querySelector('#cm_rest_cur').value, 10) || 0));
            obj.restGain = Math.max(0, parseInt(body.querySelector('#cm_rest_gain').value, 10) || 0);
            obj.restCost = Math.max(0, parseInt(body.querySelector('#cm_rest_cost').value, 10) || 0);
            obj.restMax = Math.max(20, parseInt(body.querySelector('#cm_rest_max').value, 10) || 100);
          } else if (eff === 'counter') {
            obj.value = Math.max(0, parseInt(body.querySelector('#cm_cnt_val').value, 10) || 0);
            obj.step = Math.max(1, parseInt(body.querySelector('#cm_cnt_step').value, 10) || 1);
            obj.goal = Math.max(0, parseInt(body.querySelector('#cm_cnt_goal').value, 10) || 0);
            obj.showGauge = body.querySelector('#cm_cnt_gauge').checked;
          } else if (eff === 'text') {
            obj.clearOnReset = body.querySelector('#cm_txt_clear').checked;
          }
          obj.cycleId = body.querySelector('#cm_cycle').value;
          obj.cellColor = body.querySelector('#cm_cell_color_text').value.trim();
          delete obj.color;
          App.save(); App.renderAll(); App.closeModal();
        });
      }
    });
  };
})();(() => {
  'use strict';

  const App = window.App;

  App.openBoardModal = (boardId = null) => {
    const isNew = !boardId;
    const board = isNew
      ? { title: '새 숙제 표', type: 'roster', orientation: 'char-row', color: '', cycleId: 'weekly', showGoldSummary: true }
      : App.state.boards.find(b => b.id === boardId);
    if (!board) return;

    const bodyHtml = `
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
        <div class="field" id="bm_orient_wrap" style="${board.type === 'roster' ? '' : 'display:none;'}">
          <label>원정대 배치 방향</label>
          <select class="select" id="bm_orient">
            <option value="char-row" ${board.orientation === 'char-row' ? 'selected' : ''}>캐릭터가 행(세로) / 숙제가 열(가로)</option>
            <option value="char-col" ${board.orientation === 'char-col' ? 'selected' : ''}>캐릭터가 열(가로) / 숙제가 행(세로)</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label>표 기본 리셋 주기 (상속 기준)</label>
        <select class="select" id="bm_cycle">${App.buildCycleOptions(board.cycleId || 'none', false)}</select>
      </div>
      <div>
        <label class="check-label">
          <input type="checkbox" id="bm_gold_sum" ${board.showGoldSummary ? 'checked' : ''} />
          이 표의 골드 합계 표시 및 상단 총합에 포함
        </label>
      </div>
      ${App.buildColorField('bm_color', board.color, '표 기본 색상 (셀/행/열에서 개별 지정 시 덮어씀)')}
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
        const typeEl = body.querySelector('#bm_type');
        const orientWrap = body.querySelector('#bm_orient_wrap');
        typeEl.addEventListener('change', () => {
          orientWrap.style.display = typeEl.value === 'roster' ? '' : 'none';
        });

        footer.querySelector('#bm_save').addEventListener('click', () => {
          const title = body.querySelector('#bm_title').value.trim() || '제목 없는 표';
          const type = typeEl.value;
          const orientation = body.querySelector('#bm_orient').value;
          const cycleId = body.querySelector('#bm_cycle').value;
          const color = body.querySelector('#bm_color_text').value.trim();
          const showGoldSummary = body.querySelector('#bm_gold_sum').checked;

          if (isNew) {
            App.state.boards.push({
              id: App.uid('bd'), title, type, orientation, color, cycleId, collapsed: false, showGoldSummary, charMeta: {},
              rows: type === 'custom'
                ? [{ id: App.uid('r'), label: '항목 1', color: '', cycleId: '' }]
                : (orientation === 'char-col' ? [{ id: App.uid('r'), label: '숙제 1', color: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } }] : []),
              cols: type === 'custom'
                ? [{ id: App.uid('c'), label: '완료', color: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } }]
                : (orientation === 'char-row' ? [{ id: App.uid('c'), label: '숙제 1', color: '', cycleId: '', defaultCell: { type: 'checkbox', count: 1 } }] : []),
              cells: {}
            });
          } else {
            if (board.type === 'roster' && board.orientation !== orientation) {
              const swapped = {};
              Object.entries(board.cells || {}).forEach(([k, v]) => {
                const [r, c] = k.split('::');
                swapped[`${c}::${r}`] = v;
              });
              const tmp = board.cols; board.cols = board.rows; board.rows = tmp;
              board.cells = swapped;
              board.orientation = orientation;
            }
            board.title = title; board.cycleId = cycleId; board.color = color; board.showGoldSummary = showGoldSummary;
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

  function buildCellConfigFields(prefix, cfg, isCellModal = false) {
    return `
      <div class="sub-box" id="${prefix}_cb_box">
        <div class="field-row">
          <div class="field" style="max-width:130px;">
            <label>체크박스(관문) 수</label>
            <input type="number" class="input" id="${prefix}_cb_count" min="1" max="6" value="${cfg.count || 1}" />
          </div>
          <div class="field">
            <label>거래가능 골드 (관문별 쉼표 구분)</label>
            <input class="input" id="${prefix}_gold_t" value="${App.esc(cfg.goldTradable || '')}" placeholder="예: 7000, 11000" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>귀속 골드 (혼합 보상·싱글 등)</label>
            <input class="input" id="${prefix}_gold_b" value="${App.esc(cfg.goldBound || '')}" placeholder="예: 3000, 5000" />
          </div>
          <div class="field">
            <label>더보기 비용 (입력 시 '더' 버튼 생성)</label>
            <input class="input" id="${prefix}_bonus" value="${App.esc(cfg.bonusCost || '')}" placeholder="예: 1500, 2000" />
          </div>
        </div>
      </div>

      <div class="sub-box" id="${prefix}_rest_box">
        <div class="field-row">
          <div class="field"><label>일일 체크 수</label><input type="number" class="input" id="${prefix}_rest_cnt" min="1" max="4" value="${cfg.count || 1}" /></div>
          ${isCellModal ? `<div class="field"><label>현재 휴식 게이지</label><input type="number" class="input" id="${prefix}_rest_cur" min="0" max="200" value="${cfg.rest || 0}" /></div>` : ''}
          <div class="field"><label>미완료당 증가</label><input type="number" class="input" id="${prefix}_rest_gain" min="0" value="${cfg.restGain ?? 20}" /></div>
          <div class="field"><label>클리어당 소모</label><input type="number" class="input" id="${prefix}_rest_cost" min="0" value="${cfg.restCost ?? 40}" /></div>
          <div class="field"><label>최대치</label><input type="number" class="input" id="${prefix}_rest_max" min="20" value="${cfg.restMax ?? 100}" /></div>
        </div>
      </div>

      <div class="sub-box" id="${prefix}_cnt_box">
        <div class="field-row">
          ${isCellModal ? `<div class="field"><label>현재 값</label><input type="number" class="input" id="${prefix}_cnt_val" value="${cfg.value || 0}" /></div>` : ''}
          <div class="field"><label>증감 단위 (예: 100)</label><input type="number" class="input" id="${prefix}_cnt_step" min="1" value="${cfg.step || 1}" /></div>
          <div class="field"><label>목표치 (예: 600, 0=없음)</label><input type="number" class="input" id="${prefix}_cnt_goal" min="0" value="${cfg.goal || 0}" /></div>
        </div>
        <label class="check-label"><input type="checkbox" id="${prefix}_cnt_gauge" ${cfg.showGauge ? 'checked' : ''} /> 칸별 게이지 바 표시 (황금 나침반 등)</label>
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
    body.querySelector(`#${prefix}_txt_box`).style.display = effType === 'text' ? '' : 'none';
  }

  App.openAxisModal = (boardId, axis, itemId) => {
    const board = App.state.boards.find(b => b.id === boardId);
    if (!board) return;
    const isCharAxis = board.type === 'roster' &&
      ((axis === 'row' && board.orientation === 'char-row') || (axis === 'col' && board.orientation === 'char-col'));

    if (isCharAxis) {
      const ch = App.state.characters.find(c => c.id === itemId);
      if (!ch) return;
      const meta = board.charMeta[itemId] || { color: '', cycleId: '' };
      App.openModal({
        title: `캐릭터 라인 설정: ${ch.name}`,
        bodyHtml: `
          <div class="hint">현재 표("${App.esc(board.title)}")에서 <b>${App.esc(ch.name)}</b> 라인에만 적용되는 색상과 리셋 주기입니다.</div>
          <div class="field">
            <label>캐릭터 메모</label>
            <input class="input" id="ax_cmemo" value="${App.esc(ch.memo || '')}" placeholder="예: 고정팟 목 9시 / 1막 하드 예정" />
          </div>
          <div class="field">
            <label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label>
            <select class="select" id="ax_cycle">${App.buildCycleOptions(meta.cycleId, true)}</select>
          </div>
          ${App.buildColorField('ax_color', meta.color)}
        `,
        footerHtml: `<button class="btn" data-action="close-modal">취소</button><button class="btn btn-primary" id="ax_save">저장</button>`,
        onMount: (body, footer) => {
          App.bindColorField(body, 'ax_color');
          footer.querySelector('#ax_save').addEventListener('click', () => {
            ch.memo = body.querySelector('#ax_cmemo').value.trim();
            board.charMeta[itemId] = {
              cycleId: body.querySelector('#ax_cycle').value,
              color: body.querySelector('#ax_color_text').value.trim()
            };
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
    const def = item.defaultCell || { type: 'checkbox', count: 1, step: 1, goal: 0, clearOnReset: true };
    const showDefault = axis === 'col' || (board.type === 'roster' && board.orientation === 'char-col' && axis === 'row');

    const bodyHtml = `
      <div class="field-row">
        <div class="field"><label>${axis === 'row' ? '행' : '열'} 이름</label><input class="input" id="ax_label" value="${App.esc(item.label)}" /></div>
        <div class="field"><label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label><select class="select" id="ax_cycle">${App.buildCycleOptions(item.cycleId || '', true)}</select></div>
      </div>
      ${App.buildColorField('ax_color', item.color || '')}
      ${showDefault ? `
        <div class="field">
          <label>기본 셀 타입</label>
          <select class="select" id="ax_ctype">
            <option value="checkbox" ${def.type === 'checkbox' ? 'selected' : ''}>체크박스 (3상태 · 골드/더보기 지원)</option>
            <option value="rest" ${def.type === 'rest' ? 'selected' : ''}>휴식 게이지 (일일 리셋 시 자동 누적/소모)</option>
            <option value="counter" ${def.type === 'counter' ? 'selected' : ''}>카운터 / 게이지 (황금 나침반 · 휠/±)</option>
            <option value="text" ${def.type === 'text' ? 'selected' : ''}>텍스트 메모</option>
            <option value="empty" ${def.type === 'empty' ? 'selected' : ''}>빈 칸</option>
          </select>
        </div>
        ${buildCellConfigFields('ax', def, false)}
      ` : ''}
      <div class="field-row">
        <button type="button" class="btn btn-sm" id="ax_prev" ${idx === 0 ? 'disabled' : ''}>${axis === 'row' ? '▲ 위로 이동' : '◀ 왼쪽 이동'}</button>
        <button type="button" class="btn btn-sm" id="ax_next" ${idx === list.length - 1 ? 'disabled' : ''}>${axis === 'row' ? '▼ 아래로 이동' : '▶ 오른쪽 이동'}</button>
      </div>
    `;

    App.openModal({
      title: `${axis === 'row' ? '행' : '열'} 설정`,
      bodyHtml,
      footerHtml: `
        <button class="btn btn-danger" id="ax_del" style="margin-right:auto;">삭제</button>
        <button class="btn" data-action="close-modal">취소</button>
        <button class="btn btn-primary" id="ax_save">저장</button>
      `,
      onMount: (body, footer) => {
        App.bindColorField(body, 'ax_color');
        const ctype = body.querySelector('#ax_ctype');
        if (ctype) {
          ctype.addEventListener('change', () => syncCellConfigVisibility(body, 'ax', ctype.value));
          syncCellConfigVisibility(body, 'ax', ctype.value);
        }
        body.querySelector('#ax_prev').addEventListener('click', () => {
          if (idx <= 0) return;
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          App.save(); App.renderAll(); App.openAxisModal(boardId, axis, itemId);
        });
        body.querySelector('#ax_next').addEventListener('click', () => {
          if (idx >= list.length - 1) return;
          [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
          App.save(); App.renderAll(); App.openAxisModal(boardId, axis, itemId);
        });
        footer.querySelector('#ax_del').addEventListener('click', () => {
          if (!confirm(`"${item.label}" ${axis === 'row' ? '행' : '열'}을 삭제하시겠습니까?`)) return;
          list.splice(idx, 1);
          App.save(); App.renderAll(); App.closeModal();
        });
        footer.querySelector('#ax_save').addEventListener('click', () => {
          item.label = body.querySelector('#ax_label').value.trim() || item.label;
          item.cycleId = body.querySelector('#ax_cycle').value;
          item.color = body.querySelector('#ax_color_text').value.trim();
          if (showDefault && ctype) {
            const t = ctype.value;
            item.defaultCell = {
              type: t,
              count: t === 'rest'
                ? Math.max(1, Math.min(4, parseInt(body.querySelector('#ax_rest_cnt').value, 10) || 1))
                : Math.max(1, Math.min(6, parseInt(body.querySelector('#ax_cb_count').value, 10) || 1)),
              goldTradable: body.querySelector('#ax_gold_t').value.trim(),
              goldBound: body.querySelector('#ax_gold_b').value.trim(),
              bonusCost: body.querySelector('#ax_bonus').value.trim(),
              restGain: Math.max(0, parseInt(body.querySelector('#ax_rest_gain').value, 10) || 0),
              restCost: Math.max(0, parseInt(body.querySelector('#ax_rest_cost').value, 10) || 0),
              restMax: Math.max(20, parseInt(body.querySelector('#ax_rest_max').value, 10) || 100),
              step: Math.max(1, parseInt(body.querySelector('#ax_cnt_step').value, 10) || 1),
              goal: Math.max(0, parseInt(body.querySelector('#ax_cnt_goal').value, 10) || 0),
              showGauge: body.querySelector('#ax_cnt_gauge').checked,
              clearOnReset: body.querySelector('#ax_txt_clear').checked
            };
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
    const res = App.getResolvedCell(board, r, c);
    const effCyc = App.getCycleById(App.getEffectiveCycleId(board, r, c, res));

    const bodyHtml = `
      <div class="hint">
        대상 셀: <b>${App.esc(r.label)}</b> × <b>${App.esc(c.label)}</b> · 유효 주기: <b>${App.esc(effCyc?.name || '없음')}</b><br/>
        캐릭터별로 난이도(노말/하드/싱글)가 다를 때 여기서 개별 골드·더보기 비용만 덮어쓸 수 있습니다.
      </div>
      <div class="field-row">
        <div class="field">
          <label>셀 타입</label>
          <select class="select" id="cm_type">
            <option value="" ${!raw.type ? 'selected' : ''}>기본값 따름 (${App.esc(res.type)})</option>
            <option value="checkbox" ${raw.type === 'checkbox' ? 'selected' : ''}>체크박스 (골드/더보기)</option>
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
      ${App.buildColorField('cm_color', raw.color || '', '개별 셀 색상 (비우면 행/열/표 상속)')}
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
        App.bindColorField(body, 'cm_color');
        const typeSel = body.querySelector('#cm_type');
        const sync = () => syncCellConfigVisibility(body, 'cm', typeSel.value || res.type);
        typeSel.addEventListener('change', sync);
        sync();

        footer.querySelector('#cm_clear').addEventListener('click', () => {
          delete board.cells[key];
          App.save(); App.renderAll(); App.closeModal();
        });

        footer.querySelector('#cm_save').addEventListener('click', () => {
          const obj = App.ensureCellObj(board, rowId, colId);
          if (typeSel.value) obj.type = typeSel.value; else delete obj.type;
          const eff = typeSel.value || res.type;

          if (eff === 'checkbox') {
            obj.count = Math.max(1, Math.min(6, parseInt(body.querySelector('#cm_cb_count').value, 10) || 1));
            obj.goldTradable = body.querySelector('#cm_gold_t').value.trim();
            obj.goldBound = body.querySelector('#cm_gold_b').value.trim();
            obj.bonusCost = body.querySelector('#cm_bonus').value.trim();
          } else if (eff === 'rest') {
            obj.count = Math.max(1, Math.min(4, parseInt(body.querySelector('#cm_rest_cnt').value, 10) || 1));
            obj.rest = Math.max(0, Math.min(200, parseInt(body.querySelector('#cm_rest_cur').value, 10) || 0));
            obj.restGain = Math.max(0, parseInt(body.querySelector('#cm_rest_gain').value, 10) || 0);
            obj.restCost = Math.max(0, parseInt(body.querySelector('#cm_rest_cost').value, 10) || 0);
            obj.restMax = Math.max(20, parseInt(body.querySelector('#cm_rest_max').value, 10) || 100);
          } else if (eff === 'counter') {
            obj.value = Math.max(0, parseInt(body.querySelector('#cm_cnt_val').value, 10) || 0);
            obj.step = Math.max(1, parseInt(body.querySelector('#cm_cnt_step').value, 10) || 1);
            obj.goal = Math.max(0, parseInt(body.querySelector('#cm_cnt_goal').value, 10) || 0);
            obj.showGauge = body.querySelector('#cm_cnt_gauge').checked;
          } else if (eff === 'text') {
            obj.clearOnReset = body.querySelector('#cm_txt_clear').checked;
          }
          obj.cycleId = body.querySelector('#cm_cycle').value;
          obj.color = body.querySelector('#cm_color_text').value.trim();
          App.save(); App.renderAll(); App.closeModal();
        });
      }
    });
  };
})();