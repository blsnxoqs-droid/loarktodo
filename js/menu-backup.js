(() => {
  'use strict';

  const App = window.App;

  App.openBackupModal = () => {
    const bodyHtml = `
      <div style="padding:12px;border:1px solid var(--border-color);border-radius:8px;background:var(--bg-elevated);display:flex;flex-direction:column;gap:10px;">
        <h4 style="margin:0;">📤 데이터 내보내기 (JSON 백업)</h4>
        <div style="font-size:0.86em;color:var(--text-muted);">모든 표, 숙제 상태, 원정대 목록, 커스텀 리셋 주기, 테마, 직접 추가한 직업 아이콘(Base64 포함)이 저장됩니다.</div>
        <label class="check-label">
          <input type="checkbox" id="bk_inc_key" />
          로스트아크 API 키도 백업 파일에 포함 (타인 공유 시 반드시 해제)
        </label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="bk_download">JSON 파일 다운로드</button>
          <button type="button" class="btn" id="bk_copy">JSON 텍스트 복사</button>
        </div>
      </div>

      <div style="padding:12px;border:1px solid var(--border-color);border-radius:8px;display:flex;flex-direction:column;gap:10px;">
        <h4 style="margin:0;">📥 데이터 불러오기 (JSON 복원)</h4>
        <div class="field">
          <label>JSON 파일 선택</label>
          <input type="file" class="input" id="bk_file" accept=".json,application/json" />
        </div>
        <div class="field">
          <label>또는 JSON 텍스트 직접 붙여넣기</label>
          <textarea class="textarea" id="bk_text" placeholder='{"version":2, ...}'></textarea>
        </div>
        <div>
          <button type="button" class="btn btn-primary" id="bk_restore">복원 실행</button>
        </div>
      </div>

      <div style="padding:12px;border:1px solid var(--danger);border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:700;color:var(--danger);">전체 데이터 초기화</div>
          <div style="font-size:0.84em;color:var(--text-muted);">모든 표와 설정을 초기 샘플 상태로 되돌립니다.</div>
        </div>
        <button type="button" class="btn btn-danger" id="bk_wipe">초기화</button>
      </div>
    `;

    App.openModal({
      title: '백업 / 복원 관리',
      bodyHtml,
      footerHtml: `<button class="btn btn-primary" data-action="close-modal">닫기</button>`,
      onMount: (body) => {
        const makePayload = () => {
          const data = App.clone(App.state);
          if (!body.querySelector('#bk_inc_key').checked) data.apiKey = '';
          return JSON.stringify(data, null, 2);
        };

        body.querySelector('#bk_download').addEventListener('click', () => {
          const json = makePayload();
          const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          const d = new Date();
          const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
          a.href = url;
          a.download = `loark-todo-backup-${stamp}.json`;
          a.click();
          URL.revokeObjectURL(url);
          App.toast('JSON 백업 파일을 다운로드했습니다.');
        });

        body.querySelector('#bk_copy').addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(makePayload());
            App.toast('백업 JSON을 클립보드에 복사했습니다.');
          } catch {
            App.toast('클립보드 복사에 실패했습니다. 파일 다운로드를 이용해 주세요.', true);
          }
        });

        body.querySelector('#bk_file').addEventListener('change', e => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => { body.querySelector('#bk_text').value = reader.result; };
          reader.readAsText(file, 'utf-8');
        });

        body.querySelector('#bk_restore').addEventListener('click', () => {
          const raw = body.querySelector('#bk_text').value.trim();
          if (!raw) return App.toast('복원할 JSON 파일이나 텍스트를 입력해 주세요.', true);
          try {
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.boards)) {
              throw new Error('올바른 숙제 관리 백업 형식이 아닙니다.');
            }
            const prevKey = App.state.apiKey;
            App.state = App.normalizeState(parsed);
            if (!App.state.apiKey && prevKey) App.state.apiKey = prevKey;
            App.save();
            App.applyTheme();
            App.renderTimers();
            App.renderBoards();
            App.closeModal();
            App.toast('백업 데이터를 성공적으로 복원했습니다.');
          } catch (err) {
            App.toast(err.message || 'JSON 파싱에 실패했습니다.', true);
          }
        });

        body.querySelector('#bk_wipe').addEventListener('click', () => {
          if (!confirm('정말로 모든 데이터를 초기 샘플 상태로 되돌리시겠습니까? (복구 불가)')) return;
          App.state = App.createDefaultState();
          App.save();
          App.applyTheme();
          App.renderTimers();
          App.renderBoards();
          App.closeModal();
          App.toast('초기 상태로 되돌렸습니다.');
        });
      }
    });
  };
})();