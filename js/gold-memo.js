(() => {
  'use strict';

  const App = window.App;

  // "6000, 9000" -> [6000, 9000], 숫자 1개만 입력 시 마지막 관문에 배정
  App.parseGateNumbers = (str, count) => {
    const res = Array(count).fill(0);
    if (!str && str !== 0) return res;
    const nums = String(str).split(/[,/\s]+/).map(s => parseInt(s.replace(/[^\d-]/g, ''), 10)).filter(n => !Number.isNaN(n));
    if (!nums.length) return res;
    if (nums.length === 1) {
      res[count - 1] = nums[0];
      return res;
    }
    for (let i = 0; i < count; i++) res[i] = nums[i] || 0;
    return res;
  };

  App.hasGoldConfig = (cell) => {
    if (!cell || cell.type !== 'checkbox') return false;
    const t = App.parseGateNumbers(cell.goldTradable, cell.count);
    const b = App.parseGateNumbers(cell.goldBound, cell.count);
    const c = App.parseGateNumbers(cell.bonusCost, cell.count);
    return t.some(v => v > 0) || b.some(v => v > 0) || c.some(v => v > 0);
  };

  // 더보기 비용은 귀속 골드에서 우선 차감 후 부족분을 거래가능 골드에서 차감
  function applyBonus(tradable, bound, bonusCost) {
    const fromBound = Math.min(bound, bonusCost);
    const rem = bonusCost - fromBound;
    const netBound = bound - fromBound;
    const netTradable = tradable - rem;
    return { tradable: netTradable, bound: netBound, total: netTradable + netBound, bonus: bonusCost };
  }

  App.calcCellGold = (cell, isGoldChar = true) => {
    const tArr = App.parseGateNumbers(cell.goldTradable, cell.count);
    const bArr = App.parseGateNumbers(cell.goldBound, cell.count);
    const cArr = App.parseGateNumbers(cell.bonusCost, cell.count);

    let eT = 0, eB = 0, eBonus = 0;
    let pT = 0, pB = 0, pBonus = 0;
    let anyChecked = false;
    let allSkipped = true;

    for (let i = 0; i < cell.count; i++) {
      let t = tArr[i] || 0;
      let b = bArr[i] || 0;
      const cost = cArr[i] || 0;
      if (!isGoldChar) { b += t; t = 0; }

      const st = cell.checks[i] || 0;
      const bonusOn = cell.bonusChecks?.[i] === 1;

      if (st === 1) {
        anyChecked = true;
        eT += t; eB += b;
        if (bonusOn) eBonus += cost;
      }
      // 스킵(3) 상태만 주간 예정 골드 및 제한 횟수에서 제외
      if (st !== 3) {
        allSkipped = false;
        pT += t; pB += b;
        if (bonusOn) pBonus += cost;
      }
    }

    return {
      earned: applyBonus(eT, eB, eBonus),
      planned: applyBonus(pT, pB, pBonus),
      anyChecked,
      allSkipped
    };
  };

  App.calcBoardGold = (board) => {
    const limit = Math.max(1, parseInt(App.state.settings.goldLimitPerChar, 10) || 2);
    const enforce = !!App.state.settings.enforceGoldLimit;
    const { rows, cols } = App.getBoardAxes(board);

    const totalEarned = { tradable: 0, bound: 0, total: 0, bonus: 0 };
    const totalPlanned = { tradable: 0, bound: 0, total: 0, bonus: 0 };
    const byChar = {};

    const addTo = (acc, item) => {
      acc.tradable += item.tradable; acc.bound += item.bound;
      acc.total += item.total; acc.bonus += item.bonus;
    };

    if (board.type === 'roster') {
      const charList = board.orientation === 'char-col' ? cols : rows;
      const taskList = board.orientation === 'char-col' ? rows : cols;

      charList.forEach(chAxis => {
        const ch = chAxis.char;
        const isGoldChar = !!ch?.isGold;
        const goldCells = [];

        taskList.forEach(tAxis => {
          const r = board.orientation === 'char-col' ? tAxis : chAxis;
          const c = board.orientation === 'char-col' ? chAxis : tAxis;
          const cell = App.getResolvedCell(board, r, c);
          if (!App.hasGoldConfig(cell)) return;
          goldCells.push(App.calcCellGold(cell, isGoldChar));
        });

        const checkedList = goldCells.filter(g => g.anyChecked);
        const earnedPick = enforce && checkedList.length > limit
          ? checkedList.slice().sort((a, b) => b.earned.total - a.earned.total).slice(0, limit)
          : checkedList;

        const activePlanned = goldCells.filter(g => !g.allSkipped);
        let plannedPick = activePlanned;
        if (enforce && activePlanned.length > limit) {
          plannedPick = activePlanned.slice()
            .sort((a, b) => (b.anyChecked - a.anyChecked) || (b.planned.total - a.planned.total))
            .slice(0, limit);
        }

        const cEarned = { tradable: 0, bound: 0, total: 0, bonus: 0 };
        const cPlanned = { tradable: 0, bound: 0, total: 0, bonus: 0 };
        earnedPick.forEach(g => addTo(cEarned, g.earned));
        plannedPick.forEach(g => addTo(cPlanned, g.planned));

        byChar[ch.id] = {
          earned: cEarned, planned: cPlanned,
          checkedCount: checkedList.length,
          goldTaskCount: goldCells.length,
          limit,
          overLimit: checkedList.length > limit
        };

        addTo(totalEarned, cEarned);
        addTo(totalPlanned, cPlanned);
      });
    } else {
      rows.forEach(r => cols.forEach(c => {
        const cell = App.getResolvedCell(board, r, c);
        if (!App.hasGoldConfig(cell)) return;
        const res = App.calcCellGold(cell, true);
        addTo(totalEarned, res.earned);
        addTo(totalPlanned, res.planned);
      }));
    }

    return { earned: totalEarned, planned: totalPlanned, byChar };
  };

  App.renderGoldBar = () => {
    const bar = document.getElementById('gold-bar');
    if (!bar) return;

    const sumE = { tradable: 0, bound: 0, total: 0, bonus: 0 };
    const sumP = { tradable: 0, bound: 0, total: 0, bonus: 0 };
    let hasAnyGold = false;

    App.state.boards.forEach(b => {
      if (!b.showGoldSummary) return;
      const g = App.calcBoardGold(b);
      if (g.planned.total !== 0 || g.earned.total !== 0 || g.earned.bonus > 0 || Object.values(g.byChar).some(x => x.goldTaskCount > 0)) {
        hasAnyGold = true;
      }
      ['tradable', 'bound', 'total', 'bonus'].forEach(k => {
        sumE[k] += g.earned[k]; sumP[k] += g.planned[k];
      });
    });

    const st = App.state.settings;
    const goldChips = hasAnyGold ? `
      <span class="gold-chip" title="획득 거래가능 골드 / 주간 예정 거래가능 골드">
        <span class="timer-name">거래</span>
        <span class="gold-tradable">${App.fmtNum(sumE.tradable)} G</span>
        <span class="gold-sub">/ ${App.fmtNum(sumP.tradable)}</span>
      </span>
      <span class="gold-chip" title="획득 귀속 골드 / 주간 예정 귀속 골드 (7캐릭 이상 자동 귀속 전환)">
        <span class="timer-name">귀속</span>
        <span class="gold-bound">${App.fmtNum(sumE.bound)} G</span>
        <span class="gold-sub">/ ${App.fmtNum(sumP.bound)}</span>
      </span>
      <span class="gold-chip" title="거래 + 귀속 합계 (획득 / 예정)">
        <span class="timer-name">합계</span>
        <span class="gold-total">${App.fmtNum(sumE.total)} G</span>
        <span class="gold-sub">/ ${App.fmtNum(sumP.total)}</span>
      </span>
      ${sumE.bonus > 0 ? `<span class="gold-chip" title="체크한 더보기 총 차감 비용"><span class="timer-name">더보기</span><span style="color:var(--danger);font-weight:700;">-${App.fmtNum(sumE.bonus)} G</span></span>` : ''}
    ` : `<span class="gold-chip"><span class="timer-name">골드 설정된 숙제 없음 (열/셀 우클릭에서 입력)</span></span>`;

    bar.innerHTML = `
      ${goldChips}
      <div style="margin-left:auto;display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
        <button class="btn btn-sm ${st.cascadeGates ? 'btn-active' : ''}" data-action="toggle-cascade" title="뒷 관문 클릭 시 앞 관문까지 자동 체크">관문연동 ${st.cascadeGates ? 'ON' : 'OFF'}</button>
        <button class="btn btn-sm ${st.enforceGoldLimit ? 'btn-active' : ''}" data-action="config-gold-limit" title="클릭하여 캐릭당 골드 레이드 횟수 제한 설정">캐릭당 ${st.goldLimitPerChar}회 제한</button>
        <button class="btn btn-sm ${st.dimCompleted ? 'btn-active' : ''}" data-action="toggle-dim-done">완료 흐리게</button>
        <button class="btn btn-sm ${st.hideCompleted ? 'btn-active' : ''}" data-action="toggle-hide-done">완료 숨기기</button>
      </div>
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
          <textarea id="global-memo-area" placeholder="주간 목표, 경매장 시세, 버스 예약, 고정팟 일정 등을 자유롭게 적어두세요."></textarea>
        </div>
      `;
      area = wrap.querySelector('#global-memo-area');
    }
    if (area && document.activeElement !== area) {
      area.value = App.state.memo || '';
    }
  };
})(); // gold-memo.js 끝