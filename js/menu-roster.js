(() => {
  'use strict';

  const App = window.App;

  function parseLvl(str) {
    return parseFloat(String(str || '0').replace(/,/g, '')) || 0;
  }

  function getAuthHeader() {
    const rawKey = (App.state.apiKey || '').trim();
    if (!rawKey) throw new Error('로스트아크 API 키를 먼저 입력하고 저장해 주세요.');
    return /^bearer\s+/i.test(rawKey) ? rawKey : `bearer ${rawKey}`;
  }

  async function fetchSiblings(charName) {
    const res = await fetch(`https://developer-lostark.game.onstove.com/characters/${encodeURIComponent(charName.trim())}/siblings`, {
      method: 'GET',
      headers: { accept: 'application/json', authorization: getAuthHeader() }
    });
    if (res.status === 401) throw new Error('API 키가 올바르지 않거나 만료되었습니다. (401)');
    if (res.status === 429) throw new Error('API 호출 한도를 초과했습니다. 잠시 후 다시 시도하세요. (429)');
    if (!res.ok) throw new Error(`API 요청 실패 (HTTP ${res.status})`);
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) throw new Error('해당 캐릭터를 찾을 수 없습니다.');
    return data;
  }

  async function fetchProfile(charName) {
    try {
      const res = await fetch(`https://developer-lostark.game.onstove.com/armories/characters/${encodeURIComponent(charName.trim())}/profiles`, {
        method: 'GET',
        headers: { accept: 'application/json', authorization: getAuthHeader() }
      });
      return res.ok ? await res.json() : null;
    } catch { return null; }
  }

  async function fillCombatPowerBatch(charList) {
    for (let i = 0; i < charList.length; i += 5) {
      await Promise.all(charList.slice(i, i + 5).map(async (ch) => {
        const prof = await fetchProfile(ch.name);
        if (!prof) return;
        if (prof.CombatPower !== undefined && prof.CombatPower !== null && prof.CombatPower !== '') {
          ch.combatPower = String(prof.CombatPower);
        }
        if (prof.ItemAvgLevel) ch.itemLevel = prof.ItemAvgLevel;
        if (prof.CharacterClassName) ch.className = prof.CharacterClassName;
      }));
    }
  }

  App.syncAllLevels = async () => {
    if (!App.state.characters.length) return App.toast('등록된 캐릭터가 없습니다.', true);
    if (!App.state.apiKey) { App.toast('API 키를 먼저 등록해 주세요.', true); App.openRosterModal(); return; }
    const btn = document.getElementById('btn-sync-level');
    if (btn) { btn.disabled = true; btn.textContent = '동기화 중...'; }
    try {
      const checked = new Set();
      const apiMap = new Map();
      for (const ch of App.state.characters) {
        if (checked.has(ch.name)) continue;
        const siblings = await fetchSiblings(ch.name);
        siblings.forEach(s => { checked.add(s.CharacterName); apiMap.set(s.CharacterName, s); });
      }
      let updated = 0;
      const toProfile = [];
      App.state.characters.forEach(ch => {
        const info = apiMap.get(ch.name);
        if (info) {
          ch.className = info.CharacterClassName || ch.className;
          ch.itemLevel = info.ItemAvgLevel || info.ItemMaxLevel || ch.itemLevel;
          ch.server = info.ServerName || ch.server;
          if (info.CombatPower !== undefined && info.CombatPower !== null) ch.combatPower = String(info.CombatPower);
          else toProfile.push(ch);
          updated++;
        }
      });
      if (toProfile.length) await fillCombatPowerBatch(toProfile);
      App.save(); App.renderAll();
      App.toast(`총 ${updated}명의 직업 · 아이템 레벨 · 전투력을 최신화했습니다.`);
    } catch (err) {
      App.toast(err.message || '동기화 중 오류가 발생했습니다.', true);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '↻ 레벨 동기화'; }
    }
  };

  App.openRosterModal = () => {
    let dragCharId = null;
    const classOptions = Object.keys(App.state.classIcons).sort()
      .map(n => `<option value="${App.esc(n)}"></option>`).join('');

    const buildList = () => {
      if (!App.state.characters.length) {
        return `<div style="padding:14px;text-align:center;color:var(--text-muted);">등록된 캐릭터가 없습니다.</div>`;
      }
      return App.state.characters.map((ch, idx) => `
        <div class="list-row" draggable="true" data-char-id="${App.esc(ch.id)}" style="cursor:grab;">
          <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:200px;">
            <span class="drag-handle" title="드래그하여 순서 변경">⋮⋮</span>
            ${App.renderClassIcon(ch.className)}
            <div>
              <div style="font-weight:700;">${ch.isGold ? '<span class="gold-star">★</span> ' : ''}${App.esc(ch.name)}</div>
              <div style="font-size:0.82em;color:var(--text-muted);">
                ${App.esc(ch.server || '-')} · ${App.esc(ch.className)} · Lv.${App.esc(ch.itemLevel || '0')}${ch.combatPower ? ` · ⚔ ${App.esc(ch.combatPower)}` : ''}${ch.memo ? ` · 📝 ${App.esc(ch.memo)}` : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" data-rm="gold" data-idx="${idx}" title="★: 거래+귀속 / ☆: 전액 귀속 전환">${ch.isGold ? '★ 골드' : '☆ 귀속'}</button>
            <button type="button" class="btn btn-sm" data-rm="hide" data-idx="${idx}">${ch.hidden ? '숨김됨' : '표시'}</button>
            <button type="button" class="btn btn-sm btn-icon" data-rm="edit" data-idx="${idx}" title="수정">✎</button>
            <button type="button" class="btn btn-sm btn-danger btn-icon" data-rm="del" data-idx="${idx}" title="삭제">✕</button>
          </div>
        </div>
      `).join('');
    };

    const bodyHtml = `
      <div class="field">
        <label>로스트아크 Open API 키 (외부 전송 없이 본인 브라우저 localStorage에만 저장)</label>
        <div class="field-row">
          <div class="field" style="flex:3;">
            <input type="password" class="input" id="rm_key" value="${App.esc(App.state.apiKey || '')}" placeholder="developer-lostark.game.onstove.com JWT 키" />
          </div>
          <button type="button" class="btn" id="rm_toggle_key">보기</button>
          <button type="button" class="btn btn-primary" id="rm_save_key">키 저장</button>
        </div>
      </div>

      <div class="sub-box">
        <label style="font-weight:700;font-size:0.86em;color:var(--text-muted);">원정대 캐릭터 불러오기 & 동기화 (Open API · 전투력 포함)</label>
        <div class="field-row">
          <div class="field" style="flex:2;"><input class="input" id="rm_search" placeholder="대표 캐릭터명 입력" /></div>
          <button type="button" class="btn btn-primary" id="rm_fetch">원정대 불러오기</button>
          <button type="button" class="btn" id="rm_sync">↻ 레벨·전투력 동기화</button>
        </div>
        <div id="rm_res"></div>
      </div>

      <div class="field" style="padding:10px;border:1px solid var(--border-color);border-radius:8px;">
        <label>수동 캐릭터 추가</label>
        <div class="field-row">
          <div class="field"><input class="input" id="rm_add_name" placeholder="캐릭터명" /></div>
          <div class="field"><input class="input" id="rm_add_srv" placeholder="서버명 (선택)" /></div>
          <div class="field">
            <input class="input" id="rm_add_cls" list="rm_cls_list" placeholder="직업명" />
            <datalist id="rm_cls_list">${classOptions}</datalist>
          </div>
          <div class="field" style="max-width:100px;"><input class="input" id="rm_add_lvl" placeholder="1,660.00" /></div>
          <div class="field" style="max-width:100px;"><input class="input" id="rm_add_cp" placeholder="전투력" /></div>
          <button type="button" class="btn btn-primary" id="rm_add_btn">+ 추가</button>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <label class="check-label">
          <input type="checkbox" id="rm_srv_filter" ${App.state.settings.showServerFilter ? 'checked' : ''} />
          상단에 서버별 필터 바 표시 (평소에는 숨김)
        </label>
        <button type="button" class="btn btn-sm" id="rm_sort_lvl">아이템 레벨순 정렬</button>
      </div>

      <div class="field">
        <label id="rm_count_label">등록된 원정대 (${App.state.characters.length}명 · 드래그로 순서 이동 · ★ 6캐릭 지정, ☆는 전액 귀속 골드)</label>
        <div class="list-box" id="rm_list">${buildList()}</div>
      </div>
    `;

    App.openModal({
      title: '원정대 & 로스트아크 API 관리',
      large: true,
      bodyHtml,
      footerHtml: `<button class="btn btn-primary" data-action="close-modal">닫기</button>`,
      onMount: (body) => {
        const keyInput = body.querySelector('#rm_key');
        const listEl = body.querySelector('#rm_list');
        const countEl = body.querySelector('#rm_count_label');
        const resEl = body.querySelector('#rm_res');

        const refresh = () => {
          listEl.innerHTML = buildList();
          countEl.textContent = `등록된 원정대 (${App.state.characters.length}명 · 드래그로 순서 이동 · ★ 6캐릭 지정, ☆는 전액 귀속 골드)`;
          App.save(); App.renderAll();
        };

        // 원정대 목록 드래그 앤 드롭 (이벤트 위임)
        listEl.addEventListener('dragstart', e => {
          const row = e.target.closest('.list-row[data-char-id]');
          if (!row || e.target.closest('button')) { e.preventDefault(); return; }
          dragCharId = row.dataset.charId;
          row.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', dragCharId);
        });
        listEl.addEventListener('dragend', () => {
          dragCharId = null;
          listEl.querySelectorAll('.dragging, .drop-row-before, .drop-row-after')
            .forEach(el => el.classList.remove('dragging', 'drop-row-before', 'drop-row-after'));
        });
        listEl.addEventListener('dragover', e => {
          const row = e.target.closest('.list-row[data-char-id]');
          if (!row || !dragCharId || row.dataset.charId === dragCharId) return;
          e.preventDefault();
          listEl.querySelectorAll('.drop-row-before, .drop-row-after').forEach(el => {
            if (el !== row) el.classList.remove('drop-row-before', 'drop-row-after');
          });
          const rect = row.getBoundingClientRect();
          const after = e.clientY > rect.top + rect.height / 2;
          row.classList.toggle('drop-row-before', !after);
          row.classList.toggle('drop-row-after', after);
        });
        listEl.addEventListener('drop', e => {
          const row = e.target.closest('.list-row[data-char-id]');
          if (!row || !dragCharId || row.dataset.charId === dragCharId) return;
          e.preventDefault();
          const rect = row.getBoundingClientRect();
          const after = e.clientY > rect.top + rect.height / 2;
          if (App.moveItemById(App.state.characters, dragCharId, row.dataset.charId, after)) {
            refresh();
          }
        });

        body.querySelector('#rm_toggle_key').addEventListener('click', e => {
          keyInput.type = keyInput.type === 'password' ? 'text' : 'password';
          e.target.textContent = keyInput.type === 'password' ? '보기' : '숨김';
        });
        body.querySelector('#rm_save_key').addEventListener('click', () => {
          App.state.apiKey = keyInput.value.trim(); App.save();
          App.toast('API 키를 브라우저에 저장했습니다.');
        });
        body.querySelector('#rm_sync').addEventListener('click', async () => {
          App.state.apiKey = keyInput.value.trim(); App.save();
          await App.syncAllLevels(); refresh();
        });
        body.querySelector('#rm_srv_filter').addEventListener('change', e => {
          App.state.settings.showServerFilter = e.target.checked;
          if (!e.target.checked) App.state.settings.selectedServer = 'ALL';
          App.save(); App.renderAll();
        });

        body.querySelector('#rm_fetch').addEventListener('click', async () => {
          App.state.apiKey = keyInput.value.trim(); App.save();
          const name = body.querySelector('#rm_search').value.trim();
          if (!name) return App.toast('대표 캐릭터명을 입력해 주세요.', true);
          resEl.innerHTML = `<div style="color:var(--text-muted);">불러오는 중...</div>`;
          try {
            const list = await fetchSiblings(name);
            list.sort((a, b) => parseLvl(b.ItemAvgLevel) - parseLvl(a.ItemAvgLevel));
            resEl.innerHTML = `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <span style="font-weight:700;">총 ${list.length}명 검색됨</span>
                <div style="display:flex;gap:8px;align-items:center;">
                  <label class="check-label" style="font-size:0.85em;"><input type="checkbox" id="rm_auto_gold" checked /> 상위 6캐릭 ★ 골드</label>
                  <button type="button" class="btn btn-sm btn-primary" id="rm_import_sel">선택 추가/갱신</button>
                </div>
              </div>
              <div style="max-height:190px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
                ${list.map((c, i) => `
                  <label class="list-row" style="padding:5px 8px;cursor:pointer;">
                    <span style="display:flex;align-items:center;gap:8px;">
                      <input type="checkbox" class="rm-imp" data-i="${i}" checked />
                      <b>${App.esc(c.CharacterName)}</b>
                      <span style="color:var(--text-muted);font-size:0.85em;">${App.esc(c.ServerName)} · ${App.esc(c.CharacterClassName)} · Lv.${App.esc(c.ItemAvgLevel)}</span>
                    </span>
                  </label>
                `).join('')}
              </div>
            `;
            resEl.querySelector('#rm_import_sel').addEventListener('click', async e => {
              e.target.disabled = true; e.target.textContent = '전투력 조회 중...';
              const autoGold = resEl.querySelector('#rm_auto_gold').checked;
              const idxs = [...resEl.querySelectorAll('.rm-imp:checked')].map(el => parseInt(el.dataset.i, 10));
              let added = 0, updated = 0;
              const imported = [];
              idxs.forEach((i, ord) => {
                const src = list[i];
                const ex = App.state.characters.find(x => x.name === src.CharacterName);
                if (ex) {
                  ex.className = src.CharacterClassName; ex.itemLevel = src.ItemAvgLevel; ex.server = src.ServerName;
                  imported.push(ex); updated++;
                } else {
                  const created = {
                    id: App.uid('ch'), name: src.CharacterName, className: src.CharacterClassName,
                    itemLevel: src.ItemAvgLevel, combatPower: '', server: src.ServerName,
                    isGold: autoGold && ord < 6, hidden: false, memo: ''
                  };
                  App.state.characters.push(created); imported.push(created); added++;
                }
              });
              await fillCombatPowerBatch(imported);
              refresh(); resEl.innerHTML = '';
              App.toast(`추가 ${added}명, 정보 갱신 ${updated}명 (전투력 반영 완료)!`);
            });
          } catch (err) {
            resEl.innerHTML = `<div style="color:var(--danger);">${App.esc(err.message)}</div>`;
          }
        });

        body.querySelector('#rm_add_btn').addEventListener('click', () => {
          const name = body.querySelector('#rm_add_name').value.trim();
          if (!name) return App.toast('캐릭터명을 입력해 주세요.', true);
          App.state.characters.push({
            id: App.uid('ch'), name,
            server: body.querySelector('#rm_add_srv').value.trim(),
            className: body.querySelector('#rm_add_cls').value.trim() || '모험가',
            itemLevel: body.querySelector('#rm_add_lvl').value.trim() || '1,640.00',
            combatPower: body.querySelector('#rm_add_cp').value.trim(),
            isGold: App.state.characters.filter(c => c.isGold).length < 6, hidden: false, memo: ''
          });
          body.querySelector('#rm_add_name').value = '';
          body.querySelector('#rm_add_cp').value = '';
          refresh();
        });

        body.querySelector('#rm_sort_lvl').addEventListener('click', () => {
          App.state.characters.sort((a, b) => parseLvl(b.itemLevel) - parseLvl(a.itemLevel));
          refresh();
        });

        listEl.addEventListener('click', e => {
          const btn = e.target.closest('button[data-rm]');
          if (!btn) return;
          const act = btn.dataset.rm;
          const idx = parseInt(btn.dataset.idx, 10);
          const ch = App.state.characters[idx];
          if (!ch) return;

          if (act === 'gold') { ch.isGold = !ch.isGold; refresh(); }
          else if (act === 'hide') { ch.hidden = !ch.hidden; refresh(); }
          else if (act === 'del') {
            if (!confirm(`"${ch.name}" 캐릭터를 삭제하시겠습니까?`)) return;
            App.state.characters.splice(idx, 1); refresh();
          } else if (act === 'edit') {
            const n = prompt('캐릭터명:', ch.name); if (n === null) return;
            const s = prompt('서버명:', ch.server || ''); if (s === null) return;
            const c = prompt('직업명:', ch.className); if (c === null) return;
            const l = prompt('아이템 레벨:', ch.itemLevel); if (l === null) return;
            const cp = prompt('전투력:', ch.combatPower || ''); if (cp === null) return;
            const m = prompt('캐릭터 메모:', ch.memo || ''); if (m === null) return;
            ch.name = n.trim() || ch.name; ch.server = s.trim(); ch.className = c.trim() || ch.className;
            ch.itemLevel = l.trim(); ch.combatPower = cp.trim(); ch.memo = m.trim();
            refresh();
          }
        });
      }
    });
  };
})();