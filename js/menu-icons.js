(() => {
  'use strict';

  const App = window.App;

  const DEFAULT_LOA_EMOJIS = [
    ['레이드', '⚔️'], ['가디언', '🛡️'], ['쿠르잔/카던', '🔥'], ['황금 나침반', '🧭'],
    ['모험섬', '🏝️'], ['골드', '🪙'], ['재련/보석', '💎'], ['상점', '🛒'],
    ['이벤트', '🎁'], ['의뢰/에포나', '📜'], ['낙원/생활', '🌿'], ['명예', '👑'],
    ['영지', '🏠'], ['필드보스', '👹'], ['카오스게이트', '🌀'], ['메모', '📝'],
    ['중요', '⭐'], ['카드', '🃏'], ['항해/주화', '⚓'], ['물약/배템', '🧪']
  ];

  function fileBaseName(name) {
    return String(name || '').replace(/\.[^/.]+$/, '').trim() || '아이콘';
  }

  App.openIconsModal = (opts = {}) => {
    let activeTab = opts.tab || 'custom';
    let selectedCustomId = null;
    let selectedClassName = null;
    const onReturn = typeof opts.onReturn === 'function' ? opts.onReturn : null;

    function renderModal() {
      const customList = App.state.customIcons || [];
      const classMap = App.state.classIcons || {};
      const classNames = Object.keys(classMap);

      const footerHtml = `
        ${onReturn ? `<button class="btn" id="ic_return" style="margin-right:auto;">← 이전 설정으로 돌아가기</button>` : ''}
        <button class="btn btn-primary" data-action="close-modal">닫기</button>
      `;

      const tabBarHtml = `
        <div class="tab-bar">
          <button type="button" class="tab-btn ${activeTab === 'custom' ? 'active' : ''}" data-ic-tab="custom">
            ✨ 숙제·제목 아이콘 보관함 (${customList.length})
          </button>
          <button type="button" class="tab-btn ${activeTab === 'class' ? 'active' : ''}" data-ic-tab="class">
            🛡 직업 아이콘 (${classNames.length})
          </button>
        </div>
      `;

      const bodyHtml = activeTab === 'custom'
        ? `${tabBarHtml}${buildCustomTabHtml(customList)}`
        : `${tabBarHtml}${buildClassTabHtml(classMap, classNames)}`;

      App.openModal({
        title: '아이콘 관리',
        bodyHtml,
        footerHtml,
        large: true,
        onMount: (body, footer) => {
          footer.querySelector('#ic_return')?.addEventListener('click', () => onReturn());
          body.querySelectorAll('[data-ic-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
              activeTab = btn.dataset.icTab;
              renderModal();
            });
          });

          if (activeTab === 'custom') bindCustomTab(body);
          else bindClassTab(body);
        }
      });
    }

    /* ===== Tab 1: 숙제·제목 아이콘 보관함 ===== */
    function buildCustomTabHtml(list) {
      const selected = list.find(x => x.id === selectedCustomId) || null;
      const tilesHtml = list.length
        ? list.map(ic => `
            <div class="icon-tile-wrap" draggable="true" data-drag-ic="${App.esc(ic.id)}">
              <button type="button" class="icon-tile ${ic.id === selectedCustomId ? 'active' : ''}" data-sel-ic="${App.esc(ic.id)}" title="${App.esc(ic.name || '아이콘')} (클릭: 편집 / 드래그: 순서 이동)">
                ${App.renderAxisIcon?.(ic.value, ic.colorMode) || ''}
              </button>
              <button type="button" class="icon-tile-del" data-del-ic="${App.esc(ic.id)}" title="삭제">×</button>
            </div>
          `).join('')
        : `<span class="icon-palette-empty">아직 보관된 아이콘이 없습니다. 아래에서 이미지 여러 장을 올리거나 URL·기본 이모지를 추가해 보세요.</span>`;

      const editorHtml = selected ? `
        <div class="sub-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.9em;">선택한 아이콘 편집</strong>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn btn-sm" id="ci_move_prev" title="왼쪽으로 이동">◀</button>
              <button type="button" class="btn btn-sm" id="ci_move_next" title="오른쪽으로 이동">▶</button>
              <button type="button" class="btn btn-sm btn-danger" id="ci_del_sel">삭제</button>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div class="axis-icon-preview" id="ci_edit_prev">${App.renderAxisIcon?.(selected.value, selected.colorMode) || ''}</div>
            <input class="input" id="ci_edit_name" value="${App.esc(selected.name || '')}" placeholder="아이콘 이름" style="flex:1;min-width:110px;" />
            <input class="input" id="ci_edit_val" value="${App.esc(selected.value || '')}" placeholder="이미지 URL 또는 이모지" style="flex:2;min-width:160px;" />
            <select class="select" id="ci_edit_mode" style="width:auto;min-width:105px;">
              <option value="original" ${(selected.colorMode || 'original') === 'original' ? 'selected' : ''}>원본 색상</option>
              <option value="mono" ${selected.colorMode === 'mono' ? 'selected' : ''}>테마 단색</option>
              <option value="invert-dark" ${selected.colorMode === 'invert-dark' ? 'selected' : ''}>다크 반전</option>
              <option value="invert-light" ${selected.colorMode === 'invert-light' ? 'selected' : ''}>라이트 반전</option>
            </select>
            <button type="button" class="btn btn-sm btn-primary" id="ci_edit_save">적용</button>
          </div>
        </div>
      ` : '';

      return `
        <div class="hint">
          여기에 모아둔 아이콘은 행·열 제목칸 우클릭 설정창에서 <b>클릭 한 번으로 바로 선택</b>할 수 있습니다.<br/>
          이미지 파일은 저장 공간 절약을 위해 <b>48px WebP로 자동 압축</b>됩니다. 타일을 드래그해 순서도 바꿀 수 있습니다.
        </div>

        <div class="quick-bar">
          <input type="file" id="ci_multi_file" accept="image/*" multiple style="display:none;" />
          <button type="button" class="btn btn-primary btn-sm" id="ci_btn_upload">📁 이미지 여러 장 업로드</button>
          <button type="button" class="btn btn-sm" id="ci_btn_emoji_preset">✨ 로아 기본 이모지 채우기</button>
          ${list.length ? `<button type="button" class="btn btn-sm btn-danger" id="ci_btn_clear_all" style="margin-left:auto;">보관함 비우기</button>` : ''}
        </div>

        <div class="icon-palette is-manager" id="ci_palette">${tilesHtml}</div>
        ${editorHtml}

        <div class="sub-box">
          <div class="field">
            <label>URL / 이모지 직접 추가 (여러 줄 입력 시 한꺼번에 등록 · "이름 | URL" 형식도 가능)</label>
            <textarea class="textarea" id="ci_bulk_input" style="min-height:62px;" placeholder="https://example.com/raid.png&#10;카제로스 | https://example.com/kazeroth.png&#10;⚔️"></textarea>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:6px;">
              <label style="font-size:0.84em;color:var(--text-muted);font-weight:700;">기본 색상 모드</label>
              <select class="select" id="ci_bulk_mode" style="width:auto;">
                <option value="original">원본 색상</option>
                <option value="mono">테마 단색</option>
                <option value="invert-dark">다크 반전</option>
                <option value="invert-light">라이트 반전</option>
              </select>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="ci_btn_bulk_add">+ 보관함에 추가</button>
          </div>
        </div>
      `;
    }

    function bindCustomTab(body) {
      const list = App.state.customIcons;
      const fileInp = body.querySelector('#ci_multi_file');

      body.querySelector('#ci_btn_upload')?.addEventListener('click', () => fileInp.click());
      fileInp?.addEventListener('change', async () => {
        const files = Array.from(fileInp.files || []);
        fileInp.value = '';
        if (!files.length) return;
        let added = 0;
        for (const f of files) {
          try {
            const dataUrl = await App.compressIconFile(f, 48);
            list.push({ id: App.uid('ic'), name: fileBaseName(f.name), value: dataUrl, colorMode: 'original' });
            added++;
          } catch { /* skip broken file */ }
        }
        if (added) {
          App.save();
          App.toast(`아이콘 ${added}개를 보관함에 추가했습니다.`);
          renderModal();
        } else {
          App.toast('올바른 이미지 파일이 없습니다.', true);
        }
      });

      body.querySelector('#ci_btn_emoji_preset')?.addEventListener('click', () => {
        const existing = new Set(list.map(x => x.value));
        let added = 0;
        DEFAULT_LOA_EMOJIS.forEach(([name, emoji]) => {
          if (!existing.has(emoji)) {
            list.push({ id: App.uid('ic'), name, value: emoji, colorMode: 'original' });
            existing.add(emoji);
            added++;
          }
        });
        if (!added) return App.toast('기본 이모지가 이미 모두 들어있습니다.');
        App.save();
        App.toast(`기본 이모지 ${added}개를 추가했습니다.`);
        renderModal();
      });

      body.querySelector('#ci_btn_clear_all')?.addEventListener('click', () => {
        if (!confirm('보관함의 모든 숙제·제목 아이콘을 비우시겠습니까?\n(이미 표 제목에 적용된 아이콘은 유지됩니다.)')) return;
        App.state.customIcons = [];
        selectedCustomId = null;
        App.save();
        renderModal();
      });

      body.querySelector('#ci_btn_bulk_add')?.addEventListener('click', () => {
        const raw = body.querySelector('#ci_bulk_input').value;
        const mode = body.querySelector('#ci_bulk_mode').value || 'original';
        const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        if (!lines.length) return App.toast('추가할 이미지 URL이나 이모지를 입력해 주세요.', true);

        const existing = new Set(list.map(x => x.value));
        let added = 0;
        lines.forEach(line => {
          let name = '';
          let val = line;
          const barIdx = line.indexOf('|');
          if (barIdx > 0 && !line.startsWith('<svg')) {
            name = line.slice(0, barIdx).trim();
            val = line.slice(barIdx + 1).trim();
          }
          if (!val || existing.has(val)) return;
          if (!name) {
            if (/^https?:\/\//i.test(val)) {
              const tail = val.split('?')[0].split('/').pop() || '아이콘';
              name = fileBaseName(decodeURIComponent(tail));
            } else {
              name = val.slice(0, 10);
            }
          }
          list.push({ id: App.uid('ic'), name, value: val, colorMode: mode });
          existing.add(val);
          added++;
        });

        if (!added) return App.toast('새로 추가된 항목이 없습니다. (중복 제외)', true);
        App.save();
        App.toast(`아이콘 ${added}개를 보관함에 추가했습니다.`);
        renderModal();
      });

      body.querySelectorAll('[data-sel-ic]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.selIc;
          selectedCustomId = selectedCustomId === id ? null : id;
          renderModal();
        });
      });

      body.querySelectorAll('[data-del-ic]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.dataset.delIc;
          App.state.customIcons = App.state.customIcons.filter(x => x.id !== id);
          if (selectedCustomId === id) selectedCustomId = null;
          App.save();
          renderModal();
        });
      });

      // Drag-and-drop reorder inside icon palette
      let dragIcId = null;
      body.querySelectorAll('[data-drag-ic]').forEach(wrap => {
        wrap.addEventListener('dragstart', (e) => {
          dragIcId = wrap.dataset.dragIc;
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', dragIcId);
        });
        wrap.addEventListener('dragover', (e) => {
          if (!dragIcId || dragIcId === wrap.dataset.dragIc) return;
          e.preventDefault();
        });
        wrap.addEventListener('drop', (e) => {
          if (!dragIcId || dragIcId === wrap.dataset.dragIc) return;
          e.preventDefault();
          const rect = wrap.getBoundingClientRect();
          const after = e.clientX > rect.left + rect.width / 2;
          if (App.moveItemById(App.state.customIcons, dragIcId, wrap.dataset.dragIc, after)) {
            App.save();
            renderModal();
          }
          dragIcId = null;
        });
      });

      // Selected item editor bindings
      const selIdx = list.findIndex(x => x.id === selectedCustomId);
      if (selIdx >= 0) {
        const sel = list[selIdx];
        const prev = body.querySelector('#ci_edit_prev');
        const nameInp = body.querySelector('#ci_edit_name');
        const valInp = body.querySelector('#ci_edit_val');
        const modeSel = body.querySelector('#ci_edit_mode');

        const syncPrev = () => {
          prev.innerHTML = App.renderAxisIcon?.(valInp.value, modeSel.value) || '';
        };
        valInp?.addEventListener('input', syncPrev);
        modeSel?.addEventListener('change', syncPrev);

        body.querySelector('#ci_move_prev')?.addEventListener('click', () => {
          if (selIdx <= 0) return;
          const [m] = list.splice(selIdx, 1);
          list.splice(selIdx - 1, 0, m);
          App.save(); renderModal();
        });
        body.querySelector('#ci_move_next')?.addEventListener('click', () => {
          if (selIdx >= list.length - 1) return;
          const [m] = list.splice(selIdx, 1);
          list.splice(selIdx + 1, 0, m);
          App.save(); renderModal();
        });
        body.querySelector('#ci_del_sel')?.addEventListener('click', () => {
          list.splice(selIdx, 1);
          selectedCustomId = null;
          App.save(); renderModal();
        });
        body.querySelector('#ci_edit_save')?.addEventListener('click', () => {
          const nextVal = valInp.value.trim();
          if (!nextVal) return App.toast('아이콘 URL이나 이모지를 입력해 주세요.', true);
          sel.name = nameInp.value.trim() || sel.name;
          sel.value = nextVal;
          sel.colorMode = modeSel.value || 'original';
          App.save();
          App.toast('아이콘 정보를 수정했습니다.');
          renderModal();
        });
      }
    }

    /* ===== Tab 2: 직업 아이콘 ===== */
    function buildClassTabHtml(classMap, classNames) {
      const editTarget = selectedClassName && classMap[selectedClassName] ? classMap[selectedClassName] : null;
      const cardsHtml = classNames.map(cls => `
        <div class="icon-card" style="${cls === selectedClassName ? 'border-color:var(--accent);' : ''}">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            ${App.renderClassIcon(cls)}
            <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${App.esc(cls)}">${App.esc(cls)}</span>
          </div>
          <div style="display:flex;gap:4px;flex-shrink:0;">
            <button type="button" class="btn btn-sm" data-edit-cls="${App.esc(cls)}">편집</button>
          </div>
        </div>
      `).join('');

      return `
        <div class="hint">
          직업별 아이콘을 수정하거나 신규 출시 직업을 직접 추가할 수 있습니다. (아이콘 크기는 <b>테마 / 밀도</b>에서 조절)<br/>
          이미지 파일 업로드 시 48px WebP로 자동 압축되며, 검은색/흰색 단색 아이콘은 색상 모드를 <b>테마 단색</b>으로 바꾸면 테마에 맞춰 자동 변색됩니다.
        </div>

        <div class="sub-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.9em;">${selectedClassName ? `직업 아이콘 편집: ${App.esc(selectedClassName)}` : '직업 아이콘 추가 / 덮어쓰기'}</strong>
            ${selectedClassName ? `<button type="button" class="btn btn-sm" id="cl_cancel_edit">새 직업 추가 모드로</button>` : ''}
          </div>
          <div class="field-row">
            <div class="field" style="max-width:165px;">
              <label>직업명</label>
              <input class="input" id="cl_name" value="${App.esc(selectedClassName || '')}" placeholder="예: 환수사, 신규직업" />
            </div>
            <div class="field">
              <label>이미지 URL 또는 SVG 코드</label>
              <input class="input" id="cl_val" value="${App.esc(editTarget?.value || '')}" placeholder="https://... 또는 파일 업로드" />
            </div>
            <div class="field" style="max-width:135px;">
              <label>색상 모드</label>
              <select class="select" id="cl_mode">
                <option value="original" ${(editTarget?.colorMode || 'original') === 'original' ? 'selected' : ''}>원본 색상</option>
                <option value="mono" ${editTarget?.colorMode === 'mono' ? 'selected' : ''}>테마 단색</option>
                <option value="invert-dark" ${editTarget?.colorMode === 'invert-dark' ? 'selected' : ''}>다크 반전</option>
                <option value="invert-light" ${editTarget?.colorMode === 'invert-light' ? 'selected' : ''}>라이트 반전</option>
              </select>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <input type="file" id="cl_file" accept="image/*" style="display:none;" />
            <button type="button" class="btn btn-sm" id="cl_upload">📁 이미지 파일 업로드</button>
            <button type="button" class="btn btn-sm btn-primary" id="cl_save">저장</button>
            ${selectedClassName ? `<button type="button" class="btn btn-sm btn-danger" id="cl_del" style="margin-left:auto;">이 직업 삭제</button>` : ''}
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:0.84em;color:var(--text-muted);font-weight:700;">전체 색상 모드 일괄 변경:</span>
            <select class="select" id="cl_bulk_mode" style="width:auto;padding:4px 8px;">
              <option value="original">원본 색상</option>
              <option value="mono">테마 단색</option>
              <option value="invert-dark">다크 반전</option>
              <option value="invert-light">라이트 반전</option>
            </select>
            <button type="button" class="btn btn-sm" id="cl_bulk_apply">일괄 적용</button>
          </div>
          <button type="button" class="btn btn-sm" id="cl_reset_def">기본 배지 복원</button>
        </div>

        <div class="icon-grid">${cardsHtml}</div>
      `;
    }

    function bindClassTab(body) {
      const nameInp = body.querySelector('#cl_name');
      const valInp = body.querySelector('#cl_val');
      const modeSel = body.querySelector('#cl_mode');
      const fileInp = body.querySelector('#cl_file');

      body.querySelector('#cl_cancel_edit')?.addEventListener('click', () => {
        selectedClassName = null;
        renderModal();
      });

      body.querySelector('#cl_upload')?.addEventListener('click', () => fileInp.click());
      fileInp?.addEventListener('change', async () => {
        const file = fileInp.files?.[0];
        fileInp.value = '';
        if (!file) return;
        try {
          valInp.value = await App.compressIconFile(file, 48);
          if (!nameInp.value.trim()) nameInp.value = fileBaseName(file.name);
          App.toast('직업 아이콘을 48px로 압축했습니다. 저장을 눌러주세요.');
        } catch (err) {
          App.toast(err.message || '이미지 처리에 실패했습니다.', true);
        }
      });

      body.querySelector('#cl_save')?.addEventListener('click', () => {
        const clsName = nameInp.value.trim();
        const val = valInp.value.trim();
        if (!clsName) return App.toast('직업명을 입력해 주세요.', true);
        if (!val) return App.toast('이미지 URL, SVG 또는 업로드 파일을 지정해 주세요.', true);
        App.state.classIcons[clsName] = {
          type: val.startsWith('<svg') ? 'svg' : 'img',
          value: val,
          colorMode: modeSel.value || 'original'
        };
        selectedClassName = clsName;
        App.save();
        App.renderAll();
        App.toast(`"${clsName}" 아이콘을 저장했습니다.`);
        renderModal();
      });

      body.querySelector('#cl_del')?.addEventListener('click', () => {
        if (!selectedClassName) return;
        if (!confirm(`"${selectedClassName}" 직업 아이콘을 삭제하시겠습니까?`)) return;
        delete App.state.classIcons[selectedClassName];
        selectedClassName = null;
        App.save();
        App.renderAll();
        renderModal();
      });

      body.querySelector('#cl_bulk_apply')?.addEventListener('click', () => {
        const m = body.querySelector('#cl_bulk_mode').value || 'original';
        Object.values(App.state.classIcons).forEach(ic => { if (ic) ic.colorMode = m; });
        App.save();
        App.renderAll();
        App.toast('모든 직업 아이콘의 색상 모드를 변경했습니다.');
        renderModal();
      });

      body.querySelector('#cl_reset_def')?.addEventListener('click', () => {
        if (!confirm('모든 직업 아이콘을 기본 글자 배지로 초기화하시겠습니까?')) return;
        App.state.classIcons = App.buildDefaultIcons();
        selectedClassName = null;
        App.save();
        App.renderAll();
        renderModal();
      });

      body.querySelectorAll('[data-edit-cls]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedClassName = btn.dataset.editCls;
          renderModal();
        });
      });
    }

    renderModal();
  };
})(); // menu-icons.js 끝