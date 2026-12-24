(() => {
  'use strict';

  const App = window.App;
  const CLOUD_CONFIG_KEY = 'loark_cloud_config_v1';

  let pushTimer = null;
  let isPushing = false;
  let pendingPush = false;

  const DEFAULT_CONFIG = {
    repo: '',
    branch: 'main',
    filePath: 'loark-todo-data.json',
    token: '',
    autoSync: true,
    syncApiKey: false,
    lastSyncedAt: 0,
    lastSha: ''
  };

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
      return raw ? Object.assign({}, DEFAULT_CONFIG, JSON.parse(raw)) : Object.assign({}, DEFAULT_CONFIG);
    } catch {
      return Object.assign({}, DEFAULT_CONFIG);
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cfg));
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const bin = atob(String(b64 || '').replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function parseRepo(input) {
    const clean = String(input || '').trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '');
    const parts = clean.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    return { owner: parts[0], repo: parts[1], full: `${parts[0]}/${parts[1]}` };
  }

  function encodePath(path) {
    return String(path || 'loark-todo-data.json').trim().replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  }

  function ghHeaders(token, hasBody = false) {
    const h = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (hasBody) h['Content-Type'] = 'application/json';
    return h;
  }

  function formatSyncTime(ts) {
    if (!ts) return '기록 없음';
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function setStatusBadge(status, detail = '') {
    const btn = document.getElementById('btn-cloud-sync');
    if (!btn) return;
    btn.classList.remove('btn-cloud-ok', 'btn-cloud-syncing', 'btn-cloud-err');
    if (status === 'syncing') {
      btn.classList.add('btn-cloud-syncing');
      btn.textContent = '☁ 동기화 중...';
      btn.title = detail || 'GitHub 클라우드와 동기화하는 중입니다.';
    } else if (status === 'ok') {
      btn.classList.add('btn-cloud-ok');
      btn.textContent = '☁ 클라우드 ✓';
      btn.title = detail || '클라우드 동기화 완료';
    } else if (status === 'error') {
      btn.classList.add('btn-cloud-err');
      btn.textContent = '☁ 동기화 오류';
      btn.title = detail || '클라우드 동기화 중 오류가 발생했습니다.';
    } else {
      btn.textContent = '☁ 클라우드';
      btn.title = 'GitHub 비공개 저장소 클라우드 동기화 설정';
    }
  }

  async function testRepoAccess(cfg) {
    const parsed = parseRepo(cfg.repo);
    if (!parsed) throw new Error('저장소 경로는 "아이디/저장소명" 형식으로 입력해 주세요.');
    if (!cfg.token.trim()) throw new Error('GitHub 개인 접근 토큰을 입력해 주세요.');
    const res = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
      method: 'GET', headers: ghHeaders(cfg.token), cache: 'no-store'
    });
    if (res.status === 401) throw new Error('토큰이 올바르지 않거나 만료되었습니다. (401)');
    if (res.status === 404) throw new Error('저장소를 찾을 수 없거나 토큰에 접근 권한이 없습니다. (404)');
    if (!res.ok) throw new Error(`저장소 연결 실패 (HTTP ${res.status})`);
    return await res.json();
  }

  async function fetchRemoteFile(cfg) {
    const parsed = parseRepo(cfg.repo);
    if (!parsed || !cfg.token.trim()) throw new Error('저장소 경로와 토큰을 먼저 설정해 주세요.');
    const branch = (cfg.branch || 'main').trim();
    const url = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${encodePath(cfg.filePath)}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(url, { method: 'GET', headers: ghHeaders(cfg.token), cache: 'no-store' });

    if (res.status === 404) return { exists: false, sha: null, data: null };
    if (res.status === 401) throw new Error('GitHub 토큰 인증 실패 (401)');
    if (res.status === 403) throw new Error('저장소 읽기 권한이 없습니다. (403)');
    if (!res.ok) throw new Error(`클라우드 불러오기 실패 (HTTP ${res.status})`);

    const meta = await res.json();
    let rawContent = meta.content;
    if (!rawContent && meta.sha) {
      const blobRes = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/blobs/${meta.sha}`, {
        method: 'GET', headers: ghHeaders(cfg.token), cache: 'no-store'
      });
      if (!blobRes.ok) throw new Error(`대용량 데이터 읽기 실패 (HTTP ${blobRes.status})`);
      rawContent = (await blobRes.json()).content;
    }
    return { exists: true, sha: meta.sha, data: JSON.parse(base64ToUtf8(rawContent || '')) };
  }

  function applyPulledData(remoteData, sha, cfg) {
    if (!remoteData || typeof remoteData !== 'object' || !Array.isArray(remoteData.boards)) {
      throw new Error('클라우드 파일이 올바른 숙제 관리 백업 형식이 아닙니다.');
    }
    const prevKey = App.state.apiKey;
    App.state = App.normalizeState(remoteData);
    if (!App.state.apiKey && prevKey) App.state.apiKey = prevKey;
    App.state.updatedAt = Number(remoteData.updatedAt) || Date.now();
    App.save({ skipCloud: true, keepTimestamp: true });

    cfg.lastSyncedAt = Date.now();
    cfg.lastSha = sha || '';
    saveConfig(cfg);

    App.applyTheme();
    App.renderAll();
    const memoArea = document.getElementById('global-memo-area');
    if (memoArea) memoArea.value = App.state.memo || '';
    App.checkAutoResets();
  }

  App.pushToCloud = async ({ silent = false } = {}) => {
    const cfg = loadConfig();
    const parsed = parseRepo(cfg.repo);
    if (!parsed || !cfg.token.trim()) {
      if (!silent) App.toast('먼저 저장소와 토큰을 설정해 주세요.', true);
      return false;
    }
    if (isPushing) { pendingPush = true; return false; }

    isPushing = true;
    setStatusBadge('syncing');
    try {
      const branch = (cfg.branch || 'main').trim();
      const url = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${encodePath(cfg.filePath)}`;
      let sha = null;
      const headRes = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
        method: 'GET', headers: ghHeaders(cfg.token), cache: 'no-store'
      });
      if (headRes.ok) {
        sha = (await headRes.json()).sha || null;
      } else if (headRes.status !== 404) {
        if (headRes.status === 401) throw new Error('GitHub 토큰 인증 실패 (401)');
        throw new Error(`저장소 상태 확인 실패 (HTTP ${headRes.status})`);
      }

      const payload = App.clone(App.state);
      if (!cfg.syncApiKey) payload.apiKey = '';
      if (!payload.updatedAt) payload.updatedAt = Date.now();

      const body = {
        message: `Sync loark-todo (${new Date().toISOString()})`,
        content: utf8ToBase64(JSON.stringify(payload, null, 2)),
        branch
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(url, { method: 'PUT', headers: ghHeaders(cfg.token, true), body: JSON.stringify(body) });
      if (putRes.status === 401) throw new Error('GitHub 토큰이 만료되었거나 올바르지 않습니다. (401)');
      if (putRes.status === 403) throw new Error('저장소 쓰기 권한이 없습니다. Contents: Read and write 권한을 확인하세요. (403)');
      if (!putRes.ok) throw new Error(`클라우드 업로드 실패 (HTTP ${putRes.status})`);

      const putJson = await putRes.json();
      cfg.lastSyncedAt = Date.now();
      cfg.lastSha = putJson.content?.sha || '';
      saveConfig(cfg);
      setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
      if (!silent) App.toast('☁ 클라우드에 현재 데이터를 저장했습니다.');
      return true;
    } catch (err) {
      setStatusBadge('error', err.message);
      if (!silent) App.toast(err.message || '클라우드 저장 중 오류가 발생했습니다.', true);
      return false;
    } finally {
      isPushing = false;
      if (pendingPush) { pendingPush = false; App.scheduleCloudPush(); }
    }
  };

  App.pullFromCloud = async ({ silent = false } = {}) => {
    const cfg = loadConfig();
    if (!parseRepo(cfg.repo) || !cfg.token.trim()) {
      if (!silent) App.toast('먼저 저장소와 토큰을 설정해 주세요.', true);
      return false;
    }
    setStatusBadge('syncing');
    try {
      const remote = await fetchRemoteFile(cfg);
      if (!remote.exists) {
        setStatusBadge('idle');
        if (!silent) App.toast('클라우드에 아직 저장된 파일이 없습니다. 먼저 업로드를 진행해 주세요.', true);
        return false;
      }
      applyPulledData(remote.data, remote.sha, cfg);
      setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
      if (!silent) App.toast('☁ 클라우드에서 최신 데이터를 불러왔습니다.');
      return true;
    } catch (err) {
      setStatusBadge('error', err.message);
      if (!silent) App.toast(err.message || '클라우드 불러오기 중 오류가 발생했습니다.', true);
      return false;
    }
  };

  App.scheduleCloudPush = () => {
    const cfg = loadConfig();
    if (!cfg.autoSync || !parseRepo(cfg.repo) || !cfg.token.trim()) return;
    if (pushTimer) clearTimeout(pushTimer);
    setStatusBadge('syncing', '잠시 후 클라우드에 자동 저장됩니다...');
    pushTimer = setTimeout(() => { pushTimer = null; App.pushToCloud({ silent: true }); }, 2500);
  };

  App.initCloudSync = async () => {
    const cfg = loadConfig();
    if (!parseRepo(cfg.repo) || !cfg.token.trim()) { setStatusBadge('idle'); return; }
    if (!cfg.autoSync) { setStatusBadge('ok', `수동 모드 · 마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`); return; }

    setStatusBadge('syncing');
    try {
      const remote = await fetchRemoteFile(cfg);
      const localTs = Number(App.state.updatedAt) || 0;
      if (remote.exists) {
        const remoteTs = Number(remote.data?.updatedAt) || 0;
        if (localTs === 0 || remoteTs > localTs) {
          applyPulledData(remote.data, remote.sha, cfg);
          setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
          App.toast('☁ 클라우드에서 최신 데이터를 불러왔습니다.');
          return;
        }
        if (localTs > remoteTs) { await App.pushToCloud({ silent: true }); return; }
        cfg.lastSyncedAt = Date.now();
        cfg.lastSha = remote.sha || '';
        saveConfig(cfg);
        setStatusBadge('ok', `최신 상태 · ${formatSyncTime(cfg.lastSyncedAt)}`);
      } else if (localTs > 0) {
        await App.pushToCloud({ silent: true });
      } else {
        setStatusBadge('ok', '연결됨 (첫 변경 시 자동 업로드)');
      }
    } catch (err) {
      setStatusBadge('error', err.message);
      App.toast(`클라우드 자동 동기화 실패: ${err.message}`, true);
    }
  };

  App.openCloudModal = () => {
    const cfg = loadConfig();
    const isConnected = !!(parseRepo(cfg.repo) && cfg.token.trim());

    const bodyHtml = `
      <div class="hint">
        <b>GitHub 비공개 저장소</b>에 데이터를 자동 동기화합니다. 기존 비공개 저장소와 토큰을 그대로 연결해도 파일명(<code>${App.esc(cfg.filePath)}</code>)이 분리되어 충돌하지 않습니다.<br/>
        보안을 위해 GitHub 토큰은 본인 브라우저에만 저장되며 백업·동기화 파일에는 절대 포함되지 않습니다.
      </div>
      <div class="sub-box">
        <div class="field-row">
          <div class="field" style="flex:2;">
            <label>GitHub 비공개 저장소 경로 (아이디/저장소명)</label>
            <input class="input" id="cl_repo" value="${App.esc(cfg.repo)}" placeholder="예: blsnxoqs-droid/my-private-data" />
          </div>
          <div class="field" style="max-width:120px;">
            <label>브랜치</label>
            <input class="input" id="cl_branch" value="${App.esc(cfg.branch || 'main')}" placeholder="main" />
          </div>
        </div>
        <div class="field">
          <label>저장 파일명 (저장소 내 경로)</label>
          <input class="input" id="cl_path" value="${App.esc(cfg.filePath || 'loark-todo-data.json')}" placeholder="loark-todo-data.json" />
        </div>
        <div class="field">
          <label>GitHub 개인 접근 토큰 (PAT · Contents 읽기/쓰기 권한)</label>
          <div class="field-row">
            <div class="field" style="flex:3;">
              <input type="password" class="input" id="cl_token" value="${App.esc(cfg.token)}" placeholder="ghp_... 또는 github_pat_..." />
            </div>
            <button type="button" class="btn" id="cl_toggle_tok">보기</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:2px;">
          <label class="check-label"><input type="checkbox" id="cl_auto" ${cfg.autoSync ? 'checked' : ''} /> 자동 동기화 사용 (접속 시 최신 불러오기 · 수정 후 자동 업로드)</label>
          <label class="check-label"><input type="checkbox" id="cl_sync_key" ${cfg.syncApiKey ? 'checked' : ''} /> 로스트아크 Open API 키도 함께 동기화 (비공개 저장소 전용)</label>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:4px;">
          <span id="cl_status_text" style="font-size:0.84em;color:var(--text-muted);">마지막 동기화: ${App.esc(formatSyncTime(cfg.lastSyncedAt))}</span>
          <button type="button" class="btn btn-primary" id="cl_test_save">🔌 연결 테스트 및 저장</button>
        </div>
      </div>
      <div class="sub-box">
        <label style="font-weight:700;font-size:0.86em;color:var(--text-muted);">수동 동기화</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn" id="cl_push_now" ${isConnected ? '' : 'disabled'}>⬆ 지금 클라우드에 저장 (덮어쓰기)</button>
          <button type="button" class="btn" id="cl_pull_now" ${isConnected ? '' : 'disabled'}>⬇ 클라우드에서 불러오기 (덮어쓰기)</button>
        </div>
      </div>
    `;

    App.openModal({
      title: '☁ 클라우드 동기화 설정 (GitHub)',
      bodyHtml,
      footerHtml: `
        ${isConnected ? `<button class="btn btn-danger" id="cl_disconnect" style="margin-right:auto;">연결 해제</button>` : ''}
        <button class="btn btn-primary" data-action="close-modal">닫기</button>
      `,
      onMount: (body, footer) => {
        const tokInput = body.querySelector('#cl_token');
        const statusEl = body.querySelector('#cl_status_text');
        const pushBtn = body.querySelector('#cl_push_now');
        const pullBtn = body.querySelector('#cl_pull_now');

        const readForm = () => {
          const parsed = parseRepo(body.querySelector('#cl_repo').value);
          return Object.assign({}, loadConfig(), {
            repo: parsed ? parsed.full : body.querySelector('#cl_repo').value.trim(),
            branch: body.querySelector('#cl_branch').value.trim() || 'main',
            filePath: body.querySelector('#cl_path').value.trim() || 'loark-todo-data.json',
            token: tokInput.value.trim(),
            autoSync: body.querySelector('#cl_auto').checked,
            syncApiKey: body.querySelector('#cl_sync_key').checked
          });
        };

        body.querySelector('#cl_toggle_tok').addEventListener('click', e => {
          tokInput.type = tokInput.type === 'password' ? 'text' : 'password';
          e.target.textContent = tokInput.type === 'password' ? '보기' : '숨김';
        });

        body.querySelector('#cl_test_save').addEventListener('click', async e => {
          const btn = e.target;
          const nextCfg = readForm();
          btn.disabled = true;
          btn.textContent = '연결 확인 중...';
          try {
            const repoInfo = await testRepoAccess(nextCfg);
            if (!repoInfo.private && !confirm('주의: 이 저장소는 공개(Public) 저장소입니다. 그래도 연결하시겠습니까?')) return;
            if (!body.querySelector('#cl_branch').value.trim() && repoInfo.default_branch) nextCfg.branch = repoInfo.default_branch;
            saveConfig(nextCfg);
            pushBtn.disabled = false;
            pullBtn.disabled = false;

            const remote = await fetchRemoteFile(nextCfg);
            if (remote.exists) {
              const remoteTs = Number(remote.data?.updatedAt) || 0;
              const localTs = Number(App.state.updatedAt) || 0;
              if (remoteTs > localTs && confirm('클라우드에 더 최신 데이터가 있습니다. 지금 바로 불러올까요?')) {
                applyPulledData(remote.data, remote.sha, nextCfg);
                App.toast('☁ 연결 완료! 클라우드 데이터를 불러왔습니다.');
              } else {
                App.toast('☁ 저장소 연결 테스트 및 설정 저장 완료!');
              }
            } else if (confirm('연결되었습니다! 클라우드에 아직 파일이 없는데 현재 데이터를 바로 업로드할까요?')) {
              await App.pushToCloud({ silent: false });
            } else {
              App.toast('☁ 저장소 연결 테스트 및 설정 저장 완료!');
            }
            const fresh = loadConfig();
            statusEl.textContent = `마지막 동기화: ${formatSyncTime(fresh.lastSyncedAt)}`;
            setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(fresh.lastSyncedAt)}`);
          } catch (err) {
            setStatusBadge('error', err.message);
            App.toast(err.message || '연결 테스트에 실패했습니다.', true);
          } finally {
            btn.disabled = false;
            btn.textContent = '🔌 연결 테스트 및 저장';
          }
        });

        pushBtn.addEventListener('click', async () => {
          saveConfig(readForm());
          pushBtn.disabled = true;
          const ok = await App.pushToCloud({ silent: false });
          pushBtn.disabled = false;
          if (ok) statusEl.textContent = `마지막 동기화: ${formatSyncTime(loadConfig().lastSyncedAt)}`;
        });

        pullBtn.addEventListener('click', async () => {
          if (!confirm('현재 브라우저 데이터를 클라우드 데이터로 덮어씁니다. 진행할까요?')) return;
          saveConfig(readForm());
          pullBtn.disabled = true;
          const ok = await App.pullFromCloud({ silent: false });
          pullBtn.disabled = false;
          if (ok) {
            statusEl.textContent = `마지막 동기화: ${formatSyncTime(loadConfig().lastSyncedAt)}`;
            App.closeModal();
          }
        });

        footer.querySelector('#cl_disconnect')?.addEventListener('click', () => {
          if (!confirm('이 브라우저에서 클라우드 연결 설정과 토큰을 삭제할까요? (로컬 숙제 데이터는 유지됩니다)')) return;
          localStorage.removeItem(CLOUD_CONFIG_KEY);
          setStatusBadge('idle');
          App.closeModal();
          App.toast('클라우드 연결을 해제했습니다.');
        });
      }
    });
  };
})(); // menu-cloud.js 끝