(() => {
  'use strict';

  const App = window.App;

  App.openCyclesModal = () => {
    const buildList = () => App.state.cycles.map((c, idx) => `
      <div class="list-row">
        <div>
          <div style="font-weight:700;">${App.esc(c.name)}</div>
          <div style="font-size:0.84em;color:var(--text-muted);">${App.esc(App.describeCycle(c))}</div>
        </div>
        <div style="display:flex;gap:5px;">
          ${c.type !== 'none' ? `<button type="button" class="btn btn-sm" data-cy="run" data-id="${App.esc(c.id)}">지금 리셋</button>` : ''}
          <button type="button" class="btn btn-sm" data-cy="edit" data-idx="${idx}">수정</button>
          <button type="button" class="btn btn-sm btn-danger" data-cy="del" data-idx="${idx}" ${App.state.cycles.length <= 1 ? 'disabled' : ''}>삭제</button>
        </div>
      </div>
    `).join('');

    const bodyHtml = `
      <div class="hint">모든 주기는 <b>한국 시간(KST, UTC+9)</b> 기준입니다. 기본 주기(일일/주간/무기한)도 수정하거나 새 주기를 무제한 추가할 수 있습니다.</div>
      <div class="list-box" id="cy_list">${buildList()}</div>

      <div style="border-top:1px solid var(--border-color);padding-top:12px;">
        <h4 style="margin:0 0 10px;" id="cy_title">새 리셋 주기 추가</h4>
        <input type="hidden" id="cy_edit_id" value="" />
        <div class="field-row">
          <div class="field"><label>주기 이름</label><input class="input" id="cy_name" placeholder="예: 격주 수요일, 매월 말일" /></div>
          <div class="field">
            <label>유형</label>
            <select class="select" id="cy_type">
              <option value="daily">매일 (시간 지정)</option>
              <option value="weekly">매주 (요일 복수 선택)</option>
              <option value="monthly">매월 (1~31일 / 말일)</option>
              <option value="interval">N일마다 (격주 등)</option>
              <option value="none">리셋 안 함 (무기한)</option>
            </select>
          </div>
          <div class="field" id="cy_time_wrap" style="max-width:130px;">
            <label>시각 (KST)</label>
            <input type="time" class="input" id="cy_time" value="06:00" />
          </div>
        </div>

        <div class="field" id="cy_weekly_wrap" style="margin-top:8px;display:none;">
          <label>요일 선택 (복수 선택 가능)</label>
          <div class="weekday-pills" id="cy_wds">
            ${App.WEEKDAYS_KO.map((w, i) => `<span class="weekday-pill ${i === 3 ? 'active' : ''}" data-wd="${i}">${w}</span>`).join('')}
          </div>
        </div>

        <div class="field-row" id="cy_monthly_wrap" style="margin-top:8px;display:none;">
          <div class="field"><label>일자 (1~31)</label><input type="number" class="input" id="cy_dom" min="1" max="31" value="1" /></div>
          <div class="field" style="justify-content:center;">
            <label class="check-label"><input type="checkbox" id="cy_lastday" /> 매월 말일</label>
          </div>
        </div>

        <div class="field-row" id="cy_interval_wrap" style="margin-top:8px;display:none;">
          <div class="field"><label>간격 (일)</label><input type="number" class="input" id="cy_int" min="1" value="14" /></div>
          <div class="field"><label>기준 시작일 (KST)</label><input type="date" class="input" id="cy_anchor" value="2026-01-07" /></div>
        </div>

        <div style="display:flex;gap:8px;margin-top:10px;">
          <button type="button" class="btn btn-primary" id="cy_save">주기 추가</button>
          <button type="button" class="btn" id="cy_cancel" style="display:none;">편집 취소</button>
        </div>
      </div>
    `;

    App.openModal({
      title: '리셋 주기 관리 (KST)',
      large: true,
      bodyHtml,
      footerHtml: `<button class="btn btn-primary" data-action="close-modal">닫기</button>`,
      onMount: (body) => {
        const listEl = body.querySelector('#cy_list');
        const typeEl = body.querySelector('#cy_type');

        const syncVis = () => {
          const t = typeEl.value;
          body.querySelector('#cy_time_wrap').style.display = t === 'none' ? 'none' : '';
          body.querySelector('#cy_weekly_wrap').style.display = t === 'weekly' ? '' : 'none';
          body.querySelector('#cy_monthly_wrap').style.display = t === 'monthly' ? '' : 'none';
          body.querySelector('#cy_interval_wrap').style.display = t === 'interval' ? '' : 'none';
        };
        typeEl.addEventListener('change', syncVis);
        syncVis();

        body.querySelector('#cy_wds').addEventListener('click', e => {
          const p = e.target.closest('.weekday-pill');
          if (p) p.classList.toggle('active');
        });

        const resetForm = () => {
          body.querySelector('#cy_edit_id').value = '';
          body.querySelector('#cy_title').textContent = '새 리셋 주기 추가';
          body.querySelector('#cy_save').textContent = '주기 추가';
          body.querySelector('#cy_cancel').style.display = 'none';
          body.querySelector('#cy_name').value = '';
          typeEl.value = 'daily';
          body.querySelector('#cy_time').value = '06:00';
          syncVis();
        };
        body.querySelector('#cy_cancel').addEventListener('click', resetForm);

        body.querySelector('#cy_save').addEventListener('click', () => {
          const editId = body.querySelector('#cy_edit_id').value;
          const name = body.querySelector('#cy_name').value.trim();
          if (!name) return App.toast('주기 이름을 입력해 주세요.', true);
          const type = typeEl.value;
          const days = [...body.querySelectorAll('#cy_wds .weekday-pill.active')].map(el => parseInt(el.dataset.wd, 10));
          if (type === 'weekly' && !days.length) return App.toast('요일을 최소 1개 선택해 주세요.', true);

          const payload = {
            id: editId || App.uid('cyc'),
            name, type,
            time: body.querySelector('#cy_time').value || '06:00',
            days,
            dayOfMonth: Math.max(1, Math.min(31, parseInt(body.querySelector('#cy_dom').value, 10) || 1)),
            isLastDay: body.querySelector('#cy_lastday').checked,
            intervalDays: Math.max(1, parseInt(body.querySelector('#cy_int').value, 10) || 14),
            anchorDate: body.querySelector('#cy_anchor').value || '2026-01-07',
            lastAppliedAt: Date.now()
          };

          if (editId) {
            const i = App.state.cycles.findIndex(c => c.id === editId);
            if (i >= 0) {
              payload.lastAppliedAt = App.state.cycles[i].lastAppliedAt || Date.now();
              App.state.cycles[i] = payload;
            }
          } else {
            App.state.cycles.push(payload);
          }

          App.save(); App.renderTimers(); App.renderBoards();
          listEl.innerHTML = buildList();
          resetForm();
          App.toast('리셋 주기를 저장했습니다.');
        });

        listEl.addEventListener('click', e => {
          const btn = e.target.closest('button[data-cy]');
          if (!btn) return;
          const act = btn.dataset.cy;
          if (act === 'run') {
            const c = App.getCycleById(btn.dataset.id);
            if (confirm(`"${c?.name}" 주기의 모든 숙제를 지금 초기화하시겠습니까?`)) App.applyResetForCycle(btn.dataset.id, true);
          } else if (act === 'edit') {
            const c = App.state.cycles[parseInt(btn.dataset.idx, 10)];
            if (!c) return;
            body.querySelector('#cy_edit_id').value = c.id;
            body.querySelector('#cy_title').textContent = `주기 수정: ${c.name}`;
            body.querySelector('#cy_save').textContent = '수정 저장';
            body.querySelector('#cy_cancel').style.display = '';
            body.querySelector('#cy_name').value = c.name;
            typeEl.value = c.type;
            body.querySelector('#cy_time').value = c.time || '06:00';
            body.querySelectorAll('#cy_wds .weekday-pill').forEach(p => {
              p.classList.toggle('active', (c.days || []).includes(parseInt(p.dataset.wd, 10)));
            });
            body.querySelector('#cy_dom').value = c.dayOfMonth || 1;
            body.querySelector('#cy_lastday').checked = !!c.isLastDay;
            body.querySelector('#cy_int').value = c.intervalDays || 14;
            body.querySelector('#cy_anchor').value = c.anchorDate || '2026-01-07';
            syncVis();
          } else if (act === 'del') {
            const idx = parseInt(btn.dataset.idx, 10);
            const c = App.state.cycles[idx];
            if (!confirm(`"${c.name}" 주기를 삭제하시겠습니까?`)) return;
            App.state.cycles.splice(idx, 1);
            App.save(); App.renderTimers(); App.renderBoards();
            listEl.innerHTML = buildList();
          }
        });
      }
    });
  };
})();