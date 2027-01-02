(() => {
  'use strict';

  const App = window.App;

  App.renderQuickBar = () => {
    const bar = document.getElementById('quick-bar');
    if (!bar) return;
    const st = App.state.settings;
    bar.innerHTML = `
      <button class="btn btn-sm ${st.cascadeGates ? 'btn-active' : ''}" data-action="toggle-cascade" title="뒷 칸 클릭 시 앞 칸까지 한 번에 체크">연속체크 ${st.cascadeGates ? 'ON' : 'OFF'}</button>
      <button class="btn btn-sm ${st.dimCompleted ? 'btn-active' : ''}" data-action="toggle-dim-done">완료 흐리게</button>
      <button class="btn btn-sm ${st.hideCompleted ? 'btn-active' : ''}" data-action="toggle-hide-done">완료 숨기기</button>
      <button class="btn btn-sm ${st.syncScrollX ? 'btn-active' : ''}" data-action="toggle-sync-scroll" title="여러 표의 가로 스크롤을 동시에 이동">가로 연동 ${st.syncScrollX ? 'ON' : 'OFF'}</button>
    `;
  };

  App.renderServerFilterBar = () => {
    const row = document.getElementById('server-filter-row');
    const bar = document.getElementById('server-filter-bar');
    if (!row || !bar) return;
    if (!App.state.settings.showServerFilter) {
      row.style.display = 'none';
      return;
    }
    const servers = [...new Set(App.state.characters.filter(c => !c.hidden).map(c => c.server || '미지정'))];
    row.style.display = '';
    const sel = App.state.settings.selectedServer || 'ALL';
    const pills = [
      `<button class="server-pill ${sel === 'ALL' ? 'active' : ''}" data-action="select-server" data-server="ALL">전체 서버</button>`,
      ...servers.map(s => `<button class="server-pill ${sel === s ? 'active' : ''}" data-action="select-server" data-server="${App.esc(s)}">${App.esc(s)}</button>`)
    ];
    bar.innerHTML = `<span style="color:var(--text-muted);font-weight:700;">서버 필터:</span> ${pills.join('')}`;
  };

  App.renderMemoPanel = () => {
    const wrap = document.getElementById('memo-panel-wrap');
    const btn = document.getElementById('btn-memo-toggle');
    if (!wrap) return;
    const isOpen = !!App.state.memoOpen;
    wrap.style.display = isOpen ? '' : 'none';
    btn?.classList.toggle('btn-active', isOpen);
    if (!isOpen) return;

    let area = wrap.querySelector('#global-memo-area');
    if (!area) {
      wrap.innerHTML = `
        <div class="memo-panel">
          <div class="memo-panel-head">
            <span>📝 원정대 공통 메모장 (자동 저장)</span>
            <button class="btn btn-sm" data-action="toggle-memo-panel">접기</button>
          </div>
          <textarea id="global-memo-area" placeholder="주간 목표, 경매장 시세, 버스 예약, 고정팟 일정 등을 자유롭게 메모하세요..."></textarea>
        </div>
      `;
      area = wrap.querySelector('#global-memo-area');
    }
    if (area && document.activeElement !== area) {
      area.value = App.state.memo || '';
    }
  };
})(); // gold-memo.js 끝