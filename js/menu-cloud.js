(() => {
  'use strict';

  const App = window.App;

  const CLOUD_CFG_KEY = 'loark_cloud_config_v1';
  const PREV_BACKUP_KEY = 'loark_cloud_prev_backup_v1';
  const PUSH_DEBOUNCE_MS = 2500;

  let pushTimer = null;
  let pushInFlight = false;
  let pendingPush = false;
  let syncPausedByConflict = false;
  let choiceModalOpen = false;

  function loadConfig() {
    const def = {
      repo: '',
      branch: 'main',
      filePath: 'loa-todo-data.json',
      token: '',
      autoSync: true,
      syncApiKey: false,
      lastSyncedAt: 0,
      lastSha: ''
    };
    try {
      const raw = localStorage.getItem(CLOUD_CFG_KEY);
      return raw ? Object.assign(def, JSON.parse(raw)) : def;
    } catch {
      return def;
    }
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cfg));
    } catch {
      // ignore quota error for small config
    }
  }

  function loadPrevBackup() {
    try {
      const raw = localStorage.getItem(PREV_BACKUP_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.state ? parsed : null;
    } catch {
      return null;
    }
  }

  function savePrevBackup(stateObj) {
    try {
      localStorage.setItem(PREV_BACKUP_KEY, JSON.stringify({
        savedAt: Date.now(),
        state: App.clone(stateObj)
      }));
    } catch {
      // ignore if storage quota is tight
    }
  }

  function parseRepo(repoStr) {
    const clean = String(repoStr || '')
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '');
    const parts = clean.split('/').filter(Boolean);
    if (parts.length !== 2) return null;
    return { owner: parts[0], repo: parts[1] };
  }

  function encodePath(filePath) {
    return String(filePath || 'loa-todo-data.json')
      .trim()
      .replace(/^\/+/, '')
      .split('/')
      .filter(Boolean)
      .map(encodeURIComponent)
      .join('/');
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function fromBase64Utf8(b64) {
    const bin = atob(String(b64 || '').replace(/\s+/g, ''));
    const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function formatSyncTime(ts) {
    const n = Number(ts) || 0;
    if (n <= 0) return '기록 없음';
    const d = new Date(n);
    const pad = (v) => String(v).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function setStatusBadge(status, detail = '') {
    const btn = document.getElementById('btn-cloud-sync');
    if (!btn) return;
    btn.classList.remove('btn-cloud-ok', 'btn-cloud-syncing', 'btn-cloud-err');

    if (status === 'ok') {
      btn.classList.add('btn-cloud-ok');
      btn.textContent = '☁ 클라우드 ✓';
    } else if (status === 'syncing') {
      btn.classList.add('btn-cloud-syncing');
      btn.textContent = '☁ 동기화 중...';
    } else if (status === 'conflict') {
      btn.classList.add('btn-cloud-err');
      btn.textContent = '☁ 선택 필요';
    } else if (status === 'error') {
      btn.classList.add('btn-cloud-err');
      btn.textContent = '☁ 오류';
    } else {
      btn.textContent = '☁ 클라우드';
    }
    btn.title = detail || 'GitHub 클라우드 동기화 설정';
  }

  function buildUploadPayload(cfg) {
    const payload = App.clone(App.state);
    if (!payload.updatedAt) payload.updatedAt = Date.now();
    if (!cfg.syncApiKey) payload.apiKey = '';
    return payload;
  }

  function buildComparableJson(rawState, cfg) {
    const norm = App.normalizeState(rawState);
    norm.updatedAt = 0;
    if (!cfg.syncApiKey) norm.apiKey = '';
    return JSON.stringify(norm);
  }

  function summarizeState(rawState) {
    const norm = App.normalizeState(rawState);
    const boards = Array.isArray(norm.boards) ? norm.boards : [];
    const chars = Array.isArray(norm.characters) ? norm.characters : [];
    const themes = Array.isArray(norm.customThemes) ? norm.customThemes : [];
    const boardPreview = boards.slice(0, 3).map(b => b.title || '제목 없음').join(', ');
    const moreBoards = boards.length > 3 ? ` 외 ${boards.length - 3}개` : '';

    return {
      updatedAt: Number(rawState?.updatedAt) || 0,
      timeText: Number(rawState?.updatedAt) > 0 ? formatSyncTime(rawState.updatedAt) : '저장 기록 없음 (초기 상태)',
      boardCount: boards.length,
      boardPreview: boards.length ? `${boardPreview}${moreBoards}` : '표 없음',
      charCount: chars.length,
      themeCount: themes.length
    };
  }

  async function fetchRemoteFile(cfg) {
    const parsed = parseRepo(cfg.repo);
    if (!parsed) throw new Error('저장소 형식이 올바르지 않습니다. (예: username/repo)');
    const token = String(cfg.token || '').trim();
    if (!token) throw new Error('GitHub 토큰을 입력해 주세요.');

    const branch = String(cfg.branch || 'main').trim() || 'main';
    const path = encodePath(cfg.filePath);
    const url = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${path}?ref=${encodeURIComponent(branch)}`;

    const res = await fetch(url, {
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`
      }
    });

    if (res.status === 404) {
      return { exists: false, sha: '', data: null };
    }
    if (res.status === 401) throw new Error('GitHub 토큰이 올바르지 않거나 만료되었습니다. (401)');
    if (res.status === 403) throw new Error('저장소 접근 권한이 없거나 API 한도를 초과했습니다. (403)');
    if (!res.ok) throw new Error(`클라우드 조회 실패 (${res.status})`);

    const json = await res.json();
    let contentB64 = json.content || '';

    // 1MB 초과 파일은 Git Blob API로 재조회
    if (!contentB64 && json.sha) {
      const blobRes = await fetch(
        `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/blobs/${encodeURIComponent(json.sha)}`,
        {
          cache: 'no-store',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`
          }
        }
      );
      if (!blobRes.ok) throw new Error(`대용량 파일 조회 실패 (${blobRes.status})`);
      const blobJson = await blobRes.json();
      contentB64 = blobJson.content || '';
    }

    if (!contentB64) throw new Error('클라우드 파일 내용을 읽을 수 없습니다.');

    let data;
    try {
      data = JSON.parse(fromBase64Utf8(contentB64));
    } catch {
      throw new Error('클라우드 JSON 파일 형식이 손상되었습니다.');
    }

    return { exists: true, sha: json.sha || '', data };
  }

  async function putRemoteFile(cfg, payload, sha = '') {
    const parsed = parseRepo(cfg.repo);
    if (!parsed) throw new Error('저장소 형식이 올바르지 않습니다.');
    const token = String(cfg.token || '').trim();
    if (!token) throw new Error('GitHub 토큰을 입력해 주세요.');

    const branch = String(cfg.branch || 'main').trim() || 'main';
    const path = encodePath(cfg.filePath);
    const url = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${path}`;

    const body = {
      message: `sync: ${formatSyncTime(Date.now())}`,
      content: toBase64Utf8(JSON.stringify(payload)),
      branch
    };
    if (sha) body.sha = sha;

    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (res.status === 409) {
      const err = new Error('클라우드에 다른 최신 변경 사항이 감지되었습니다. (409)');
      err.code = 409;
      throw err;
    }
    if (res.status === 401) throw new Error('GitHub 토큰이 올바르지 않거나 만료되었습니다. (401)');
    if (res.status === 403) throw new Error('저장소 쓰기 권한(Contents: Read and write)을 확인해 주세요. (403)');
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.message || `클라우드 업로드 실패 (${res.status})`);
    }

    const resJson = await res.json();
    return resJson?.content?.sha || '';
  }

  function applyPulledData(remoteData, sha, cfg) {
    savePrevBackup(App.state);
    const localApiKey = App.state.apiKey || '';
    const next = App.normalizeState(remoteData);
    if (!cfg.syncApiKey || !next.apiKey) {
      next.apiKey = localApiKey;
    }
    App.state = next;
    App.save({ skipCloud: true, keepTimestamp: true });
    App.applyTheme();
    App.renderAll();

    cfg.lastSha = sha || '';
    cfg.lastSyncedAt = Date.now();
    saveConfig(cfg);
    syncPausedByConflict = false;
  }

  function openSyncChoiceModal(cfg, remote, reasonText = '') {
    if (choiceModalOpen) return Promise.resolve('busy');
    choiceModalOpen = true;

    const localInfo = summarizeState(App.state);
    const remoteInfo = summarizeState(remote.data);
    const localNewer = localInfo.updatedAt > remoteInfo.updatedAt;
    const remoteNewer = remoteInfo.updatedAt > localInfo.updatedAt;

    const badgeStyle = 'display:inline-block;padding:1px 6px;border-radius:999px;font-size:0.78em;font-weight:700;background:var(--accent);color:#fff;margin-left:6px;';
    const localBadge = localNewer ? `<span style="${badgeStyle}">최신</span>` : '';
    const remoteBadge = remoteNewer ? `<span style="${badgeStyle}">최신</span>` : '';

    return new Promise((resolve) => {
      let settled = false;
      const finish = (choice) => {
        if (settled) return;
        settled = true;
        choiceModalOpen = false;
        resolve(choice);
      };

      const bodyHtml = `
        <div class="hint">
          ${App.esc(reasonText || '이 기기(로컬)와 클라우드(GitHub)의 데이터가 서로 다릅니다.')}<br/>
          실수로 사라지지 않도록 자동 덮어쓰기를 중단했습니다. <b>유지할 데이터를 직접 선택해 주세요.</b>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;">
          <div class="sub-box" style="${localNewer ? 'border-color:var(--accent);' : ''}">
            <div style="font-weight:800;font-size:1em;">💻 현재 기기 (로컬)${localBadge}</div>
            <div style="font-size:0.86em;color:var(--text-muted);">마지막 수정: <b style="color:var(--text-main);">${App.esc(localInfo.timeText)}</b></div>
            <div style="font-size:0.86em;">• 표 <b>${localInfo.boardCount}개</b> (${App.esc(localInfo.boardPreview)})</div>
            <div style="font-size:0.86em;">• 캐릭터 <b>${localInfo.charCount}명</b>${localInfo.themeCount ? ` · 커스텀 테마 <b>${localInfo.themeCount}개</b>` : ''}</div>
          </div>

          <div class="sub-box" style="${remoteNewer ? 'border-color:var(--accent);' : ''}">
            <div style="font-weight:800;font-size:1em;">☁ 클라우드 (GitHub)${remoteBadge}</div>
            <div style="font-size:0.86em;color:var(--text-muted);">마지막 수정: <b style="color:var(--text-main);">${App.esc(remoteInfo.timeText)}</b></div>
            <div style="font-size:0.86em;">• 표 <b>${remoteInfo.boardCount}개</b> (${App.esc(remoteInfo.boardPreview)})</div>
            <div style="font-size:0.86em;">• 캐릭터 <b>${remoteInfo.charCount}명</b>${remoteInfo.themeCount ? ` · 커스텀 테마 <b>${remoteInfo.themeCount}개</b>` : ''}</div>
          </div>
        </div>

        <div style="font-size:0.82em;color:var(--text-muted);">
          • <b>클라우드 불러오기</b>를 선택해도 직전 로컬 상태는 임시 백업되어 [☁ 클라우드] 메뉴에서 되돌릴 수 있습니다.<br/>
          • <b>나중에 결정</b>을 선택하면 선택을 마칠 때까지 자동 업로드가 잠시 보류됩니다.
        </div>
      `;

      const footerHtml = `
        <button class="btn" id="sc_defer" style="margin-right:auto;">⏸ 나중에 결정</button>
        <button class="btn ${localNewer ? 'btn-primary' : ''}" id="sc_use_local">💻 이 기기로 클라우드 덮어쓰기</button>
        <button class="btn ${remoteNewer || !localNewer ? 'btn-primary' : ''}" id="sc_use_remote">☁ 클라우드로 이 기기 덮어쓰기</button>
      `;

      App.openModal({
        title: '☁ 클라우드 동기화 방향 선택',
        large: true,
        bodyHtml,
        footerHtml,
        onClose: () => {
          syncPausedByConflict = true;
          setStatusBadge('conflict', '동기화 보류됨 · [☁ 클라우드]를 눌러 방향을 선택해 주세요.');
          finish('defer');
        },
        onMount: (body, footer) => {
          const btnDefer = footer.querySelector('#sc_defer');
          const btnLocal = footer.querySelector('#sc_use_local');
          const btnRemote = footer.querySelector('#sc_use_remote');
          const setBusy = (busy) => {
            btnDefer.disabled = busy;
            btnLocal.disabled = busy;
            btnRemote.disabled = busy;
          };

          btnDefer.addEventListener('click', () => {
            syncPausedByConflict = true;
            setStatusBadge('conflict', '동기화 보류됨 · [☁ 클라우드]를 눌러 방향을 선택해 주세요.');
            App.closeModal({ skipOnClose: true });
            App.toast('동기화를 잠시 보류했습니다. [☁ 클라우드]에서 언제든 선택할 수 있습니다.');
            finish('defer');
          });

          btnRemote.addEventListener('click', () => {
            applyPulledData(remote.data, remote.sha, cfg);
            setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
            App.closeModal({ skipOnClose: true });
            App.toast('☁ 클라우드 데이터를 불러왔습니다. (직전 로컬 상태 임시 백업됨)');
            finish('remote');
          });

          btnLocal.addEventListener('click', async () => {
            setBusy(true);
            setStatusBadge('syncing');
            try {
              if (!App.state.updatedAt) App.state.updatedAt = Date.now();
              const payload = buildUploadPayload(cfg);
              const newSha = await putRemoteFile(cfg, payload, remote.sha);
              cfg.lastSha = newSha || '';
              cfg.lastSyncedAt = Date.now();
              saveConfig(cfg);
              App.save({ skipCloud: true, keepTimestamp: true });
              syncPausedByConflict = false;
              setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
              App.closeModal({ skipOnClose: true });
              App.toast('💻 현재 기기 데이터로 클라우드를 덮어썼습니다.');
              finish('local');
            } catch (err) {
              setBusy(false);
              syncPausedByConflict = true;
              setStatusBadge('error', err.message);
              App.toast(`업로드 실패: ${err.message}`, true);
            }
          });
        }
      });
    });
  }

  App.pushToCloud = async (opts = {}) => {
    const cfg = loadConfig();
    if (!parseRepo(cfg.repo) || !cfg.token.trim()) {
      if (!opts.silent) App.toast('먼저 [☁ 클라우드]에서 저장소와 토큰을 설정해 주세요.', true);
      return false;
    }

    if (pushInFlight) {
      pendingPush = true;
      return false;
    }

    pushInFlight = true;
    setStatusBadge('syncing');

    try {
      const remote = await fetchRemoteFile(cfg);

      // 강제 덮어쓰기 방지: 원격 파일이 있고 내가 마지막으로 알던 SHA와 다르면 충돌 팝업
      if (!opts.force && remote.exists && remote.sha !== cfg.lastSha) {
        const sameContent = buildComparableJson(App.state, cfg) === buildComparableJson(remote.data, cfg);
        if (!sameContent) {
          syncPausedByConflict = true;
          setStatusBadge('conflict', '클라우드에 다른 변경 사항이 있습니다.');
          await openSyncChoiceModal(cfg, remote, '업로드하려던 중 클라우드에 다른 기기의 변경 사항이 감지되었습니다.');
          return false;
        }
      }

      if (!App.state.updatedAt) App.state.updatedAt = Date.now();
      const payload = buildUploadPayload(cfg);
      const newSha = await putRemoteFile(cfg, payload, remote.exists ? remote.sha : '');

      cfg.lastSha = newSha || '';
      cfg.lastSyncedAt = Date.now();
      saveConfig(cfg);
      syncPausedByConflict = false;
      setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
      if (!opts.silent) App.toast('☁ 클라우드에 업로드했습니다.');
      return true;
    } catch (err) {
      if (err?.code === 409) {
        syncPausedByConflict = true;
        setStatusBadge('conflict', '동기화 충돌 감지됨');
        try {
          const latest = await fetchRemoteFile(cfg);
          if (latest.exists) {
            await openSyncChoiceModal(cfg, latest, '저장 도중 클라우드가 동시에 수정되었습니다.');
          }
        } catch {
          App.toast(err.message, true);
        }
        return false;
      }
      setStatusBadge('error', err.message);
      if (!opts.silent) App.toast(`클라우드 업로드 실패: ${err.message}`, true);
      return false;
    } finally {
      pushInFlight = false;
      if (pendingPush && !syncPausedByConflict) {
        pendingPush = false;
        App.scheduleCloudPush();
      } else {
        pendingPush = false;
      }
    }
  };

  App.pullFromCloud = async (opts = {}) => {
    const cfg = loadConfig();
    if (!parseRepo(cfg.repo) || !cfg.token.trim()) {
      App.toast('먼저 저장소와 토큰을 설정해 주세요.', true);
      return false;
    }

    setStatusBadge('syncing');
    try {
      const remote = await fetchRemoteFile(cfg);
      if (!remote.exists) {
        setStatusBadge('ok', '클라우드 파일 없음');
        App.toast('클라우드에 아직 저장된 데이터 파일이 없습니다.', true);
        return false;
      }

      if (!opts.skipConfirm) {
        const sameContent = buildComparableJson(App.state, cfg) === buildComparableJson(remote.data, cfg);
        if (sameContent) {
          cfg.lastSha = remote.sha || '';
          cfg.lastSyncedAt = Date.now();
          saveConfig(cfg);
          syncPausedByConflict = false;
          setStatusBadge('ok', `최신 상태 · ${formatSyncTime(cfg.lastSyncedAt)}`);
          App.toast('이미 클라우드와 동일한 최신 상태입니다.');
          return true;
        }
        await openSyncChoiceModal(cfg, remote, '클라우드에서 불러오기 전 현재 기기와 내용을 비교해 주세요.');
        return true;
      }

      applyPulledData(remote.data, remote.sha, cfg);
      setStatusBadge('ok', `마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
      App.toast('☁ 클라우드에서 데이터를 불러왔습니다.');
      return true;
    } catch (err) {
      setStatusBadge('error', err.message);
      App.toast(`클라우드 불러오기 실패: ${err.message}`, true);
      return false;
    }
  };

  App.scheduleCloudPush = () => {
    if (syncPausedByConflict) return;
    const cfg = loadConfig();
    if (!cfg.autoSync || !parseRepo(cfg.repo) || !cfg.token.trim()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      if (!syncPausedByConflict) App.pushToCloud({ silent: true });
    }, PUSH_DEBOUNCE_MS);
  };

  App.initCloudSync = async (opts = {}) => {
    const cfg = loadConfig();
    if (!parseRepo(cfg.repo) || !cfg.token.trim()) {
      setStatusBadge('idle');
      return;
    }
    if (!opts.manualCheck && !cfg.autoSync) {
      setStatusBadge('ok', `수동 모드 · 마지막 동기화: ${formatSyncTime(cfg.lastSyncedAt)}`);
      return;
    }

    setStatusBadge('syncing');
    try {
      const remote = await fetchRemoteFile(cfg);
      const localTs = Number(App.state.updatedAt) || 0;

      if (!remote.exists) {
        if (localTs > 0) {
          if (opts.manualCheck) {
            if (confirm('클라우드에 아직 파일이 없습니다. 현재 기기 데이터를 새로 업로드할까요?')) {
              await App.pushToCloud({ force: true });
            } else {
              setStatusBadge('ok', '연결됨 (파일 미생성)');
            }
          } else {
            await App.pushToCloud({ silent: true, force: true });
          }
        } else {
          setStatusBadge('ok', '연결됨 (첫 변경 시 자동 업로드)');
          if (opts.manualCheck) App.toast('연결 확인 완료! 첫 변경 시 자동으로 저장됩니다.');
        }
        return;
      }

      const remoteTs = Number(remote.data?.updatedAt) || 0;
      const sameContent =
        (cfg.lastSha && remote.sha === cfg.lastSha && localTs > 0 && localTs === remoteTs) ||
        (buildComparableJson(App.state, cfg) === buildComparableJson(remote.data, cfg));

      if (sameContent) {
        cfg.lastSha = remote.sha || '';
        cfg.lastSyncedAt = Date.now();
        saveConfig(cfg);
        syncPausedByConflict = false;
        setStatusBadge('ok', `최신 상태 · ${formatSyncTime(cfg.lastSyncedAt)}`);
        if (opts.manualCheck) App.toast('☁ 클라우드와 이미 동일한 최신 상태입니다.');
        return;
      }

      // 내용이 다르면 절대 강제 덮어쓰기 하지 않고 사용자에게 선택 요청
      syncPausedByConflict = true;
      setStatusBadge('conflict', '로컬과 클라우드 내용이 다릅니다. 선택이 필요합니다.');
      await openSyncChoiceModal(
        cfg,
        remote,
        opts.reason || '이 기기(로컬)와 클라우드(GitHub)의 저장 내용이 서로 다릅니다.'
      );
    } catch (err) {
      setStatusBadge('error', err.message);
      App.toast(`클라우드 동기화 확인 실패: ${err.message}`, true);
    }
  };

  App.openCloudModal = () => {
    const cfg = loadConfig();
    const prevBackup = loadPrevBackup();
    const prevInfo = prevBackup ? summarizeState(prevBackup.state) : null;

    const conflictBanner = syncPausedByConflict ? `
      <div class="sub-box" style="border-color:var(--danger);">
        <div style="font-weight:700;color:var(--danger);">⚠ 동기화 방향 선택이 보류되어 있습니다.</div>
        <div style="font-size:0.85em;color:var(--text-muted);">충돌을 해결하기 전까지 자동 업로드가 잠시 중지된 상태입니다.</div>
        <div>
          <button type="button" class="btn btn-primary btn-sm" id="cl_resolve_now">⚖ 지금 로컬 · 클라우드 비교하고 선택하기</button>
        </div>
      </div>
    ` : '';

    const rollbackBox = prevBackup ? `
      <div class="sub-box">
        <div style="font-weight:700;font-size:0.9em;">↩ 직전 로컬 안전 백업</div>
        <div style="font-size:0.83em;color:var(--text-muted);">
          백업 시각: <b>${App.esc(formatSyncTime(prevBackup.savedAt))}</b> · 표 ${prevInfo.boardCount}개 · 캐릭터 ${prevInfo.charCount}명
        </div>
        <div>
          <button type="button" class="btn btn-sm" id="cl_restore_prev">이 시점의 로컬 데이터로 되돌리기</button>
        </div>
      </div>
    ` : '';

    const bodyHtml = `
      ${conflictBanner}
      <div class="hint">
        GitHub 비공개 저장소에 JSON 파일로 동기화합니다. 로컬과 클라우드 내용이 다르면 <b>강제 덮어쓰기 없이 선택 창</b>이 먼저 뜹니다.<br/>
        토큰은 브라우저(<code>localStorage</code>)에만 저장되며 클라우드로 올라가지 않습니다.
      </div>

      <div class="field-row">
        <div class="field" style="flex:2;">
          <label>GitHub 저장소 (사용자명/저장소명)</label>
          <input class="input" id="cl_repo" value="${App.esc(cfg.repo)}" placeholder="예: myname/loa-todo-sync" />
        </div>
        <div class="field" style="max-width:130px;">
          <label>브랜치</label>
          <input class="input" id="cl_branch" value="${App.esc(cfg.branch || 'main')}" placeholder="main" />
        </div>
      </div>

      <div class="field-row">
        <div class="field">
          <label>저장 파일 경로 (.json)</label>
          <input class="input" id="cl_path" value="${App.esc(cfg.filePath || 'loa-todo-data.json')}" placeholder="loa-todo-data.json" />
        </div>
        <div class="field" style="flex:1.4;">
          <label>GitHub Fine-grained Token (Contents: Read & Write)</label>
          <div style="display:flex;gap:6px;">
            <input type="password" class="input" id="cl_token" value="${App.esc(cfg.token)}" placeholder="github_pat_..." />
            <button type="button" class="btn btn-sm" id="cl_toggle_tk">보기</button>
          </div>
        </div>
      </div>

      <div class="sub-box">
        <label class="check-label">
          <input type="checkbox" id="cl_auto" ${cfg.autoSync ? 'checked' : ''} />
          변경 시 2.5초 후 자동 업로드 & 시작 시 클라우드 비교 (충돌 시 자동 덮어쓰기 안 함)
        </label>
        <label class="check-label">
          <input type="checkbox" id="cl_sync_apikey" ${cfg.syncApiKey ? 'checked' : ''} />
          로스트아크 Open API 키도 클라우드에 함께 동기화 (비공개 저장소 권장)
        </label>
        <div style="font-size:0.83em;color:var(--text-muted);">
          마지막 동기화: <b>${App.esc(formatSyncTime(cfg.lastSyncedAt))}</b>
        </div>
      </div>

      <div class="quick-bar">
        <button type="button" class="btn btn-sm btn-primary" id="cl_check_sync">🔄 연결 확인 · 비교 동기화</button>
        <button type="button" class="btn btn-sm" id="cl_manual_pull">☁ 클라우드 불러오기</button>
        <button type="button" class="btn btn-sm" id="cl_manual_push">💻 현재 기기 업로드</button>
      </div>

      ${rollbackBox}
    `;

    const footerHtml = `
      <button class="btn btn-danger" id="cl_disconnect" style="margin-right:auto;">연결 해제</button>
      <button class="btn" data-action="close-modal">닫기</button>
      <button class="btn btn-primary" id="cl_save">설정 저장</button>
    `;

    App.openModal({
      title: '☁ 클라우드 동기화 (GitHub)',
      large: true,
      bodyHtml,
      footerHtml,
      onMount: (body, footer) => {
        const tkInp = body.querySelector('#cl_token');

        const readFormToConfig = () => {
          const next = Object.assign({}, loadConfig(), {
            repo: body.querySelector('#cl_repo').value.trim(),
            branch: body.querySelector('#cl_branch').value.trim() || 'main',
            filePath: body.querySelector('#cl_path').value.trim() || 'loa-todo-data.json',
            token: tkInp.value.trim(),
            autoSync: body.querySelector('#cl_auto').checked,
            syncApiKey: body.querySelector('#cl_sync_apikey').checked
          });
          // 저장소/경로가 바뀌면 이전 SHA 기준을 초기화해 안전 비교 유도
          if (next.repo !== cfg.repo || next.branch !== cfg.branch || next.filePath !== cfg.filePath) {
            next.lastSha = '';
          }
          return next;
        };

        body.querySelector('#cl_toggle_tk').addEventListener('click', (e) => {
          const isPwd = tkInp.type === 'password';
          tkInp.type = isPwd ? 'text' : 'password';
          e.currentTarget.textContent = isPwd ? '숨김' : '보기';
        });

        body.querySelector('#cl_resolve_now')?.addEventListener('click', async () => {
          App.closeModal({ skipOnClose: true });
          await App.initCloudSync({ manualCheck: true, reason: '보류된 클라우드 동기화의 방향을 선택해 주세요.' });
        });

        body.querySelector('#cl_restore_prev')?.addEventListener('click', () => {
          const bk = loadPrevBackup();
          if (!bk) return;
          if (!confirm(`직전 로컬 백업(${formatSyncTime(bk.savedAt)})으로 되돌리시겠습니까?\n되돌린 뒤 자동 덮어쓰기를 막기 위해 동기화는 잠시 보류됩니다.`)) return;
          syncPausedByConflict = true;
          App.state = App.normalizeState(bk.state);
          App.state.updatedAt = Date.now();
          App.save({ skipCloud: true, keepTimestamp: true });
          App.applyTheme();
          App.renderAll();
          setStatusBadge('conflict', '로컬 백업으로 복원됨 · [☁ 클라우드]에서 업로드 여부를 선택해 주세요.');
          App.closeModal({ skipOnClose: true });
          App.toast('↩ 직전 로컬 상태로 되돌렸습니다. 클라우드에 반영하려면 [☁ 클라우드]에서 업로드해 주세요.');
        });

        body.querySelector('#cl_check_sync').addEventListener('click', async () => {
          const next = readFormToConfig();
          if (!parseRepo(next.repo)) return App.toast('저장소 형식을 "사용자명/저장소명"으로 입력해 주세요.', true);
          if (!next.token) return App.toast('GitHub 토큰을 입력해 주세요.', true);
          saveConfig(next);
          App.closeModal({ skipOnClose: true });
          await App.initCloudSync({ manualCheck: true, reason: '연결 확인 결과 이 기기와 클라우드의 내용이 다릅니다.' });
        });

        body.querySelector('#cl_manual_pull').addEventListener('click', async () => {
          const next = readFormToConfig();
          if (!parseRepo(next.repo) || !next.token) return App.toast('저장소와 토큰을 먼저 입력해 주세요.', true);
          saveConfig(next);
          App.closeModal({ skipOnClose: true });
          await App.pullFromCloud({ skipConfirm: false });
        });

        body.querySelector('#cl_manual_push').addEventListener('click', async () => {
          const next = readFormToConfig();
          if (!parseRepo(next.repo) || !next.token) return App.toast('저장소와 토큰을 먼저 입력해 주세요.', true);
          saveConfig(next);
          App.closeModal({ skipOnClose: true });
          await App.pushToCloud({ silent: false, force: false });
        });

        footer.querySelector('#cl_save').addEventListener('click', () => {
          const next = readFormToConfig();
          saveConfig(next);
          if (!parseRepo(next.repo) || !next.token) {
            setStatusBadge('idle');
          } else if (syncPausedByConflict) {
            setStatusBadge('conflict', '동기화 방향 선택 필요');
          } else {
            setStatusBadge('ok', next.autoSync ? `마지막 동기화: ${formatSyncTime(next.lastSyncedAt)}` : '수동 모드');
          }
          App.closeModal();
          App.toast('클라우드 설정을 저장했습니다.');
        });

        footer.querySelector('#cl_disconnect').addEventListener('click', () => {
          if (!confirm('이 기기의 클라우드 연결 설정과 토큰을 지우시겠습니까?\n(로컬 데이터와 GitHub 파일은 그대로 유지됩니다.)')) return;
          clearTimeout(pushTimer);
          syncPausedByConflict = false;
          localStorage.removeItem(CLOUD_CFG_KEY);
          setStatusBadge('idle');
          App.closeModal();
          App.toast('클라우드 연결을 해제했습니다.');
        });
      }
    });
  };
})(); // menu-cloud.js 끝