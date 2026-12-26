(() => {
  'use strict';

  const App = window.App;
  const API_BASE = 'https://developer-lostark.game.onstove.com';

  function parseLvl(val) {
    return parseFloat(String(val || '0').replace(/,/g, '')) || 0;
  }

  function formatCombatPower(val) {
    if (val === null || val === undefined || val === '') return '';
    const s = String(val).trim();
    if (!s || s === '0') return '';
    if (s.includes(',')) return s;
    const n = Number(s);
    return Number.isFinite(n) ? n.toLocaleString('ko-KR') : s;
  }

  async function fetchLostArk(path, apiKey) {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        accept: 'application/json',
        authorization: `bearer ${apiKey}`
      }
    });
    if (res.status === 401) throw new Error('API 키가 올바르지 않습니다. (401)');
    if (res.status === 429) throw new Error('API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요. (429)');
    if (!res.ok) throw new Error(`API 요청 실패 (${res.status})`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  function cleanupDeletedChar(charId) {
    App.state.boards.forEach(b => {
      if (b.type !== 'roster') return;
      if (b.charMeta && b.charMeta[charId]) delete b.charMeta[charId];
      if (!b.cells) return;
      const prefix = `${charId}::`;
      const suffix = `::${charId}`;
      Object.keys(b.cells).forEach(k => {
        if (k.startsWith(prefix) || k.endsWith(suffix)) delete b.cells[k];
      });
    });
  }

  App.syncAllLevels = async () => {
    const key = String(App.state.apiKey || '').trim();
    if (!key) {
      App.toast('먼저 [원정대 / API]에서 로스트아크 API 키를 입력해 주세요.', true);
      App.openRosterModal?.();
      return;
    }

    const targets = App.state.characters.filter(c => !c.hidden && c.name);
    if (!targets.length) {
      App.toast('동기화할 표시 캐릭터가 없습니다.', true);
      return;
    }

    const btn = document.getElementById('btn-sync-level');
    const origText = btn?.textContent || '↻ 레벨 동기화';
    if (btn) btn.disabled = true;

    let updated = 0;
    let failed = 0;
    let abortedMsg = '';

    try {
      for (let i = 0; i < targets.length; i++) {
        const ch = targets[i];
        if (btn) btn.textContent = `↻ 동기화 (${i + 1}/${targets.length})`;
        try {
          const data = await fetchLostArk(`/armories/characters/${encodeURIComponent(ch.name)}/profiles`, key);
          if (!data || !data.CharacterName) {
            failed++;
            continue;
          }
          if (data.ItemAvgLevel || data.ItemMaxLevel) ch.itemLevel = data.ItemAvgLevel || data.ItemMaxLevel;
          if (data.CharacterClassName) ch.className = data.CharacterClassName;
          if (data.ServerName) ch.server = data.ServerName;
          const cp = formatCombatPower(data.CombatPower);
          if (cp) ch.combatPower = cp;
          updated++;
        } catch (err) {
          if (String(err.message).includes('401') || String(err.message).includes('429')) {
            abortedMsg = err.message;
            break;
          }
          failed++;
        }
      }

      if (updated > 0) {
        App.save();
        App.renderAll();
      }

      if (abortedMsg) {
        App.toast(`${abortedMsg}${updated ? ` (${updated}명 반영됨)` : ''}`, true);
      } else if (failed > 0) {
        App.toast(`동기화 완료: ${updated}명 갱신 · ${failed}명 조회 실패`);
      } else {
        App.toast(`${updated}명의 아이템 레벨 · 전투력을 최신화했습니다.`);
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  };

  App.openRosterModal = () => {
    let editingId = null;
    let dragCharId = null;

    const classOptions = (selected = '') => {
      const names = App.DEFAULT_CLASSES.map(([n]) => n);
      if (selected && !names.includes(selected)) names.unshift(selected);
      return names.map(n => `<option value="${App.esc(n)}" ${n === selected ? 'selected' : ''}>${App.esc(n)}</option>`).join('');
    };

    const bodyHtml = `
      <div class="hint">
        <b>★ 별표</b>는 주력 6캐릭 구분용 표시입니다. 드래그(<b>⋮⋮</b>)로 순서를 바꾸면 모든 원정대 연동 표에 즉시 반영됩니다.
      </div>

      <div class="sub-box">
        <div class="field-row">
          <div class="field" style="flex:2;min-width:220px;">
            <label>로스트아크 Open API 키 (JWT)</label>
            <div style="display:flex;gap:6px;">
              <input type="password" class="input" id="rs_api_key" value="${App.esc(App.state.apiKey || '')}" placeholder="developer-lostark.game.onstove.com 발급 키 입력" />
              <button type="button" class="btn btn-sm" id="rs_toggle_key">보기</button>
              <button type="button" class="btn btn-sm btn-primary" id="rs_save_key">저장</button>
            </div>
          </div>
        </div>
        <div class="field-row">
          <div class="field" style="flex:2;min-width:180px;">
            <label>대표 캐릭터명으로 원정대 일괄 불러오기</label>
            <div style="display:flex;gap:6px;">
              <input class="input" id="rs_rep_name" placeholder="예: 아크라시아전사" />
              <button type="button" class="btn btn-primary" id="rs_fetch_siblings">원정대 불러오기</button>
            </div>
          </div>
          <div class="field" style="flex:1;min-width:160px;align-self:flex-end;">
            <label class="check-label" style="padding-bottom:6px;">
              <input type="checkbox" id="rs_replace_all" />
              기존 캐릭터 목록 덮어쓰기
            </label>
          </div>
        </div>
      </div>

      <div class="sub-box">
        <div style="font-weight:700;font-size:0.88em;color:var(--text-muted);">캐릭터 수동 추가</div>
        <div class="field-row">
          <div class="field" style="min-width:120px;"><label>캐릭터명</label><input class="input" id="rs_add_name" placeholder="닉네임" /></div>
          <div class="field" style="min-width:110px;"><label>직업</label><select class="select" id="rs_add_cls">${classOptions('슬레이어')}</select></div>
          <div class="field" style="max-width:110px;"><label>아이템 레벨</label><input class="input" id="rs_add_lvl" placeholder="1,680.00" /></div>
          <div class="field" style="max-width:110px;"><label>전투력</label><input class="input" id="rs_add_cp" placeholder="선택" /></div>
          <div class="field" style="max-width:105px;"><label>서버</label><input class="input" id="rs_add_srv" placeholder="루페온" /></div>
          <button type="button" class="btn btn-primary" id="rs_add_btn">+ 추가</button>
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-weight:700;" id="rs_count_label"></span>
          <label class="check-label" style="font-size:0.88em;">
            <input type="checkbox" id="rs_srv_filter" ${App.state.settings.showServerFilter ? 'checked' : ''} />
            상단에 서버 필터 바 표시
          </label>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="rs_sort_lvl">레벨순 정렬</button>
          <button type="button" class="btn btn-sm" id="rs_top6_star">상위 6명 ★ 지정</button>
        </div>
      </div>

      <div class="list-box" id="rs_list"></div>
    `;

    App.openModal({
      title: '원정대 / API 관리',
      large: true,
      bodyHtml,
      footerHtml: `<button class="btn btn-primary" data-action="close-modal">닫기</button>`,
      onMount: (body) => {
        const listEl = body.querySelector('#rs_list');
        const countEl = body.querySelector('#rs_count_label');
        const keyInp = body.querySelector('#rs_api_key');

        const renderList = () => {
          const chars = App.state.characters;
          const starCnt = chars.filter(c => c.isGold && !c.hidden).length;
          const visibleCnt = chars.filter(c => !c.hidden).length;
          countEl.textContent = `캐릭터 ${visibleCnt}/${chars.length}명 · ★ ${starCnt}명`;

          if (!chars.length) {
            listEl.innerHTML = `<div style="text-align:center;padding:18px;color:var(--text-muted);">등록된 캐릭터가 없습니다. API로 불러오거나 수동으로 추가해 주세요.</div>`;
            return;
          }

          listEl.innerHTML = chars.map(c => {
            if (editingId === c.id) {
              return `
                <div class="list-row" style="flex-direction:column;align-items:stretch;gap:8px;">
                  <div class="field-row">
                    <div class="field" style="min-width:120px;"><label>이름</label><input class="input" data-ed-name value="${App.esc(c.name)}" /></div>
                    <div class="field" style="min-width:110px;"><label>직업</label><select class="select" data-ed-cls>${classOptions(c.className)}</select></div>
                    <div class="field" style="max-width:110px;"><label>레벨</label><input class="input" data-ed-lvl value="${App.esc(c.itemLevel || '')}" /></div>
                    <div class="field" style="max-width:110px;"><label>전투력</label><input class="input" data-ed-cp value="${App.esc(c.combatPower || '')}" /></div>
                    <div class="field" style="max-width:105px;"><label>서버</label><input class="input" data-ed-srv value="${App.esc(c.server || '')}" /></div>
                  </div>
                  <div class="field-row">
                    <div class="field"><label>캐릭터 메모</label><input class="input" data-ed-memo value="${App.esc(c.memo || '')}" placeholder="예: 고정팟 목 9시" /></div>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="btn btn-sm" data-rs-cancel>취소</button>
                      <button type="button" class="btn btn-sm btn-primary" data-rs-save-edit="${App.esc(c.id)}">저장</button>
                    </div>
                  </div>
                </div>
              `;
            }

            const cpPart = c.combatPower ? ` · <span class="combat-power">⚔ ${App.esc(c.combatPower)}</span>` : '';
            const memoPart = c.memo ? ` · 📝 ${App.esc(c.memo)}` : '';
            return `
              <div class="list-row" draggable="true" data-char-row="${App.esc(c.id)}" style="${c.hidden ? 'opacity:0.5;' : ''}">
                <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
                  <span class="drag-handle" title="드래그하여 순서 이동">⋮⋮</span>
                  <button type="button" class="btn btn-sm btn-icon" data-rs-star="${App.esc(c.id)}" title="주력 캐릭터(★) 토글" style="${c.isGold ? 'color:var(--gold-color);border-color:var(--gold-color);' : 'color:var(--text-muted);'}">${c.isGold ? '★' : '☆'}</button>
                  ${App.renderClassIcon(c.className)}
                  <div style="min-width:0;">
                    <div style="font-weight:700;">${App.esc(c.name)} <span style="font-weight:500;color:var(--text-muted);font-size:0.86em;">${App.esc(c.className)} · ${App.esc(c.server || '미지정')}</span></div>
                    <div style="font-size:0.82em;color:var(--text-muted);">Lv.${App.esc(c.itemLevel || '0')}${cpPart}${memoPart}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:4px;">
                  <button type="button" class="btn btn-sm" data-rs-edit="${App.esc(c.id)}">수정</button>
                  <button type="button" class="btn btn-sm ${c.hidden ? 'btn-active' : ''}" data-rs-hide="${App.esc(c.id)}">${c.hidden ? '표시' : '숨김'}</button>
                  <button type="button" class="btn btn-sm btn-danger" data-rs-del="${App.esc(c.id)}">삭제</button>
                </div>
              </div>
            `;
          }).join('');

          bindRowEvents();
        };

        const bindRowEvents = () => {
          listEl.querySelectorAll('[data-rs-star]').forEach(btn => {
            btn.addEventListener('click', () => {
              const ch = App.state.characters.find(x => x.id === btn.dataset.rsStar);
              if (!ch) return;
              ch.isGold = !ch.isGold;
              App.save(); App.renderAll(); renderList();
            });
          });

          listEl.querySelectorAll('[data-rs-hide]').forEach(btn => {
            btn.addEventListener('click', () => {
              const ch = App.state.characters.find(x => x.id === btn.dataset.rsHide);
              if (!ch) return;
              ch.hidden = !ch.hidden;
              App.save(); App.renderAll(); renderList();
            });
          });

          listEl.querySelectorAll('[data-rs-edit]').forEach(btn => {
            btn.addEventListener('click', () => {
              editingId = btn.dataset.rsEdit;
              renderList();
            });
          });

          listEl.querySelector('[data-rs-cancel]')?.addEventListener('click', () => {
            editingId = null;
            renderList();
          });

          listEl.querySelector('[data-rs-save-edit]')?.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.rsSaveEdit;
            const ch = App.state.characters.find(x => x.id === id);
            if (!ch) return;
            const row = e.currentTarget.closest('.list-row');
            const name = row.querySelector('[data-ed-name]').value.trim();
            if (!name) return App.toast('캐릭터 이름을 입력해 주세요.', true);
            ch.name = name;
            ch.className = row.querySelector('[data-ed-cls]').value;
            ch.itemLevel = row.querySelector('[data-ed-lvl]').value.trim();
            ch.combatPower = formatCombatPower(row.querySelector('[data-ed-cp]').value.trim());
            ch.server = row.querySelector('[data-ed-srv]').value.trim();
            ch.memo = row.querySelector('[data-ed-memo]').value.trim();
            editingId = null;
            App.save(); App.renderAll(); renderList();
          });

          listEl.querySelectorAll('[data-rs-del]').forEach(btn => {
            btn.addEventListener('click', () => {
              const id = btn.dataset.rsDel;
              const ch = App.state.characters.find(x => x.id === id);
              if (!ch || !confirm(`"${ch.name}" 캐릭터를 원정대 목록에서 삭제하시겠습니까?`)) return;
              App.state.characters = App.state.characters.filter(x => x.id !== id);
              cleanupDeletedChar(id);
              if (editingId === id) editingId = null;
              App.save(); App.renderAll(); renderList();
            });
          });

          listEl.querySelectorAll('[data-char-row]').forEach(row => {
            const id = row.dataset.charRow;
            row.addEventListener('dragstart', e => {
              if (e.target.closest('button, input, select')) { e.preventDefault(); return; }
              dragCharId = id;
              row.classList.add('dragging');
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', id);
            });
            row.addEventListener('dragend', () => {
              dragCharId = null;
              listEl.querySelectorAll('.dragging, .drop-row-before, .drop-row-after')
                .forEach(el => el.classList.remove('dragging', 'drop-row-before', 'drop-row-after'));
            });
            row.addEventListener('dragover', e => {
              if (!dragCharId || dragCharId === id) return;
              e.preventDefault();
              listEl.querySelectorAll('.drop-row-before, .drop-row-after').forEach(el => {
                if (el !== row) el.classList.remove('drop-row-before', 'drop-row-after');
              });
              const rect = row.getBoundingClientRect();
              const after = e.clientY > rect.top + rect.height / 2;
              row.classList.toggle('drop-row-before', !after);
              row.classList.toggle('drop-row-after', after);
            });
            row.addEventListener('dragleave', () => row.classList.remove('drop-row-before', 'drop-row-after'));
            row.addEventListener('drop', e => {
              if (!dragCharId || dragCharId === id) return;
              e.preventDefault();
              const rect = row.getBoundingClientRect();
              const after = e.clientY > rect.top + rect.height / 2;
              if (App.moveItemById(App.state.characters, dragCharId, id, after)) {
                App.save(); App.renderAll(); renderList();
              }
            });
          });
        };

        body.querySelector('#rs_toggle_key').addEventListener('click', (e) => {
          const isPwd = keyInp.type === 'password';
          keyInp.type = isPwd ? 'text' : 'password';
          e.currentTarget.textContent = isPwd ? '숨김' : '보기';
        });

        body.querySelector('#rs_save_key').addEventListener('click', () => {
          App.state.apiKey = keyInp.value.trim();
          App.save();
          App.toast('API 키를 저장했습니다.');
        });

        body.querySelector('#rs_fetch_siblings').addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          const key = keyInp.value.trim();
          const rep = body.querySelector('#rs_rep_name').value.trim();
          if (!key) return App.toast('먼저 로스트아크 API 키를 입력해 주세요.', true);
          if (!rep) return App.toast('대표 캐릭터명을 입력해 주세요.', true);

          App.state.apiKey = key;
          btn.disabled = true;
          btn.textContent = '불러오는 중...';

          try {
            const list = await fetchLostArk(`/characters/${encodeURIComponent(rep)}/siblings`, key);
            if (!Array.isArray(list) || !list.length) {
              throw new Error('원정대 캐릭터를 찾을 수 없습니다.');
            }
            list.sort((a, b) => parseLvl(b.ItemAvgLevel || b.ItemMaxLevel) - parseLvl(a.ItemAvgLevel || a.ItemMaxLevel));

            const replaceAll = body.querySelector('#rs_replace_all').checked;
            if (replaceAll) {
              const oldMap = new Map(App.state.characters.map(c => [c.name, c]));
              const nextChars = list.map((item, idx) => {
                const prev = oldMap.get(item.CharacterName);
                return {
                  id: prev?.id || App.uid('ch'),
                  name: item.CharacterName,
                  className: item.CharacterClassName || prev?.className || '',
                  itemLevel: item.ItemAvgLevel || item.ItemMaxLevel || '',
                  combatPower: prev?.combatPower || '',
                  server: item.ServerName || prev?.server || '',
                  isGold: prev ? !!prev.isGold : idx < 6,
                  hidden: prev ? !!prev.hidden : false,
                  memo: prev?.memo || ''
                };
              });
              const keepIds = new Set(nextChars.map(c => c.id));
              App.state.characters.forEach(c => { if (!keepIds.has(c.id)) cleanupDeletedChar(c.id); });
              App.state.characters = nextChars;
              App.save(); App.renderAll(); renderList();
              App.toast(`원정대 ${nextChars.length}명을 불러왔습니다.`);
            } else {
              let added = 0;
              let updated = 0;
              let starCount = App.state.characters.filter(c => c.isGold && !c.hidden).length;
              list.forEach(item => {
                const existing = App.state.characters.find(c => c.name === item.CharacterName);
                if (existing) {
                  existing.className = item.CharacterClassName || existing.className;
                  existing.itemLevel = item.ItemAvgLevel || item.ItemMaxLevel || existing.itemLevel;
                  existing.server = item.ServerName || existing.server;
                  updated++;
                } else {
                  const giveStar = starCount < 6;
                  if (giveStar) starCount++;
                  App.state.characters.push({
                    id: App.uid('ch'),
                    name: item.CharacterName,
                    className: item.CharacterClassName || '',
                    itemLevel: item.ItemAvgLevel || item.ItemMaxLevel || '',
                    combatPower: '',
                    server: item.ServerName || '',
                    isGold: giveStar,
                    hidden: false,
                    memo: ''
                  });
                  added++;
                }
              });
              App.save(); App.renderAll(); renderList();
              App.toast(`원정대 반영 완료 (${added}명 추가 · ${updated}명 갱신)`);
            }
          } catch (err) {
            App.toast(err.message || '원정대 불러오기에 실패했습니다.', true);
          } finally {
            btn.disabled = false;
            btn.textContent = '원정대 불러오기';
          }
        });

        body.querySelector('#rs_add_btn').addEventListener('click', () => {
          const name = body.querySelector('#rs_add_name').value.trim();
          if (!name) return App.toast('캐릭터명을 입력해 주세요.', true);
          const className = body.querySelector('#rs_add_cls').value;
          const itemLevel = body.querySelector('#rs_add_lvl').value.trim();
          const combatPower = formatCombatPower(body.querySelector('#rs_add_cp').value.trim());
          const server = body.querySelector('#rs_add_srv').value.trim();
          const curStars = App.state.characters.filter(c => c.isGold && !c.hidden).length;

          App.state.characters.push({
            id: App.uid('ch'), name, className, itemLevel, combatPower, server,
            isGold: curStars < 6, hidden: false, memo: ''
          });
          body.querySelector('#rs_add_name').value = '';
          body.querySelector('#rs_add_lvl').value = '';
          body.querySelector('#rs_add_cp').value = '';
          App.save(); App.renderAll(); renderList();
          App.toast(`"${name}" 캐릭터를 추가했습니다.`);
        });

        body.querySelector('#rs_srv_filter').addEventListener('change', (e) => {
          App.state.settings.showServerFilter = e.target.checked;
          if (!e.target.checked) App.state.settings.selectedServer = 'ALL';
          App.save(); App.renderAll();
        });

        body.querySelector('#rs_sort_lvl').addEventListener('click', () => {
          App.state.characters.sort((a, b) => parseLvl(b.itemLevel) - parseLvl(a.itemLevel));
          App.save(); App.renderAll(); renderList();
          App.toast('아이템 레벨 높은 순으로 정렬했습니다.');
        });

        body.querySelector('#rs_top6_star').addEventListener('click', () => {
          let cnt = 0;
          App.state.characters.forEach(c => {
            if (!c.hidden && cnt < 6) { c.isGold = true; cnt++; }
            else c.isGold = false;
          });
          App.save(); App.renderAll(); renderList();
          App.toast('표시 중인 상위 6명을 ★ 주력 캐릭터로 지정했습니다.');
        });

        renderList();
      }
    });
  };
})(); // menu-roster.js 끝