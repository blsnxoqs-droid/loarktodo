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
    ['cellPoint', '셀 포인트 색'],
    ['gold', '별표 (★) 색'],
    ['danger', '경고 · 삭제 색']
  ];

  function getFallbackColor(key) {
    return App.THEME_PRESETS.slateDark.colors[key] || '#3b82f6';
  }

  function getNextCustomThemeName(list) {
    const used = new Set((list || []).map(t => String(t.name || '').trim()));
    let n = 1;
    while (used.has(`내 테마 ${n}`)) n++;
    return `내 테마 ${n}`;
  }

  function renderSwatches(c) {
    return [c.bgMain, c.bgCard, c.accent, c.checkDone, c.cellPoint || '#f472b6', c.gold, c.danger || '#ef4444']
      .map(hex => `<span class="preset-swatch" style="background:${App.esc(hex)};"></span>`)
      .join('');
  }

  function renderPresetCards(entries, activeKey) {
    return entries.map(([key, p]) => `
      <button type="button" class="preset-card ${activeKey === key ? 'active' : ''}" data-preset="${App.esc(key)}">
        <div style="font-weight:700;font-size:0.92em;">${App.esc(p.name)}</div>
        <div class="preset-swatches">${renderSwatches(p.colors)}</div>
      </button>
    `).join('');
  }

  function renderCustomPresetCards(list, activeKey) {
    if (!list.length) {
      return `<div style="font-size:0.84em;color:var(--text-muted);padding:4px 2px;">저장된 커스텀 테마가 없습니다. 아래에서 색상을 꾸민 뒤 바로 저장해 보세요.</div>`;
    }
    const cards = list.map(t => `
      <div class="icon-tile-wrap" style="display:block;width:100%;">
        <button type="button" class="preset-card ${activeKey === t.id ? 'active' : ''}" data-custom-preset="${App.esc(t.id)}" style="width:100%;">
          <div style="font-weight:700;font-size:0.92em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${App.esc(t.name)}">${App.esc(t.name)}</div>
          <div class="preset-swatches">${renderSwatches(t.colors)}</div>
        </button>
        <button type="button" class="icon-tile-del" data-del-custom-theme="${App.esc(t.id)}" title="커스텀 테마 삭제">×</button>
      </div>
    `).join('');
    return `<div class="preset-grid">${cards}</div>`;
  }

  App.openThemeModal = () => {
    const origTheme = App.clone(App.state.theme);
    const draft = App.clone(App.state.theme);
    let saved = false;

    const entries = Object.entries(App.THEME_PRESETS);
    const darkPresets = entries.filter(([, p]) => !p.isLight);
    const lightPresets = entries.filter(([, p]) => p.isLight);

    const colorGridHtml = COLOR_FIELDS.map(([key, label]) => {
      const val = draft.colors[key] || getFallbackColor(key);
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
        <div class="preset-group-label" style="margin:0;">내 커스텀 테마</div>
        <div id="th_custom_wrap">${renderCustomPresetCards(App.state.customThemes || [], draft.preset)}</div>
        <div style="display:flex;gap:6px;margin-top:2px;">
          <input class="input" id="th_custom_name" placeholder="" />
          <button type="button" class="btn btn-primary" id="th_save_custom">💾 내 테마로 저장</button>
        </div>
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
        </div>
        <div class="field-row">
          <div class="field">
            <label>열 아이콘 크기 (px · 상단 제목줄)</label>
            <input type="number" class="input" id="th_col_icon" min="12" max="48" value="${draft.colIconSize || 24}" />
          </div>
          <div class="field">
            <label>행 아이콘 크기 (px · 좌측 제목열)</label>
            <input type="number" class="input" id="th_row_icon" min="12" max="48" value="${draft.rowIconSize || 24}" />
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
        const customWrap = body.querySelector('#th_custom_wrap');
        const customNameInp = body.querySelector('#th_custom_name');
        const saveCustomBtn = body.querySelector('#th_save_custom');

        const preview = () => {
          App.state.theme = App.clone(draft);
          App.applyTheme();
        };

        const persistCustomThemesOnly = () => {
          const curPreview = App.state.theme;
          App.state.theme = origTheme;
          App.save();
          App.state.theme = curPreview;
        };

        const updateNamePlaceholder = () => {
          const nextName = getNextCustomThemeName(App.state.customThemes);
          customNameInp.placeholder = `이름 비우면 "${nextName}"(으)로 자동 저장`;
        };

        const syncInputsFromDraft = () => {
          body.querySelectorAll('[data-preset]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.preset === draft.preset);
          });
          body.querySelectorAll('[data-custom-preset]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.customPreset === draft.preset);
          });
          body.querySelector('#th_light').checked = !!draft.isLight;
          COLOR_FIELDS.forEach(([key]) => {
            const val = draft.colors[key] || getFallbackColor(key);
            const pk = body.querySelector(`[data-tc-picker="${key}"]`);
            const tx = body.querySelector(`[data-tc-text="${key}"]`);
            if (pk) pk.value = val;
            if (tx) tx.value = val;
          });
        };

        const refreshCustomList = () => {
          customWrap.innerHTML = renderCustomPresetCards(App.state.customThemes || [], draft.preset);
          updateNamePlaceholder();
          customWrap.querySelectorAll('[data-custom-preset]').forEach(btn => {
            btn.addEventListener('click', () => {
              const found = (App.state.customThemes || []).find(t => t.id === btn.dataset.customPreset);
              if (!found) return;
              draft.preset = found.id;
              draft.isLight = !!found.isLight;
              draft.colors = App.clone(found.colors);
              syncInputsFromDraft();
              preview();
            });
          });
          customWrap.querySelectorAll('[data-del-custom-theme]').forEach(btn => {
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              const id = btn.dataset.delCustomTheme;
              const found = (App.state.customThemes || []).find(t => t.id === id);
              if (!found || !confirm(`"${found.name}" 커스텀 테마를 삭제하시겠습니까?`)) return;
              App.state.customThemes = App.state.customThemes.filter(t => t.id !== id);
              if (draft.preset === id) draft.preset = '';
              if (origTheme.preset === id) origTheme.preset = '';
              persistCustomThemesOnly();
              refreshCustomList();
              syncInputsFromDraft();
              App.toast(`"${found.name}" 커스텀 테마를 삭제했습니다.`);
            });
          });
        };

        body.querySelectorAll('[data-preset]').forEach(btn => {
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

        saveCustomBtn.addEventListener('click', () => {
          App.state.customThemes = App.state.customThemes || [];
          const name = customNameInp.value.trim() || getNextCustomThemeName(App.state.customThemes);
          const existing = App.state.customThemes.find(t => t.name === name);
          if (existing) {
            if (!confirm(`"${name}" 커스텀 테마가 이미 있습니다. 현재 색상으로 덮어쓸까요?`)) return;
            existing.isLight = !!draft.isLight;
            existing.colors = App.clone(draft.colors);
            draft.preset = existing.id;
            persistCustomThemesOnly();
            customNameInp.value = '';
            refreshCustomList();
            syncInputsFromDraft();
            App.toast(`"${name}" 커스텀 테마를 업데이트했습니다.`);
            return;
          }
          const newTheme = {
            id: App.uid('thm'),
            name,
            isLight: !!draft.isLight,
            colors: App.clone(draft.colors)
          };
          App.state.customThemes.push(newTheme);
          draft.preset = newTheme.id;
          persistCustomThemesOnly();
          customNameInp.value = '';
          refreshCustomList();
          syncInputsFromDraft();
          App.toast(`"${name}" 커스텀 테마를 저장했습니다.`);
        });

        customNameInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveCustomBtn.click();
          }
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
        body.querySelector('#th_col_icon').addEventListener('input', (e) => {
          draft.colIconSize = Math.max(12, Math.min(48, parseInt(e.target.value, 10) || 24));
          preview();
        });
        body.querySelector('#th_row_icon').addEventListener('input', (e) => {
          draft.rowIconSize = Math.max(12, Math.min(48, parseInt(e.target.value, 10) || 24));
          preview();
        });

        footer.querySelector('#th_reset').addEventListener('click', () => {
          const found = App.THEME_PRESETS[draft.preset]
            || (App.state.customThemes || []).find(t => t.id === draft.preset)
            || App.THEME_PRESETS.slateDark;
          draft.isLight = !!found.isLight;
          draft.colors = App.clone(found.colors);
          syncInputsFromDraft();
          preview();
          App.toast(`"${found.name}" 기본 색상으로 복원했습니다.`);
        });

        footer.querySelector('#th_save').addEventListener('click', () => {
          saved = true;
          App.state.theme = App.clone(draft);
          App.applyTheme();
          App.save();
          App.closeModal({ skipOnClose: true });
          App.toast('테마 및 밀도 설정을 저장했습니다.');
        });

        refreshCustomList();
      }
    });
  };
})(); // menu-theme.js 끝