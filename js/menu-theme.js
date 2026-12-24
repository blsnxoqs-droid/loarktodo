(() => {
  'use strict';

  const App = window.App;

  const COLOR_FIELDS = [
    ['bgMain', '전체 배경'],
    ['bgCard', '카드 / 표 배경'],
    ['bgElevated', '헤더 / 보조 배경'],
    ['textMain', '기본 글자색'],
    ['textMuted', '보조 글자색'],
    ['border', '테두리 색'],
    ['accent', '강조색 (버튼/포커스)'],
    ['checkDone', '완료 (✓) 색'],
    ['checkMid', '중간 표시 (-) 색'],
    ['gold', '거래가능 골드 / ★ 색'],
    ['boundGold', '귀속 골드 색']
  ];

  App.openThemeModal = () => {
    const th = App.state.theme;

    const renderPresetCards = (entries) => entries.map(([key, p]) => `
      <button type="button" class="preset-card ${th.preset === key ? 'active' : ''}" data-preset="${key}">
        <div style="font-weight:700;font-size:0.92em;">${App.esc(p.name)}</div>
        <div class="preset-swatches">
          <span class="preset-swatch" style="background:${p.colors.bgMain};"></span>
          <span class="preset-swatch" style="background:${p.colors.bgCard};"></span>
          <span class="preset-swatch" style="background:${p.colors.accent};"></span>
          <span class="preset-swatch" style="background:${p.colors.checkDone};"></span>
          <span class="preset-swatch" style="background:${p.colors.checkMid};"></span>
        </div>
      </button>
    `).join('');

    const allPresets = Object.entries(App.THEME_PRESETS);
    const darkPresets = allPresets.filter(([, p]) => !p.isLight);
    const lightPresets = allPresets.filter(([, p]) => p.isLight);

    const pickersHtml = COLOR_FIELDS.map(([k, label]) => `
      <div class="field">
        <label>${label}</label>
        <div class="color-picker-row">
          <input type="color" data-ck="${k}" value="${App.esc(th.colors[k] || '#c084fc')}" />
          <input type="text" class="input" data-ct="${k}" value="${App.esc(th.colors[k] || '#c084fc')}" />
        </div>
      </div>
    `).join('');

    const bodyHtml = `
      <div class="field" id="th_presets">
        <div class="preset-group-label">🌙 다크 테마 (3종)</div>
        <div class="preset-grid">${renderPresetCards(darkPresets)}</div>
        <div class="preset-group-label" style="margin-top:10px;">☀️ 라이트 테마 (3종)</div>
        <div class="preset-grid">${renderPresetCards(lightPresets)}</div>
      </div>

      <div class="field-row">
        <div class="field">
          <label>표 여백 밀도</label>
          <select class="select" id="th_density">
            <option value="compact" ${th.density === 'compact' ? 'selected' : ''}>좁게 (한눈에 많이 보기)</option>
            <option value="normal" ${th.density === 'normal' ? 'selected' : ''}>보통 (기본)</option>
            <option value="comfortable" ${th.density === 'comfortable' ? 'selected' : ''}>넓게 (여유롭게)</option>
          </select>
        </div>
        <div class="field">
          <label>글꼴 크기: <span id="th_fs_val">${th.fontSize || 13}px</span></label>
          <input type="range" id="th_fs" min="11" max="18" step="1" value="${th.fontSize || 13}" style="width:100%;" />
        </div>
        <div class="field">
          <label>체크박스 크기: <span id="th_cb_val">${th.checkboxSize || 15}px</span></label>
          <input type="range" id="th_cb" min="12" max="24" step="1" value="${th.checkboxSize || 15}" style="width:100%;" />
        </div>
        <div class="field">
          <label>직업 아이콘 크기: <span id="th_ic_val">${th.classIconSize || 24}px</span></label>
          <input type="range" id="th_ic" min="16" max="36" step="1" value="${th.classIconSize || 24}" style="width:100%;" />
        </div>
      </div>

      <div class="field-row">
        <label class="check-label">
          <input type="checkbox" id="th_light" ${th.isLight ? 'checked' : ''} />
          라이트 테마 기준 (단색 아이콘 검정화)
        </label>
        <label class="check-label">
          <input type="checkbox" id="th_srv_filter" ${App.state.settings.showServerFilter ? 'checked' : ''} />
          상단에 서버별 필터 바 표시
        </label>
      </div>

      <div class="field">
        <label>세부 색상 자유 커스텀 (변경 즉시 실시간 반영)</label>
        <div class="color-grid" id="th_colors">${pickersHtml}</div>
      </div>
    `;

    App.openModal({
      title: '테마 / 색상 / 크기 및 화면 설정',
      large: true,
      bodyHtml,
      footerHtml: `
        <button class="btn" id="th_reset" style="margin-right:auto;">기본 다크 테마로 초기화</button>
        <button class="btn btn-primary" data-action="close-modal">완료</button>
      `,
      onMount: (body, footer) => {
        const syncInputs = () => {
          COLOR_FIELDS.forEach(([k]) => {
            const val = App.state.theme.colors[k] || '#c084fc';
            const p = body.querySelector(`input[data-ck="${k}"]`);
            const t = body.querySelector(`input[data-ct="${k}"]`);
            if (p) p.value = val; if (t) t.value = val;
          });
          body.querySelector('#th_light').checked = !!App.state.theme.isLight;
          body.querySelectorAll('.preset-card').forEach(el => {
            el.classList.toggle('active', el.dataset.preset === App.state.theme.preset);
          });
        };

        body.querySelector('#th_presets').addEventListener('click', e => {
          const card = e.target.closest('.preset-card');
          if (!card) return;
          const p = App.THEME_PRESETS[card.dataset.preset];
          if (!p) return;
          App.state.theme.preset = card.dataset.preset;
          App.state.theme.isLight = p.isLight;
          App.state.theme.colors = App.clone(p.colors);
          App.applyTheme(); App.save(); syncInputs();
        });

        body.querySelector('#th_density').addEventListener('change', e => {
          App.state.theme.density = e.target.value; App.applyTheme(); App.save();
        });
        body.querySelector('#th_fs').addEventListener('input', e => {
          const v = parseInt(e.target.value, 10) || 13;
          App.state.theme.fontSize = v; body.querySelector('#th_fs_val').textContent = `${v}px`;
          App.applyTheme(); App.save();
        });
        body.querySelector('#th_cb').addEventListener('input', e => {
          const v = parseInt(e.target.value, 10) || 15;
          App.state.theme.checkboxSize = v; body.querySelector('#th_cb_val').textContent = `${v}px`;
          App.applyTheme(); App.save();
        });
        body.querySelector('#th_ic').addEventListener('input', e => {
          const v = parseInt(e.target.value, 10) || 24;
          App.state.theme.classIconSize = v; body.querySelector('#th_ic_val').textContent = `${v}px`;
          App.applyTheme(); App.save();
        });
        body.querySelector('#th_light').addEventListener('change', e => {
          App.state.theme.isLight = e.target.checked; App.applyTheme(); App.save();
        });
        body.querySelector('#th_srv_filter').addEventListener('change', e => {
          App.state.settings.showServerFilter = e.target.checked;
          if (!e.target.checked) App.state.settings.selectedServer = 'ALL';
          App.save(); App.renderAll();
        });

        body.querySelector('#th_colors').addEventListener('input', e => {
          const ck = e.target.dataset.ck;
          const ct = e.target.dataset.ct;
          if (ck) {
            App.state.theme.preset = 'custom'; App.state.theme.colors[ck] = e.target.value;
            const txt = body.querySelector(`input[data-ct="${ck}"]`); if (txt) txt.value = e.target.value;
            App.applyTheme(); App.save();
          } else if (ct && /^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
            App.state.theme.preset = 'custom'; App.state.theme.colors[ct] = e.target.value.trim();
            const pic = body.querySelector(`input[data-ck="${ct}"]`); if (pic) pic.value = e.target.value.trim();
            App.applyTheme(); App.save();
          }
        });

        footer.querySelector('#th_reset').addEventListener('click', () => {
          const def = App.THEME_PRESETS.slateDark;
          App.state.theme = { preset: 'slateDark', isLight: def.isLight, colors: App.clone(def.colors), density: 'normal', fontSize: 13, checkboxSize: 15, classIconSize: 24 };
          body.querySelector('#th_density').value = 'normal';
          body.querySelector('#th_fs').value = 13; body.querySelector('#th_fs_val').textContent = '13px';
          body.querySelector('#th_cb').value = 15; body.querySelector('#th_cb_val').textContent = '15px';
          body.querySelector('#th_ic').value = 24; body.querySelector('#th_ic_val').textContent = '24px';
          App.applyTheme(); App.save(); syncInputs();
          App.toast('테마를 기본값으로 초기화했습니다.');
        });
      }
    });
  };
})();