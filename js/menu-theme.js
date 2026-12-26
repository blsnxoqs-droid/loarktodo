(() => {
  'use strict';

  const App = window.App;

  const COLOR_FIELDS = [
    ['bgMain', '전체 배경'],
    ['bgCard', '카드 · 표 배경'],
    ['bgElevated', '헤더 · 제목칸 배경'],
    ['textMain', '기본 글자'],
    ['textMuted', '보조 글자'],
    ['border', '테두리 선'],
    ['accent', '강조 · 버튼 · 선택'],
    ['checkDone', '체크 (완료·중간·스킵)'],
    ['gold', '별표 (★) 색']
  ];

  function renderPresetCards(entries, activeKey) {
    return entries.map(([key, p]) => {
      const c = p.colors;
      const swatches = [c.bgMain, c.bgCard, c.accent, c.checkDone, c.gold]
        .map(hex => `<span class="preset-swatch" style="background:${App.esc(hex)};"></span>`).join('');
      return `
        <button type="button" class="preset-card ${activeKey === key ? 'active' : ''}" data-preset="${App.esc(key)}">
          <div style="font-weight:700;font-size:0.92em;">${App.esc(p.name)}</div>
          <div class="preset-swatches">${swatches}</div>
        </button>
      `;
    }).join('');
  }

  App.openThemeModal = () => {
    const origTheme = App.clone(App.state.theme);
    const draft = App.clone(App.state.theme);
    let saved = false;

    const entries = Object.entries(App.THEME_PRESETS);
    const darkPresets = entries.filter(([, p]) => !p.isLight);
    const lightPresets = entries.filter(([, p]) => p.isLight);

    const colorGridHtml = COLOR_FIELDS.map(([key, label]) => {
      const val = draft.colors[key] || '#3b82f6';
      return `
        <div class="field">
          <label>${App.esc(label)}</label>
          <div class="color-picker-row">
            <input type="color" data-tc-picker="${key}" value="${App.esc(val)}" />
            <input type="text" class="input" data-tc-text="${key}" value="${App.esc(val)}" />
          </div>
        </div>
      `;
    }).join('');

    const bodyHtml = `
      <div>
        <div class="preset-group-label">다크 테마</div>
        <div class="preset-grid">${renderPresetCards(darkPresets, draft.preset)}</div>
      </div>
      <div>
        <div class="preset-group-label">라이트 테마</div>
        <div class="preset-grid">${renderPresetCards(lightPresets, draft.preset)}</div>
      </div>

      <div class="sub-box">
        <div class="field-row">
          <div class="field">
            <label>표 여백 밀도</label>
            <select class="select" id="th_density">
              <option value="compact" ${draft.density === 'compact' ? 'selected' : ''}>좁게 (한눈에 많이)</option>
              <option value="normal" ${draft.density === 'normal' ? 'selected' : ''}>보통 (기본)</option>
              <option value="comfortable" ${draft.density === 'comfortable' ? 'selected' : ''}>넓게 (여유롭게)</option>
            </select>
          </div>
          <div class="field">
            <label>글자 크기 (px)</label>
            <input type="number" class="input" id="th_font" min="11" max="18" value="${draft.fontSize || 13}" />
          </div>
          <div class="field">
            <label>체크박스 크기 (px)</label>
            <input type="number" class="input" id="th_cb" min="12" max="24" value="${draft.checkboxSize || 15}" />
          </div>
          <div class="field">
            <label>아이콘 크기 (px)</label>
            <input type="number" class="input" id="th_icon" min="16" max="36" value="${draft.classIconSize || 24}" />
          </div>
        </div>
        <label class="check-label">
          <input type="checkbox" id="th_light" ${draft.isLight ? 'checked' : ''} />
          라이트 모드 스타일 적용 (아이콘 반전 · 구분선 명도 자동 보정)
        </label>
      </div>

      <div class="field">
        <label>세부 색상 커스텀 (변경 즉시 미리보기)</label>
        <div class="color-grid">${colorGridHtml}</div>
      </div>
    `;

    App.openModal({
      title: '테마 / 밀도 설정',
      large: true,
      bodyHtml,
      footerHtml: `
        <button class="btn" id="th_reset" style="margin-right:auto;">프리셋 기본색 복원</button>
        <button class="btn" data-action="close-modal">취소</button>
        <button class="btn btn-primary" id="th_save">저장</button>
      `,
      onClose: () => {
        if (!saved) {
          App.state.theme = origTheme;
          App.applyTheme();
        }
      },
      onMount: (body, footer) => {
        const preview = () => {
          App.state.theme = App.clone(draft);
          App.applyTheme();
        };

        const syncInputsFromDraft = () => {
          body.querySelectorAll('.preset-card').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.preset === draft.preset);
          });
          body.querySelector('#th_light').checked = !!draft.isLight;
          COLOR_FIELDS.forEach(([key]) => {
            const val = draft.colors[key] || '#3b82f6';
            const pk = body.querySelector(`[data-tc-picker="${key}"]`);
            const tx = body.querySelector(`[data-tc-text="${key}"]`);
            if (pk) pk.value = val;
            if (tx) tx.value = val;
          });
        };

        body.querySelectorAll('.preset-card').forEach(btn => {
          btn.addEventListener('click', () => {
            const key = btn.dataset.preset;
            const p = App.THEME_PRESETS[key];
            if (!p) return;
            draft.preset = key;
            draft.isLight = !!p.isLight;
            draft.colors = App.clone(p.colors);
            syncInputsFromDraft();
            preview();
          });
        });

        COLOR_FIELDS.forEach(([key]) => {
          const pk = body.querySelector(`[data-tc-picker="${key}"]`);
          const tx = body.querySelector(`[data-tc-text="${key}"]`);
          pk?.addEventListener('input', () => {
            draft.colors[key] = pk.value;
            if (tx) tx.value = pk.value;
            preview();
          });
          tx?.addEventListener('input', () => {
            const v = tx.value.trim();
            if (/^#[0-9a-fA-F]{6}$/.test(v)) {
              draft.colors[key] = v;
              if (pk) pk.value = v;
              preview();
            }
          });
        });

        body.querySelector('#th_light').addEventListener('change', (e) => {
          draft.isLight = e.target.checked;
          preview();
        });
        body.querySelector('#th_density').addEventListener('change', (e) => {
          draft.density = e.target.value;
          preview();
        });
        body.querySelector('#th_font').addEventListener('input', (e) => {
          draft.fontSize = Math.max(11, Math.min(18, parseInt(e.target.value, 10) || 13));
          preview();
        });
        body.querySelector('#th_cb').addEventListener('input', (e) => {
          draft.checkboxSize = Math.max(12, Math.min(24, parseInt(e.target.value, 10) || 15));
          preview();
        });
        body.querySelector('#th_icon').addEventListener('input', (e) => {
          draft.classIconSize = Math.max(16, Math.min(36, parseInt(e.target.value, 10) || 24));
          preview();
        });

        footer.querySelector('#th_reset').addEventListener('click', () => {
          const p = App.THEME_PRESETS[draft.preset] || App.THEME_PRESETS.slateDark;
          draft.isLight = !!p.isLight;
          draft.colors = App.clone(p.colors);
          syncInputsFromDraft();
          preview();
          App.toast(`"${p.name}" 기본 색상으로 복원했습니다.`);
        });

        footer.querySelector('#th_save').addEventListener('click', () => {
          saved = true;
          App.state.theme = App.clone(draft);
          App.applyTheme();
          App.save();
          App.closeModal({ skipOnClose: true });
          App.toast('테마 및 밀도 설정을 저장했습니다.');
        });
      }
    });
  };
})(); // menu-theme.js 끝