(() => {
  'use strict';

  const App = window.App;

  App.openBoardModal = (boardId = null) => {
    const isNew = !boardId;
    const board = isNew
      ? { title: '새 숙제 표', type: 'roster', orientation: 'char-row', color: '', cycleId: 'weekly' }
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

          if (isNew) {
            App.state.boards.push({
              id: App.uid('bd'), title, type, orientation, color, cycleId, collapsed: false, charMeta: {},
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
              const tmp = board.cols;
              board.cols = board.rows;
              board.rows = tmp;
              board.cells = swapped;
              board.orientation = orientation;
            }
            board.title = title;
            board.cycleId = cycleId;
            board.color = color;
          }
          App.save();
          App.renderBoards();
          App.closeModal();
        });

        footer.querySelector('#bm_dup')?.addEventListener('click', () => {
          const copy = App.clone(board);
          copy.id = App.uid('bd');
          copy.title = `${board.title} (사본)`;
          App.state.boards.push(copy);
          App.save();
          App.renderBoards();
          App.closeModal();
          App.toast('표를 복제했습니다.');
        });

        footer.querySelector('#bm_del')?.addEventListener('click', () => {
          if (!confirm(`"${board.title}" 표를 삭제하시겠습니까?`)) return;
          App.state.boards = App.state.boards.filter(b => b.id !== board.id);
          App.save();
          App.renderBoards();
          App.closeModal();
          App.toast('표를 삭제했습니다.');
        });
      }
    });
  };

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
            <label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label>
            <select class="select" id="ax_cycle">${App.buildCycleOptions(meta.cycleId, true)}</select>
          </div>
          ${App.buildColorField('ax_color', meta.color)}
        `,
        footerHtml: `<button class="btn" data-action="close-modal">취소</button><button class="btn btn-primary" id="ax_save">저장</button>`,
        onMount: (body, footer) => {
          App.bindColorField(body, 'ax_color');
          footer.querySelector('#ax_save').addEventListener('click', () => {
            board.charMeta[itemId] = {
              cycleId: body.querySelector('#ax_cycle').value,
              color: body.querySelector('#ax_color_text').value.trim()
            };
            App.save();
            App.renderBoards();
            App.closeModal();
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
      <div class="field">
        <label>${axis === 'row' ? '행' : '열'} 이름</label>
        <input class="input" id="ax_label" value="${App.esc(item.label)}" />
      </div>
      <div class="field">
        <label>리셋 주기 (상속: 셀 → 행 → 열 → 표)</label>
        <select class="select" id="ax_cycle">${App.buildCycleOptions(item.cycleId || '', true)}</select>
      </div>
      ${App.buildColorField('ax_color', item.color || '')}
      ${showDefault ? `
        <div class="field-row">
          <div class="field">
            <label>기본 셀 타입</label>
            <select class="select" id="ax_ctype">
              <option value="checkbox" ${def.type === 'checkbox' ? 'selected' : ''}>체크박스 (3상태)</option>
              <option value="counter" ${def.type === 'counter' ? 'selected' : ''}>카운터 (휠/±)</option>
              <option value="text" ${def.type === 'text' ? 'selected' : ''}>텍스트 메모</option>
              <option value="empty" ${def.type === 'empty' ? 'selected' : ''}>빈 칸</option>
            </select>
          </div>
          <div class="field" id="ax_cb_wrap">
            <label>체크박스 개수 (1~6)</label>
            <input type="number" class="input" id="ax_cb_count" min="1" max="6" value="${def.count || 1}" />
          </div>
          <div class="field" id="ax_step_wrap">
            <label>증감 단위</label>
            <input type="number" class="input" id="ax_step" min="1" value="${def.step || 1}" />
          </div>
          <div class="field" id="ax_goal_wrap">
            <label>목표치 (0=없음)</label>
            <input type="number" class="input" id="ax_goal" min="0" value="${def.goal || 0}" />
          </div>
        </div>
        <div id="ax_txt_wrap">
          <label class="check-label"><input type="checkbox" id="ax_txt_clear" ${def.clearOnReset !== false ? 'checked' : ''} /> 리셋 시 텍스트 비우기</label>
        </div>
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
        const syncVis = () => {
          const ct = body.querySelector('#ax_ctype')?.value;
          if (!ct) return;
          body.querySelector('#ax_cb_wrap').style.display = ct === 'checkbox' ? '' : 'none';
          body.querySelector('#ax_step_wrap').style.display = ct === 'counter' ? '' : 'none';
          body.querySelector('#ax_goal_wrap').style.display = ct === 'counter' ? '' : 'none';
          body.querySelector('#ax_txt_wrap').style.display = ct === 'text' ? '' : 'none';
        };
        body.querySelector('#ax_ctype')?.addEventListener('change', syncVis);
        syncVis();

        body.querySelector('#ax_prev').addEventListener('click', () => {
          if (idx <= 0) return;
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          App.save(); App.renderBoards(); App.openAxisModal(boardId, axis, itemId);
        });
        body.querySelector('#ax_next').addEventListener('click', () => {
          if (idx >= list.length - 1) return;
          [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
          App.save(); App.renderBoards(); App.openAxisModal(boardId, axis, itemId);
        });
        footer.querySelector('#ax_del').addEventListener('click', () => {
          if (!confirm(`"${item.label}" ${axis === 'row' ? '행' : '열'}을 삭제하시겠습니까?`)) return;
          list.splice(idx, 1);
          App.save(); App.renderBoards(); App.closeModal();
        });
        footer.querySelector('#ax_save').addEventListener('click', () => {
          item.label = body.querySelector('#ax_label').value.trim() || item.label;
          item.cycleId = body.querySelector('#ax_cycle').value;
          item.color = body.querySelector('#ax_color_text').value.trim();
          if (showDefault) {
            item.defaultCell = {
              type: body.querySelector('#ax_ctype').value,
              count: Math.max(1, Math.min(6, parseInt(body.querySelector('#ax_cb_count').value, 10) || 1)),
              step: Math.max(1, parseInt(body.querySelector('#ax_step').value, 10) || 1),
              goal: Math.max(0, parseInt(body.querySelector('#ax_goal').value, 10) || 0),
              clearOnReset: body.querySelector('#ax_txt_clear').checked
            };
          }
          App.save(); App.renderBoards(); App.closeModal();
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
        대상 셀: <b>${App.esc(r.label)}</b> × <b>${App.esc(c.label)}</b><br/>
        현재 적용 주기: <b>${App.esc(effCyc?.name || '없음')}</b> (상속: 셀 → 행 → 열 → 표)
      </div>
      <div class="field-row">
        <div class="field">
          <label>셀 타입</label>
          <select class="select" id="cm_type">
            <option value="" ${!raw.type ? 'selected' : ''}>기본값 따름 (${App.esc(res.type)})</option>
            <option value="checkbox" ${raw.type === 'checkbox' ? 'selected' : ''}>체크박스 (3상태)</option>
            <option value="counter" ${raw.type === 'counter' ? 'selected' : ''}>카운터 (휠/±)</option>
            <option value="text" ${raw.type === 'text' ? 'selected' : ''}>텍스트 메모</option>
            <option value="empty" ${raw.type === 'empty' ? 'selected' : ''}>빈 칸</option>
          </select>
        </div>
        <div class="field" id="cm_cb_wrap">
          <label>체크박스 개수 (1~6)</label>
          <input type="number" class="input" id="cm_cb_count" min="1" max="6" value="${res.count}" />
        </div>
      </div>
      <div class="field-row" id="cm_cnt_wrap">
        <div class="field"><label>현재 값</label><input type="number" class="input" id="cm_cnt_val" value="${res.value}" /></div>
        <div class="field"><label>증감 단위</label><input type="number" class="input" id="cm_cnt_step" min="1" value="${res.step}" /></div>
        <div class="field"><label>목표치 (0=없음)</label><input type="number" class="input" id="cm_cnt_goal" min="0" value="${res.goal}" /></div>
      </div>
      <div id="cm_txt_wrap">
        <label class="check-label"><input type="checkbox" id="cm_txt_clear" ${res.clearOnReset ? 'checked' : ''} /> 리셋 시 이 셀의 텍스트 비우기 (해제 시 유지)</label>
      </div>
      <div class="field">
        <label>개별 리셋 주기</label>
        <select class="select" id="cm_cycle">${App.buildCycleOptions(raw.cycleId || '', true, '상위(행/열/표) 주기 상속')}</select>
      </div>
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
        const syncVis = () => {
          const eff = typeSel.value || res.type;
          body.querySelector('#cm_cb_wrap').style.display = eff === 'checkbox' ? '' : 'none';
          body.querySelector('#cm_cnt_wrap').style.display = eff === 'counter' ? '' : 'none';
          body.querySelector('#cm_txt_wrap').style.display = eff === 'text' ? '' : 'none';
        };
        typeSel.addEventListener('change', syncVis);
        syncVis();

        footer.querySelector('#cm_clear').addEventListener('click', () => {
          delete board.cells[key];
          App.save(); App.refreshCell(boardId, rowId, colId); App.closeModal();
        });

        footer.querySelector('#cm_save').addEventListener('click', () => {
          const obj = App.ensureCellObj(board, rowId, colId);
          if (typeSel.value) obj.type = typeSel.value; else delete obj.type;
          const eff = typeSel.value || res.type;
          if (eff === 'checkbox') {
            obj.count = Math.max(1, Math.min(6, parseInt(body.querySelector('#cm_cb_count').value, 10) || 1));
          } else if (eff === 'counter') {
            obj.value = parseInt(body.querySelector('#cm_cnt_val').value, 10) || 0;
            obj.step = Math.max(1, parseInt(body.querySelector('#cm_cnt_step').value, 10) || 1);
            obj.goal = Math.max(0, parseInt(body.querySelector('#cm_cnt_goal').value, 10) || 0);
          } else if (eff === 'text') {
            obj.clearOnReset = body.querySelector('#cm_txt_clear').checked;
          }
          obj.cycleId = body.querySelector('#cm_cycle').value;
          obj.color = body.querySelector('#cm_color_text').value.trim();
          App.save(); App.refreshCell(boardId, rowId, colId); App.closeModal();
        });
      }
    });
  };
})();