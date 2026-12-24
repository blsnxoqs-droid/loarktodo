(() => {
  'use strict';

  const App = window.App;

  function fileToDataUrl(file, maxSize = 128) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
      reader.onload = () => {
        if (file.type === 'image/svg+xml') return resolve(reader.result);
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/png'));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  App.openIconsModal = () => {
    let uploadedDataUrl = '';

    const buildGrid = () => Object.keys(App.state.classIcons).sort().map(name => `
      <div class="icon-card">
        <div style="display:flex;align-items:center;gap:7px;min-width:0;">
          ${App.renderClassIcon(name)}
          <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${App.esc(name)}</span>
        </div>
        <div style="display:flex;gap:3px;">
          <button type="button" class="btn btn-sm btn-icon" data-ic="edit" data-name="${App.esc(name)}" title="수정">✎</button>
          <button type="button" class="btn btn-sm btn-danger btn-icon" data-ic="del" data-name="${App.esc(name)}" title="삭제">✕</button>
        </div>
      </div>
    `).join('');

    const bodyHtml = `
      <div class="hint">신직업 추가나 공홈/전투정보실 아이콘 교체를 코드 수정 없이 바로 할 수 있습니다. 업로드한 이미지는 Base64로 저장되어 JSON 백업에도 포함됩니다.</div>

      <div style="padding:12px;border:1px solid var(--border-color);border-radius:8px;background:var(--bg-elevated);display:flex;flex-direction:column;gap:10px;">
        <div class="field-row">
          <div class="field"><label>직업명 (기존 이름 입력 시 덮어쓰기)</label><input class="input" id="ic_name" placeholder="예: 환수사, 발키리, 신직업명" /></div>
          <div class="field">
            <label>등록 방식</label>
            <select class="select" id="ic_type">
              <option value="url">1. 이미지 URL 붙여넣기</option>
              <option value="dataurl">2. 이미지 파일 직접 업로드</option>
              <option value="svg">3. SVG 코드 붙여넣기</option>
            </select>
          </div>
          <div class="field">
            <label>테마 단색 / 반전 옵션</label>
            <select class="select" id="ic_mode">
              <option value="original">원본 색상 유지</option>
              <option value="mono">단색화 (다크:흰색 / 라이트:검정)</option>
              <option value="invert-dark">다크 테마에서만 반전</option>
              <option value="invert-light">라이트 테마에서만 반전</option>
            </select>
          </div>
        </div>

        <div class="field" id="ic_url_wrap"><label>이미지 URL</label><input class="input" id="ic_url" placeholder="https://cdn-lostark.game.onstove.com/..." /></div>
        <div class="field" id="ic_file_wrap" style="display:none;"><label>이미지 파일 선택 (PNG/WEBP/SVG/JPG)</label><input type="file" class="input" id="ic_file" accept="image/*" /></div>
        <div class="field" id="ic_svg_wrap" style="display:none;"><label>SVG 코드 붙여넣기</label><textarea class="textarea" id="ic_svg" placeholder="<svg viewBox='0 0 32 32'>...</svg>"></textarea></div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div id="ic_preview" style="display:flex;align-items:center;gap:8px;color:var(--text-muted);font-size:0.86em;">미리보기 없음</div>
          <button type="button" class="btn btn-primary" id="ic_save">아이콘 저장</button>
        </div>
      </div>

      <div class="field">
        <label id="ic_count_label">등록된 직업 아이콘 (${Object.keys(App.state.classIcons).length}개)</label>
        <div class="icon-grid" id="ic_grid">${buildGrid()}</div>
      </div>
    `;

    App.openModal({
      title: '직업 아이콘 관리 (신직업 자유 추가)',
      large: true,
      bodyHtml,
      footerHtml: `<button class="btn btn-primary" data-action="close-modal">닫기</button>`,
      onMount: (body) => {
        const typeEl = body.querySelector('#ic_type');
        const modeEl = body.querySelector('#ic_mode');
        const prevEl = body.querySelector('#ic_preview');
        const gridEl = body.querySelector('#ic_grid');
        const countEl = body.querySelector('#ic_count_label');

        const updatePreview = () => {
          const t = typeEl.value;
          const m = modeEl.value;
          const val = t === 'url' ? body.querySelector('#ic_url').value.trim()
            : t === 'svg' ? body.querySelector('#ic_svg').value.trim() : uploadedDataUrl;
          if (!val) { prevEl.innerHTML = '미리보기 없음'; return; }
          const cls = m === 'mono' ? 'icon-mono' : m === 'invert-dark' ? 'icon-invert-dark' : m === 'invert-light' ? 'icon-invert-light' : '';
          const inner = t === 'svg' ? val : `<img src="${App.esc(val)}" alt="preview" />`;
          prevEl.innerHTML = `<span class="class-icon-box ${cls}" style="width:32px;height:32px;border:1px solid var(--border-color);">${inner}</span><span>미리보기</span>`;
        };

        const syncType = () => {
          const t = typeEl.value;
          body.querySelector('#ic_url_wrap').style.display = t === 'url' ? '' : 'none';
          body.querySelector('#ic_file_wrap').style.display = t === 'dataurl' ? '' : 'none';
          body.querySelector('#ic_svg_wrap').style.display = t === 'svg' ? '' : 'none';
          updatePreview();
        };

        typeEl.addEventListener('change', syncType);
        modeEl.addEventListener('change', updatePreview);
        body.querySelector('#ic_url').addEventListener('input', updatePreview);
        body.querySelector('#ic_svg').addEventListener('input', updatePreview);

        body.querySelector('#ic_file').addEventListener('change', async e => {
          const f = e.target.files?.[0];
          if (!f) return;
          try { uploadedDataUrl = await fileToDataUrl(f, 128); updatePreview(); }
          catch (err) { App.toast(err.message, true); }
        });

        body.querySelector('#ic_save').addEventListener('click', () => {
          const name = body.querySelector('#ic_name').value.trim();
          if (!name) return App.toast('직업명을 입력해 주세요.', true);
          const type = typeEl.value;
          const value = type === 'url' ? body.querySelector('#ic_url').value.trim()
            : type === 'svg' ? body.querySelector('#ic_svg').value.trim() : uploadedDataUrl;
          if (!value) return App.toast('URL, 파일 또는 SVG 코드를 입력해 주세요.', true);

          App.state.classIcons[name] = { type, value, colorMode: modeEl.value };
          App.save(); App.renderBoards();
          gridEl.innerHTML = buildGrid();
          countEl.textContent = `등록된 직업 아이콘 (${Object.keys(App.state.classIcons).length}개)`;
          App.toast(`"${name}" 아이콘을 저장했습니다.`);
        });

        gridEl.addEventListener('click', e => {
          const btn = e.target.closest('button[data-ic]');
          if (!btn) return;
          const name = btn.dataset.name;
          if (btn.dataset.ic === 'del') {
            if (!confirm(`"${name}" 아이콘을 삭제하시겠습니까?`)) return;
            delete App.state.classIcons[name];
            App.save(); App.renderBoards();
            gridEl.innerHTML = buildGrid();
            countEl.textContent = `등록된 직업 아이콘 (${Object.keys(App.state.classIcons).length}개)`;
          } else {
            const ic = App.state.classIcons[name];
            if (!ic) return;
            body.querySelector('#ic_name').value = name;
            typeEl.value = ic.type;
            modeEl.value = ic.colorMode || 'original';
            if (ic.type === 'url') body.querySelector('#ic_url').value = ic.value;
            else if (ic.type === 'svg') body.querySelector('#ic_svg').value = ic.value;
            else uploadedDataUrl = ic.value;
            syncType();
          }
        });
      }
    });
  };
})();