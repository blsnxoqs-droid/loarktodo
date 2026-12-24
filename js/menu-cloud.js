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

  // 한글 및 대용량 Base64 아이콘 대응 UTF-8 안전 변환
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function parseRepo(input) {
    const clean = String(input || '')
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git\$/i, '')
      .replace(/^\/+|\/+\$/g, '');
    const parts = clean.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    return { owner: parts[0], repo: parts[1], full: `${parts[0]}/${parts[1]}` };
  }

  function encodePath(path) {
    return String(path || 'loark-todo-data.json')
      .trim()
      .replace(/^\/+/, '')
      .split('/')
      .map(encodeURIComponent)
      .join('/');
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
      method: 'GET',
      headers: ghHeaders(cfg.token),
      cache: 'no-store'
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
    const path = encodePath(cfg.filePath);
    const url = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${path}?ref=${encodeURIComponent(branch)}`;

    const res = await fetch(url, {
      method: 'GET',
      headers: ghHeaders(cfg.token),
      cache: 'no-store'
    });

    if (res.status === 404) return { exists: false, sha: null, data: null };
    if (res.status === 401) throw new Error('GitHub 토큰 인증 실패 (401)');
    if (res.status === 403) throw new Error('저장소 읽기 권한이 없습니다. (403)');
    if (!res.ok) throw new Error(`클라우드 불러오기 실패 (HTTP ${res.status})`);

    const meta = await res.json();
    let rawContent = meta.content;

    // 1MB 초과 파일일 경우 Git Blob API로 폴백 조회
    if (!rawContent && meta.sha) {
      const blobRes = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}/git/blobs/${meta.sha}`, {
        method: 'GET',
        headers: ghHeaders(cfg.token),
        cache: 'no-store'
      });
      if (!blobRes.ok) throw new Error(`대용량 데이터 읽기 실패 (HTTP ${blobRes.status})`);
      const blob = await blobRes.json();
      rawContent = blob.content;
    }

    const decoded = base64ToUtf8(rawContent || '');
    const data = JSON.parse(decoded);
    return { exists: true, sha: meta.sha, data };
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

    if (isPushing) {
      pendingPush = true;
      return false;
    }

    isPushing = true;
    setStatusBadge('syncing');

    try {
      const branch = (cfg.branch || 'main').trim();
      const path = encodePath(cfg.filePath);
      const url = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/contents/${path}`;

      // 충돌 방지를 위해 최신 SHA 조회
      let sha = null;
      const headRes = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
        method: 'GET',
        headers: ghHeaders(cfg.token),
        cache: 'no-store'
      });
      if (headRes.ok) {
        const headJson = await headRes.json();
        sha = headJson.sha || null;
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

      const putRes = await fetch(url, {
        method: 'PUT',
        headers: ghHeaders(cfg.token, true),
        body: JSON.stringify(body)
      });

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
      if (pendingPush) {
        pendingPush = false;
        App.scheduleCloudPush();
      }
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

      apply