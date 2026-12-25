(() => {
  'use strict';

  const B = window.StudioBridge;
  if (!B) return;

  const DEFAULT_SHARED_PERSONA_GROUPS = ['기본', '기타'];
  const DEFAULT_OOC_DRAWER_CATS = ['분량·전개', '관계·톤', '다인챗', '스킵·유저노트', '장기기억·타임라인', '제작자·팁'];
  const DEFAULT_LORE_CATEGORIES = ['조연/인물', '장소/배경', '떡밥/비밀', '아이템/설정', '조직/세력', '세계관/규칙'];
  const GACHA_OOC_FOOTER = '지금까지의 사건·감정선·캐릭터 말투는 유지하되, 별도의 OOC 확인 답변 없이 위 상황을 자연스럽게 전개하며 즉시 롤플레잉을 이어갈 것.';
  const DEFAULT_GACHA_GENRES = ['로맨스', '캠퍼스/일상', '스릴러/미스터리', '코미디/티키타카', '오피스/현대극', '판타지/오컬트'];
  const DEFAULT_GACHA_MOODS = ['설렘·밀착', '질투·신경전', '오해·갈등', '일상·코미디', '반전·스릴'];
  const MOOD_ICON_MAP = {
    '설렘·밀착': '💕 ',
    '질투·신경전': '⚡ ',
    '오해·갈등': '🌧️ ',
    '일상·코미디': '😆 ',
    '반전·스릴': '🔮 '
  };
  const OFFLINE_EVENTS = {
    '로맨스': [
      { mood: '설렘·밀착', text: '갑작스러운 소나기에 두 사람만 좁은 처마 아래나 카페 구석에 갇혀 옷을 말리며 가까워지는 상황' },
      { mood: '설렘·밀착', text: '상대가 평소와 다르게 열이 살짝 오르거나 컨디션이 무너져, 약해진 모습으로 유저에게 기대오는 상황' },
      { mood: '일상·코미디', text: '우연히 마주친 제3자가 둘의 관계를 연인이나 특별한 사이로 오해해, 어색하게 말을 맞추게 되는 상황' },
      { mood: '설렘·밀착', text: '유저가 무심코 흘린 소지품이나 옷에 밴 향기를 상대가 남몰래 챙겨두고 있었던 사실이 들키는 상황' },
      { mood: '설렘·밀착', text: '정전이나 엘리베이터 일시 멈춤으로 어둠 속에 단둘이 남아, 평소 못 하던 진심이 새어 나오는 상황' },
      { mood: '질투·신경전', text: '상대가 유저가 다른 사람과 다정하게 웃는 모습을 목격하고, 애써 티 안 내려다 질투가 터지는 상황' },
      { mood: '질투·신경전', text: '유저에게 호감을 보이는 낯선 인물이나 경쟁 캐릭터가 등장해, 상대가 노골적으로 소유욕을 드러내는 상황' },
      { mood: '오해·갈등', text: '상대가 유저를 지키려다 숨긴 사소한 거짓말이 들통나며, 서운함과 진심이 정면으로 부딪히는 상황' },
      { mood: '반전·스릴', text: '오래전 두 사람이 이미 스쳐 지나갔거나 잊고 있던 결정적 인연의 흔적이 뜻밖의 장소에서 드러나는 상황' }
    ],
    '캠퍼스/일상': [
      { mood: '설렘·밀착', text: '갑자기 교수님이나 선배의 급한 호출·과제 변경으로, 두 사람이 밤늦게 빈 강의실이나 동아리방에 남게 되는 상황' },
      { mood: '일상·코미디', text: '축제나 MT 준비 도중 예상치 못한 사고(재료 누락, 우천 등)가 터져 둘이 급하게 수습하러 나서는 상황' },
      { mood: '일상·코미디', text: '편의점이나 학교 앞 골목에서 평소 완벽해 보이던 상대의 허당기 넘치는 의외의 사생활을 목격하는 상황' },
      { mood: '반전·스릴', text: '도서관이나 카페에서 자리가 없어 우연히 합석했다가, 노트나 핸드폰 화면에 뜬 뜻밖의 메모를 보게 되는 상황' },
      { mood: '질투·신경전', text: '갑작스러운 팀플 조 편성이나 자리 배정으로 어색했던 인물과 억지로 한 팀이 되어 미묘한 신경전이 벌어지는 상황' },
      { mood: '설렘·밀착', text: '막차를 놓치거나 지갑을 두고 나와, 어쩔 수 없이 상대의 도움을 받아 밤거리를 함께 걷게 되는 상황' },
      { mood: '오해·갈등', text: '학과나 동아리 내 헛소문 때문에 두 사람 사이에 어색한 기류가 흐르며 단둘이 해명할 자리가 생기는 상황' }
    ],
    '스릴러/미스터리': [
      { mood: '반전·스릴', text: '아무도 없어야 할 공간에서 발신인 불명의 쪽지나 낯선 물건이 발견되어 긴장감이 감도는 상황' },
      { mood: '오해·갈등', text: '상대가 평소 절대 꺼내지 않던 과거의 흔적이나 숨겨둔 상처를 유저가 우연히 목격하고 정적이 흐르는 상황' },
      { mood: '반전·스릴', text: '외부 연락이 갑자기 끊기거나 출입구가 잠겨, 누군가 의도적으로 판을 짰다는 의심이 드는 상황' },
      { mood: '오해·갈등', text: '믿고 있던 조연의 말과 실제 정황이 미세하게 어긋나, 상대와 유저 중 한 명이 거짓말을 눈치채는 상황' },
      { mood: '설렘·밀착', text: '추격자나 수상한 시선을 피해 좁은 공간에 급히 몸을 숨기며 숨소리가 들릴 만큼 밀착하게 되는 상황' },
      { mood: '질투·신경전', text: '유저의 안전을 두고 상대와 다른 인물이 서로 다른 방식을 고집하며 팽팽한 기싸움을 벌이는 상황' }
    ],
    '코미디/티키타카': [
      { mood: '일상·코미디', text: '사소한 내기나 게임에서 진 쪽이 하루 동안 상대의 소원을 들어주기로 했는데, 예상 밖의 조건이 걸리는 상황' },
      { mood: '일상·코미디', text: '상대가 유저에게 보낼 메시지를 잘못 보내거나 말실수를 해서, 필사적으로 수습하려다 일이 더 커지는 상황' },
      { mood: '일상·코미디', text: '요리나 조립 같은 간단한 일을 같이 하다가 대참사가 벌어져, 서로 네 탓이라며 투닥거리는 상황' },
      { mood: '설렘·밀착', text: '길에서 만난 길고양이나 강아지가 유독 무뚝뚝한 상대에게만 달라붙어, 상대가 당황하며 의외의 다정한 면모를 보이는 상황' },
      { mood: '반전·스릴', text: '둘이 몰래 땡땡이치거나 엉뚱한 일을 꾸미다가 하필 제일 걸리면 안 되는 사람과 딱 마주치는 상황' },
      { mood: '질투·신경전', text: '상대가 인터넷에서 배운 어설픈 플러팅을 진지하게 써먹었다가, 옆 인물이 비웃으며 끼어드는 상황' }
    ],
    '오피스/현대극': [
      { mood: '설렘·밀착', text: '중요한 미팅 직전 자료나 의상에 돌발 문제가 생겨, 두 사람이 비상계단이나 회의실에서 급히 수습하며 가까워지는 상황' },
      { mood: '설렘·밀착', text: '야근 후 건물 난방이나 조명이 꺼진 사무실에 단둘이 남아, 직함 떼고 속마음을 나누게 되는 상황' },
      { mood: '질투·신경전', text: '갑작스러운 지방 출장이나 외근 일정이 겹쳐, 경쟁 인물과 함께 같은 차를 타고 이동하게 되는 상황' },
      { mood: '오해·갈등', text: '회식 자리에서 취한 상사나 동료를 피해 비상계단이나 휴게실로 잠깐 도망쳐 나왔다가, 뜻밖의 속사정을 듣게 되는 상황' },
      { mood: '일상·코미디', text: '사내에 두 사람과 관련된 엉뚱한 소문이 돌기 시작해, 해명할지 모른 척할지 진지하게 논의하게 되는 상황' },
      { mood: '반전·스릴', text: '프로젝트 내부 기밀이나 경쟁 팀의 움직임과 관련해 상대가 숨겨왔던 진짜 목적이 드러나는 상황' }
    ],
    '판타지/오컬트': [
      { mood: '설렘·밀착', text: '갑작스러운 마력 폭주나 저주의 여파로 두 사람 사이에 일시적인 신체 감각 공유나 거리 제한이 걸리는 상황' },
      { mood: '반전·스릴', text: '금지된 유물이나 고서에서 정체불명의 빛이 새어 나와, 주변 공간이 잠시 과거의 기억을 비추는 상황' },
      { mood: '오해·갈등', text: '상대가 숨겨왔던 비인간적 본능이나 약점이 특정 조건 때문에 제어되지 않아 유저가 직접 진정시켜야 하는 상황' },
      { mood: '설렘·밀착', text: '안전지대라 믿었던 거점에 낯선 결계 침입 흔적이 남아, 긴급히 몸을 숨기며 밀착하는 상황' },
      { mood: '질투·신경전', text: '계약이나 표식을 둘러싸고 다른 세력의 인물이 유저에게 접근해 상대의 경계심과 독점욕이 폭발하는 상황' }
    ]
  };
  const DEFAULT_QNA_CATEGORIES = ['관계별', '외전', '기타'];
  const DEFAULT_SITE_CATEGORIES = ['주력', '가끔', '대기'];
  const DEFAULT_SITE_STATUS_TAGS = ['원본 ⭕', '원본 ❌', '미확인', '출첵 없음'];

  const BUILTIN_MELTING_BACKUP_SCRIPT = "(async () => {\n  const sleep = ms => new Promise(r => setTimeout(r, ms));\n  let scroller = document.elementFromPoint(innerWidth * 0.6, innerHeight * 0.5);\n  while (scroller && scroller !== document.body) {\n    const st = getComputedStyle(scroller);\n    if (/(auto|scroll|overlay)/.test(st.overflowY) && scroller.scrollHeight > scroller.clientHeight + 20) break;\n    scroller = scroller.parentElement;\n  }\n  if (!scroller || scroller === document.body) scroller = document.scrollingElement || document.documentElement;\n  const isRev = getComputedStyle(scroller).flexDirection === 'column-reverse';\n\n  document.getElementById('__melt_hud')?.remove();\n  const hud = document.createElement('div');\n  hud.id = '__melt_hud';\n  hud.style.cssText = 'position:fixed;top:14px;right:14px;z-index:999999;background:#111827;color:#fff;padding:10px 14px;border-radius:10px;font:600 13px/1.4 sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:flex;align-items:center;gap:10px;';\n  const hudText = document.createElement('span');\n  const stopBtn = document.createElement('button');\n  stopBtn.textContent = '중단·저장';\n  stopBtn.style.cssText = 'background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 9px;cursor:pointer;font-weight:700;font-size:12px;';\n  let stopped = false;\n  stopBtn.onclick = () => { stopped = true; stopBtn.textContent = '저장 중...'; };\n  hud.append(hudText, stopBtn);\n  document.body.appendChild(hud);\n\n  const getItems = () => {\n    const nodes = [...scroller.querySelectorAll('[data-index],[data-item-index]')];\n    if (nodes.length >= 2) {\n      return nodes.map(el => ({\n        idx: Number(el.dataset.index ?? el.dataset.itemIndex),\n        top: el.getBoundingClientRect().top,\n        text: (el.innerText || '').trim()\n      })).filter(x => x.text);\n    }\n    let list = [...scroller.querySelectorAll('div,ul,ol')].find(el =>\n      el.offsetHeight > scroller.clientHeight * 1.2 &&\n      [...el.children].filter(c => /^(DIV|LI|ARTICLE)$/.test(c.tagName) && (c.innerText || '').trim()).length >= 2\n    );\n    if (!list) {\n      list = scroller;\n      while (list.children.length === 1 && list.firstElementChild.children.length > 0) list = list.firstElementChild;\n    }\n    return [...list.children].map(el => ({\n      idx: null,\n      top: el.getBoundingClientRect().top,\n      text: (el.innerText || '').trim()\n    })).filter(x => x.text);\n  };\n\n  let same = 0, lastSig = '';\n  for (let i = 1; i <= 1000 && !stopped; i++) {\n    hudText.textContent = `1단계: 첫 대화로 올라가는 중... (${i}회)`;\n    scroller.scrollTop = isRev ? -Math.max(0, scroller.scrollHeight - scroller.clientHeight - 50) : 50;\n    await sleep(60);\n    scroller.scrollTop = isRev ? -scroller.scrollHeight : 0;\n    await sleep(850);\n    const items = getItems().sort((a, b) => a.top - b.top);\n    const sig = scroller.scrollHeight + '|' + (items[0]?.text.slice(0, 40) || '');\n    if (sig === lastSig) { if (++same >= 6) break; } else { same = 0; lastSig = sig; }\n  }\n\n  const byIdx = new Map(), ordered = [], seen = new Set();\n  let ascIndex = true, checkedDir = false;\n  const collect = () => {\n    const items = getItems().sort((a, b) => a.top - b.top);\n    if (!checkedDir && items.length >= 2 && items[0].idx !== null && items[1].idx !== null) {\n      ascIndex = items[0].idx <= items[1].idx;\n      checkedDir = true;\n    }\n    for (const it of items) {\n      if (it.idx !== null && !Number.isNaN(it.idx)) {\n        if (!byIdx.has(it.idx) || it.text.length > byIdx.get(it.idx).length) byIdx.set(it.idx, it.text);\n      } else if (!seen.has(it.text)) {\n        seen.add(it.text);\n        ordered.push(it.text);\n      }\n    }\n  };\n\n  const step = Math.max(250, Math.floor(scroller.clientHeight * 0.68));\n  let endSame = 0;\n  for (let i = 1; i <= 10000 && !stopped; i++) {\n    collect();\n    const cnt = byIdx.size || ordered.length;\n    if (i % 3 === 0) hudText.textContent = `2단계: 대화 수집 중... (${cnt.toLocaleString()}개 블록)`;\n    const prevTop = scroller.scrollTop;\n    scroller.scrollTop = isRev ? Math.min(0, prevTop + step) : prevTop + step;\n    await sleep(200);\n    collect();\n    const atBottom = isRev\n      ? scroller.scrollTop >= -2\n      : (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 5);\n    if (atBottom && scroller.scrollTop === prevTop) {\n      if (++endSame >= 3) break;\n    } else {\n      endSame = 0;\n    }\n  }\n\n  const result = byIdx.size > 0\n    ? [...byIdx.keys()].sort((a, b) => ascIndex ? a - b : b - a).map(k => byIdx.get(k))\n    : ordered;\n\n  const fullText = result.join('\\n\\n────────────────────\\n\\n');\n  const a = document.createElement('a');\n  a.href = URL.createObjectURL(new Blob([fullText], { type: 'text/plain;charset=utf-8' }));\n  a.download = `melting_chat_${result.length}blocks_${new Date().toISOString().slice(0, 10)}.txt`;\n  a.click();\n\n  hudText.textContent = `✅ 완료! 총 ${result.length.toLocaleString()}개 블록 (${fullText.length.toLocaleString()}자)`;\n  stopBtn.textContent = '닫기';\n  stopBtn.style.background = '#10b981';\n  stopBtn.onclick = () => hud.remove();\n})();";

  /* ---------- Shared Archive Import / Export Helper (공용 JSON 이관) ---------- */
  function ensureGlobalArchiveContainers() {
    const st = B.getState();
    if (!st.pluginData || typeof st.pluginData !== 'object') st.pluginData = {};
    if (!Array.isArray(st.pluginData.sharedPersonas)) st.pluginData.sharedPersonas = [];
    if (!Array.isArray(st.pluginData.oocDrawer)) st.pluginData.oocDrawer = [];
    if (!Array.isArray(st.pluginData.rpQnaSets)) st.pluginData.rpQnaSets = [];
    if (!Array.isArray(st.pluginData.siteList)) st.pluginData.siteList = [];
    if (!Array.isArray(st.pluginData.sharedPersonaGroups)) {
      st.pluginData.sharedPersonaGroups = [...DEFAULT_SHARED_PERSONA_GROUPS];
    }
    if (!Array.isArray(st.pluginData.oocDrawerCats)) {
      st.pluginData.oocDrawerCats = [...DEFAULT_OOC_DRAWER_CATS];
    }
    if (!Array.isArray(st.pluginData.loreCategories)) {
      st.pluginData.loreCategories = [...DEFAULT_LORE_CATEGORIES];
    }
    if (!Array.isArray(st.pluginData.qnaCategories)) {
      st.pluginData.qnaCategories = [...DEFAULT_QNA_CATEGORIES];
    }
    if (!Array.isArray(st.pluginData.siteCategories)) {
      st.pluginData.siteCategories = [...DEFAULT_SITE_CATEGORIES];
    }
    if (!Array.isArray(st.pluginData.siteStatusTags)) {
      st.pluginData.siteStatusTags = [...DEFAULT_SITE_STATUS_TAGS];
    }
    // 기존 '공용 OOC 템플릿'에 저장돼 있던 항목이 있으면 서랍으로 자동 통합 (유실 방지)
    if (Array.isArray(st.pluginData.customOocs) && st.pluginData.customOocs.length > 0) {
      const existingIds = new Set(st.pluginData.oocDrawer.map((x) => x.id));
      const fallbackCat = st.pluginData.oocDrawerCats[0] || '미분류';
      st.pluginData.customOocs.forEach((item) => {
        if (!item || !item.text) return;
        const id = item.id || B.uid('drw');
        if (existingIds.has(id)) return;
        existingIds.add(id);
        st.pluginData.oocDrawer.push({
          id,
          category: fallbackCat,
          title: item.label || '저장한 OOC',
          note: '즉석 OOC 교정기에서 통합됨',
          text: item.text
        });
      });
      st.pluginData.customOocs = [];
    }
    // 기본 내장 항목 1회 자동 등록 (삭제 시 재생성 방지 · 클라우드 pull 충돌 방지)
    if (!st.pluginData.seededBuiltins || typeof st.pluginData.seededBuiltins !== 'object') {
      st.pluginData.seededBuiltins = {};
    }
    if (!st.pluginData.seededBuiltins.meltingBackupV1) {
      const hasAlready = st.pluginData.oocDrawer.some(
        (x) => x && (x.id === 'builtin_melting_backup_v1' || String(x.title || '').includes('멜팅 전체 대화 백업'))
      );
      if (!hasAlready) {
        const targetCat = st.pluginData.oocDrawerCats.includes('장기기억·타임라인')
          ? '장기기억·타임라인'
          : (st.pluginData.oocDrawerCats[0] || '미분류');
        st.pluginData.oocDrawer.push({
          id: 'builtin_melting_backup_v1',
          category: targetCat,
          title: '멜팅 전체 대화 백업 스크립트 (F12)',
          note: 'PC 웹 멜팅 채팅방에서 F12 → Console에 붙여넣고 Enter (100~1,000턴+ 자동 수집 · .txt 저장 · 우상단 중단·저장 지원)',
          text: BUILTIN_MELTING_BACKUP_SCRIPT
        });
      }
      st.pluginData.seededBuiltins.meltingBackupV1 = true;
    }
    return st.pluginData;
  }

  function mergeById(existingArr, incomingArr) {
    if (!Array.isArray(incomingArr)) return { arr: existingArr, added: 0, updated: 0 };
    const map = new Map(existingArr.map((item) => [item.id, item]));
    let added = 0;
    let updated = 0;
    incomingArr.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const copy = JSON.parse(JSON.stringify(item));
      if (!copy.id) copy.id = B.uid('imp');
      if (map.has(copy.id)) {
        map.set(copy.id, copy);
        updated += 1;
      } else {
        map.set(copy.id, copy);
        added += 1;
      }
    });
    return { arr: Array.from(map.values()), added, updated };
  }

  if (!window.StudioArchiveIO) {
    window.StudioArchiveIO = {
      exportArchiveJson() {
        const pd = ensureGlobalArchiveContainers();
        const payload = {
          schema: 'aengchat-studio-archive-v1',
          exportedAt: new Date().toISOString(),
          sharedPersonaGroups: pd.sharedPersonaGroups,
          oocDrawerCats: pd.oocDrawerCats,
          loreCategories: pd.loreCategories,
          qnaCategories: pd.qnaCategories,
          siteCategories: pd.siteCategories,
          siteStatusTags: pd.siteStatusTags,
          gachaGenres: Array.isArray(pd.gachaGenres) ? pd.gachaGenres : undefined,
          gachaMoods: Array.isArray(pd.gachaMoods) ? pd.gachaMoods : undefined,
          sharedPersonas: pd.sharedPersonas,
          oocDrawer: pd.oocDrawer,
          rpQnaSets: pd.rpQnaSets,
          siteList: pd.siteList,
          statusPresets: Array.isArray(pd.statusPresets) ? pd.statusPresets : [],
          cleanerRules: Array.isArray(pd.cleanerRules) ? pd.cleanerRules : [],
          cleanerSymbols: Array.isArray(pd.cleanerSymbols) ? pd.cleanerSymbols : undefined,
          imgStyle: typeof pd.imgStyle === 'string' ? pd.imgStyle : undefined,
          imgSuffix: typeof pd.imgSuffix === 'string' ? pd.imgSuffix : undefined,
          imgAutoTail: typeof pd.imgAutoTail === 'boolean' ? pd.imgAutoTail : undefined,
          pixaiStyle: typeof pd.pixaiStyle === 'string' ? pd.pixaiStyle : undefined,
          pixaiNegative: typeof pd.pixaiNegative === 'string' ? pd.pixaiNegative : undefined,
          naiStyle: typeof pd.naiStyle === 'string' ? pd.naiStyle : undefined,
          naiUc: typeof pd.naiUc === 'string' ? pd.naiUc : undefined
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateTag = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `aengchat_archive_${dateTag}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        B.showToast('공용 보관함 데이터(페르소나·서랍·질답·사이트·프리셋·규칙)를 JSON으로 백업했습니다!', 'success');
      },
      promptImportArchiveJson(onDone) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.addEventListener('change', async () => {
          const file = input.files && input.files[0];
          if (!file) return;
          try {
            const raw = await file.text();
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') {
              throw new Error('올바른 JSON 객체가 아닙니다.');
            }
            const hasAny = Array.isArray(parsed.sharedPersonas)
              || Array.isArray(parsed.oocDrawer)
              || Array.isArray(parsed.rpQnaSets)
              || Array.isArray(parsed.siteList)
              || Array.isArray(parsed.statusPresets)
              || Array.isArray(parsed.cleanerRules);
            if (!hasAny) {
              throw new Error('보관함 데이터 항목을 찾을 수 없습니다.');
            }
            const pd = ensureGlobalArchiveContainers();
            const summary = [];
            if (Array.isArray(parsed.sharedPersonaGroups)) {
              parsed.sharedPersonaGroups.forEach((g) => {
                const v = String(g || '').trim();
                if (v && v !== '전체' && v !== '미분류' && !pd.sharedPersonaGroups.includes(v)) {
                  pd.sharedPersonaGroups.push(v);
                }
              });
            }
            if (Array.isArray(parsed.oocDrawerCats)) {
              parsed.oocDrawerCats.forEach((c) => {
                const v = String(c || '').trim();
                if (v && v !== '전체' && v !== '미분류' && !pd.oocDrawerCats.includes(v)) {
                  pd.oocDrawerCats.push(v);
                }
              });
            }
            if (Array.isArray(parsed.sharedPersonas)) {
              const r = mergeById(pd.sharedPersonas, parsed.sharedPersonas);
              pd.sharedPersonas = r.arr;
              parsed.sharedPersonas.forEach((item) => {
                const v = String(item?.group || '').trim();
                if (v && v !== '전체' && v !== '미분류' && !pd.sharedPersonaGroups.includes(v)) {
                  pd.sharedPersonaGroups.push(v);
                }
              });
              summary.push(`공용 페르소나 ${r.added + r.updated}건`);
            }
            if (Array.isArray(parsed.oocDrawer)) {
              const r = mergeById(pd.oocDrawer, parsed.oocDrawer);
              pd.oocDrawer = r.arr;
              parsed.oocDrawer.forEach((item) => {
                const v = String(item?.category || '').trim();
                if (v && v !== '전체' && v !== '미분류' && !pd.oocDrawerCats.includes(v)) {
                  pd.oocDrawerCats.push(v);
                }
              });
              summary.push(`OOC 서랍 ${r.added + r.updated}건`);
            }
            const mergeCatList = (targetArr, incomingArr) => {
              if (!Array.isArray(incomingArr)) return;
              incomingArr.forEach((v) => {
                const s = String(v || '').trim();
                if (s && s !== '전체' && s !== '미분류' && !targetArr.includes(s)) targetArr.push(s);
              });
            };
            mergeCatList(pd.loreCategories, parsed.loreCategories);
            mergeCatList(pd.qnaCategories, parsed.qnaCategories);
            mergeCatList(pd.siteCategories, parsed.siteCategories);
            mergeCatList(pd.siteStatusTags, parsed.siteStatusTags);
            if (Array.isArray(parsed.gachaGenres)) { if (!Array.isArray(pd.gachaGenres)) pd.gachaGenres = []; mergeCatList(pd.gachaGenres, parsed.gachaGenres); }
            if (Array.isArray(parsed.gachaMoods)) { if (!Array.isArray(pd.gachaMoods)) pd.gachaMoods = []; mergeCatList(pd.gachaMoods, parsed.gachaMoods); }

            if (Array.isArray(parsed.rpQnaSets)) {
              const r = mergeById(pd.rpQnaSets, parsed.rpQnaSets);
              pd.rpQnaSets = r.arr;
              parsed.rpQnaSets.forEach((item) => {
                const v = String(item?.category || '').trim();
                if (v && v !== '전체' && v !== '미분류' && !pd.qnaCategories.includes(v)) pd.qnaCategories.push(v);
              });
              summary.push(`질답 세트 ${r.added + r.updated}건`);
            }
            if (Array.isArray(parsed.siteList)) {
              const r = mergeById(pd.siteList, parsed.siteList);
              pd.siteList = r.arr;
              parsed.siteList.forEach((item) => {
                const v = String(item?.category || '').trim();
                if (v && v !== '전체' && v !== '미분류' && !pd.siteCategories.includes(v)) pd.siteCategories.push(v);
              });
              summary.push(`사이트 ${r.added + r.updated}건`);
            }
            if (Array.isArray(parsed.statusPresets) && parsed.statusPresets.length > 0) {
              if (!Array.isArray(pd.statusPresets)) pd.statusPresets = [];
              const r = mergeById(pd.statusPresets, parsed.statusPresets);
              pd.statusPresets = r.arr;
              summary.push(`상태창 프리셋 ${r.added + r.updated}건`);
            }
            if (Array.isArray(parsed.cleanerRules) && parsed.cleanerRules.length > 0) {
              if (!Array.isArray(pd.cleanerRules)) pd.cleanerRules = [];
              const r = mergeById(pd.cleanerRules, parsed.cleanerRules);
              pd.cleanerRules = r.arr;
              summary.push(`클리너 규칙 ${r.added + r.updated}건`);
            }
            if (Array.isArray(parsed.cleanerSymbols)) {
              pd.cleanerSymbols = parsed.cleanerSymbols
                .filter((s) => s && typeof s.symbol === 'string' && s.symbol.trim())
                .map((s) => ({ symbol: s.symbol.trim(), enabled: Boolean(s.enabled) }));
              summary.push(`클리너 기호 ${pd.cleanerSymbols.length}개`);
            }
            if (typeof parsed.imgStyle === 'string') pd.imgStyle = parsed.imgStyle;
            if (typeof parsed.imgSuffix === 'string') pd.imgSuffix = parsed.imgSuffix;
            if (typeof parsed.imgAutoTail === 'boolean') pd.imgAutoTail = parsed.imgAutoTail;
            if (typeof parsed.pixaiStyle === 'string') pd.pixaiStyle = parsed.pixaiStyle;
            if (typeof parsed.pixaiNegative === 'string') pd.pixaiNegative = parsed.pixaiNegative;
            if (typeof parsed.naiStyle === 'string') pd.naiStyle = parsed.naiStyle;
            if (typeof parsed.naiUc === 'string') pd.naiUc = parsed.naiUc;
            B.saveState(false, 'immediate');
            window.dispatchEvent(new CustomEvent('studio-archive-updated'));
            if (typeof onDone === 'function') onDone();
            B.showToast(`가져오기 완료! (${summary.join(' · ')})`, 'success');
          } catch (err) {
            B.showToast(`가져오기 실패: ${err.message}`, 'error');
          }
        });
        input.click();
      }
    };
  }

  const DEFAULT_TURN_STATUS_ITEMS = ['summary', 'datetime', 'location'];

  /* 현재 턴 전용 상태창 16종 (멜팅 > 인용구 최적화 · () 설명 · 중첩 괄호 없음) */
  const STATUS_ITEM_GROUPS = [
    {
      group: '씬·시공간',
      items: [
        { id: 'summary', label: '📖 상황 요약', hint: '이번 턴 핵심 상황을 짧은 1문장으로 요약' },
        { id: 'datetime', label: '🕛 현재 일시', hint: 'YYYY. MM. DD. 요일 | HH:MM · 직전 흐름 이어서 표기' },
        { id: 'location', label: '📍 현재 위치', hint: '현재 장소·공간 1줄' },
        { id: 'placement', label: '👥 인물 배치', hint: '현재 공간에 있는 인물과 자리 배치 · 없는 인물은 제외' },
        { id: 'weather', label: '🌤️ 날씨·분위기', hint: '현재 날씨와 공간의 공기·분위기 짧게' }
      ]
    },
    {
      group: '캐릭터 상태',
      items: [
        { id: 'outfit', label: '👔 현재 복장', hint: '캐릭터별 현재 옷차림·차림새 간단 표기' },
        { id: 'condition', label: '🩹 현재 상태', hint: '취기·피로·비에 젖음·붉어진 귀 등 이번 씬의 일시적 물리 상태' },
        { id: 'props', label: '🎒 손·소품', hint: '지금 손에 쥐고 있거나 테이블 등 눈앞에 놓인 소품 · 없으면 생략' },
        { id: 'action', label: '👀 현재 행동', hint: '유저 제외 · 각 캐릭터가 지금 취하는 동작·시선·표정 1줄' },
        { id: 'mind', label: '💭 속마음', hint: '유저 제외 · 방금 유저의 말·행동에 대한 캐릭터별 실시간 속마음 1줄' },
        { id: 'detail', label: '🔍 숨은 디테일', hint: '유저 제외 · 본문에 다 못 담은 무의식적 습관·작은 행동 1줄' }
      ]
    },
    {
      group: '양념 (선택)',
      items: [
        { id: 'swallowed', label: '🙊 삼킨 한마디', hint: '유저 제외 · 입 밖으로 꺼내려다 끝내 삼킨 짧은 대사 1줄' },
        { id: 'phone', label: '📱 폰 알림', hint: '현장에 없는 인물이나 단톡방에서 온 짧은 메시지 1줄 · 없으면 생략' },
        { id: 'witness', label: '🍿 주변 시선', hint: '공공장소일 때만 주변 제3자의 1줄 반응 · 단둘이면 생략' },
        { id: 'viewer', label: '📺 시청자 베댓', hint: '이 장면을 드라마로 보는 익명 시청자 댓글 1줄 · 본편 개입X' },
        { id: 'aiCookie', label: '🍪 AI 한마디', hint: '이번 턴의 여운이나 위트 있는 짧은 1문장 코멘트' }
      ]
    }
  ];
  const ALL_STATUS_ITEMS = STATUS_ITEM_GROUPS.flatMap((g) => g.items);
  const VALID_STATUS_ITEM_IDS = new Set(ALL_STATUS_ITEMS.map((item) => item.id));

  const STATUS_RECIPES = {
    spacetime: ['summary', 'datetime', 'location'],
    multi: ['datetime', 'location', 'placement', 'outfit', 'action'],
    emotion: ['datetime', 'location', 'outfit', 'condition', 'mind'],
    fun: ['datetime', 'location', 'mind', 'swallowed', 'aiCookie']
  };

  /* 재검수 완료된 원클릭 OOC 프리셋 9종 (교정 3대장: 시점·캐붕·분량 완비) */
  const OOC_PRESETS = [
    {
      id: 'no-godmod',
      label: '유저 사칭 금지',
      text: '유저의 대사·행동·내면·감정을 임의로 대신 서술하지 말고, 유저의 반응과 선택은 유저 턴으로 남겨둘 것'
    },
    {
      id: 'fix-pov',
      label: '시점 교정 (3인칭 · 나→이름)',
      text: "전지적 3인칭 시점으로 서술할 것. '나'를 유저 이름으로 바꿀 것"
    },
    {
      id: 'fix-ooc-char',
      label: '캐릭터 성격·캐붕 교정',
      text: '캐릭터가 일반 AI처럼 지나치게 순종·다정해지거나 설정과 어긋나게 과장되는 캐붕을 중단하고, 제작자 원본 설정의 고유 성격·가치관·어조·행동 방식을 정확히 복구할 것(단, 지금까지 쌓인 관계 변화와 서사는 유지)'
    },
    {
      id: 'fix-length',
      label: '답변 분량·묘사 밀도 복구',
      text: '갑작스러운 요약·단답화를 중단하고, 현재 장면의 대사·행동·분위기·감정선 묘사가 살아 있는 이전 수준의 풍성한 답변 분량과 서사 밀도로 복구할 것(억지 전개 점프 금지)'
    },
    {
      id: 'keep-tone',
      label: '말투·호칭 이탈 방지',
      text: '캐릭터가 유저를 부르는 최신 호칭과 말투(존댓말·반말·어미)를 임의로 바꾸지 말고 일관되게 유지할 것(직전 턴에 어긋났다면 기존 관계·유저노트 기준으로 즉시 복구)'
    },
    {
      id: 'slow-pace',
      label: '전개 속도 조절 (천천히)',
      conflictsWith: 'scene-shift',
      text: '상황을 급하게 결론 내거나 시간을 임의로 건너뛰지 말고, 현재 장면의 호흡과 상호작용을 천천히 세밀하게 이어갈 것'
    },
    {
      id: 'no-cliche',
      label: '클리셰·반복 문구 억제',
      text: '최근 여러 턴에 걸쳐 나온 표현·비유·행동 묘사를 기계적으로 반복하지 말고 상황에 맞는 자연스럽고 새로운 묘사로 서술할 것'
    },
    {
      id: 'inner-mind',
      label: '심리·감정선 묘사 강화',
      text: '겉으로 드러나는 대사·행동뿐 아니라 캐릭터(유저 제외)의 속마음, 미세한 시선·긴장감·감정 변화를 입체적으로 묘사할 것'
    },
    {
      id: 'scene-shift',
      label: '장면 전환 (다음 상황으로)',
      conflictsWith: 'slow-pace',
      text: '현재 대화를 자연스럽게 마무리하고 다음 시간대나 장소로 장면을 부드럽게 전환할 것(단, 유저의 중요한 결정·이동은 임의로 생략하지 말 것)'
    }
  ];

  const OOC_FOOTER = '지금까지의 사건·감정선은 유지하되, 별도의 OOC 확인 답변 없이 위 규칙을 반영해 즉시 롤플레잉을 이어갈 것.';

  let activeSubTab = 'status';
  let lastOfflineText = '';
  let drawerFilterCat = '전체';
  let drawerSearchQuery = '';
  let editingDrawerId = null;
  let spFilterGroup = '전체';
  let spSearchQuery = '';
  let editingSpId = null;
  let drawerSelectMode = false;
  let drawerSortMode = false;
  const selectedDrawerIds = new Set();
  let spSelectMode = false;
  let spSortMode = false;
  const selectedSpIds = new Set();
  let rootEl = null;

  /* ---------- Scoped Styles ---------- */
  function injectStyles() {
    if (document.getElementById('tab-persona-styles')) return;
    const style = document.createElement('style');
    style.id = 'tab-persona-styles';
    style.textContent = `
      .ps-subpanel { width: 100%; }
      .ps-subtabs {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        width: 100%;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 8px 10px;
        box-shadow: var(--shadow-sm);
      }
      .ps-subtab-btn {
        border: 1px solid transparent;
        background: transparent;
        color: var(--text-sub);
        padding: 7px 13px;
        border-radius: 9px;
        font-size: 13px;
        font-weight: 700;
      }
      .ps-subtab-btn:hover { background: var(--surface-hover); color: var(--text); }
      .ps-subtab-btn.active {
        background: var(--primary-soft);
        border-color: var(--primary-border);
        color: var(--primary);
      }
      .ps-grid-2 {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 14px;
        align-items: start;
        width: 100%;
      }
      .ps-grid-2 > * { min-width: 0; }
      .ps-chip-row {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        align-items: center;
      }
      .ps-pill-check {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        border: 1px solid var(--border);
        border-radius: 999px;
        background: var(--surface-sub);
        cursor: pointer;
        font-size: 12px;
        font-weight: 600;
        user-select: none;
        transition: border-color 0.12s, background 0.12s, color 0.12s;
      }
      .ps-pill-check:hover { background: var(--surface-hover); }
      .ps-pill-check.checked {
        background: var(--primary-soft);
        border-color: var(--primary-border);
        color: var(--primary);
      }
      .ps-pill-check input { width: auto; margin: 0; accent-color: var(--primary); }
      .ps-chip-group {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 9px 11px;
        border: 1px solid var(--border);
        border-radius: 10px;
        background: var(--surface-sub);
      }
      .ps-chip-group-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .ps-chip-group-label {
        font-size: 11px;
        font-weight: 800;
        color: var(--text-muted);
        min-width: 54px;
      }
      .ps-check-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
        gap: 7px;
      }
      .ps-check-item {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 7px 10px;
        border: 1px solid var(--border);
        border-radius: 8px;
        background: var(--surface-sub);
        cursor: pointer;
        font-size: 12.5px;
        font-weight: 600;
        user-select: none;
        transition: border-color 0.12s, background 0.12s;
      }
      .ps-check-item:hover { background: var(--surface-hover); }
      .ps-check-item.checked {
        background: var(--primary-soft);
        border-color: var(--primary-border);
        color: var(--primary);
      }
      .ps-check-item input { width: auto; margin: 0; accent-color: var(--primary); }
      .ps-warn-note {
        font-size: 12px;
        font-weight: 600;
        color: var(--warn);
        background: var(--warn-soft);
        border: 1px solid var(--warn-border);
        border-radius: 8px;
        padding: 7px 10px;
        margin-bottom: 8px;
      }
      .ps-slot-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 10px;
      }
      .ps-slot-card, .ps-lore-card {
        border: 1px solid var(--border);
        border-radius: 10px;
        background: var(--surface-sub);
        padding: 11px 12px;
      }
      .ps-slot-head, .ps-lore-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 6px;
      }
      .ps-slot-body, .ps-lore-body {
        font-size: 12.5px;
        white-space: pre-wrap;
        word-break: break-word;
        color: var(--text-sub);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 8px 10px;
        line-height: 1.55;
        max-height: 180px;
        overflow-y: auto;
      }
      .ps-lore-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
        gap: 10px;
        margin-top: 12px;
      }
      .ps-lore-grid .ps-lore-card {
        display: flex;
        flex-direction: column;
      }
      .ps-lore-grid .ps-lore-card .action-row {
        margin-top: auto !important;
        padding-top: 8px;
      }
      .ps-lore-card.selectable { cursor: pointer; }
      .ps-lore-card.selected {
        border-color: var(--primary);
        background: var(--primary-soft);
        box-shadow: 0 0 0 1.5px var(--primary-border);
      }
      .ps-bulk-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 10px;
        padding: 9px 12px;
        border-radius: 10px;
        background: var(--primary-soft);
        border: 1px solid var(--primary-border);
      }
      .ps-bulk-group {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
      }
      .ps-bulk-bar select {
        width: auto;
        min-width: 115px;
        padding: 4px 8px;
        font-size: 12px;
        height: 28px;
      }
      .ps-card-chk {
        width: 16px;
        height: 16px;
        margin: 0;
        accent-color: var(--primary);
        cursor: pointer;
        flex-shrink: 0;
      }
      .ps-keywords {
        font-size: 11.5px;
        color: var(--primary);
        font-weight: 600;
        margin-bottom: 6px;
      }
      .ps-empty {
        text-align: center;
        color: var(--text-muted);
        padding: 24px 12px;
        font-size: 13px;
        border: 1px dashed var(--border-strong);
        border-radius: 10px;
      }
      .ps-cat-chip {
        display: inline-flex;
        align-items: center;
        border: 1px solid var(--border);
        border-radius: 999px;
        background: var(--surface-sub);
        overflow: hidden;
        transition: border-color 0.12s, background 0.12s;
      }
      .ps-cat-chip.active {
        background: var(--primary);
        border-color: var(--primary);
      }
      .ps-cat-chip-btn {
        border: none;
        background: transparent;
        padding: 3px 6px 3px 9px;
        font-size: 12px;
        font-weight: 700;
        color: var(--text-sub);
        border-radius: 0;
      }
      .ps-cat-chip-btn:hover { background: var(--surface-hover); }
      .ps-cat-chip.active .ps-cat-chip-btn {
        color: var(--primary-contrast, #fff);
      }
      .ps-cat-chip.active .ps-cat-chip-btn:hover { background: transparent; opacity: 0.92; }
      .ps-cat-chip-del {
        border: none;
        background: transparent;
        padding: 3px 7px 3px 3px;
        font-size: 11px;
        font-weight: 700;
        color: var(--text-muted);
        border-radius: 0;
      }
      .ps-cat-chip-del:hover { color: var(--danger); background: transparent; }
      .ps-cat-chip.active .ps-cat-chip-del {
        color: var(--primary-contrast, #fff);
        opacity: 0.85;
      }
      .ps-cat-chip.active .ps-cat-chip-del:hover { opacity: 1; color: #fecaca; }
      .ps-cat-chip-move {
        border: none;
        background: transparent;
        padding: 3px 4px;
        font-size: 10px;
        font-weight: 700;
        color: var(--text-muted);
        border-radius: 0;
      }
      .ps-cat-chip-move:hover:not(:disabled) { color: var(--primary); background: transparent; }
      .ps-cat-chip.active .ps-cat-chip-move { color: var(--primary-contrast, #fff); opacity: 0.85; }
      .ps-cat-chip.active .ps-cat-chip-move:hover:not(:disabled) { opacity: 1; }
      .ps-ooc-bar {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        align-items: center;
        padding: 8px 10px;
        margin-bottom: 8px;
        border: 1px solid var(--success-border);
        background: var(--success-soft);
        border-radius: var(--radius-sm);
      }
      .ps-check-line {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--text-sub);
        cursor: pointer;
        user-select: none;
      }
      .ps-check-line input { width: auto; margin: 0; accent-color: var(--primary); }
      .ps-cat-add {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .ps-cat-add input {
        width: 116px;
        padding: 4px 9px;
        font-size: 12px;
        border-radius: 999px;
      }
      @media (max-width: 1024px) {
        .ps-grid-2 { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ---------- Data Helpers ---------- */
  function estimateTokens(text) {
    if (!text) return 0;
    const ko = (text.match(/[가-힣]/g) || []).length;
    const rest = text.length - ko;
    return Math.ceil(ko * 1.15 + rest * 0.35);
  }

  function createDefaultStatusConfig() {
    return {
      version: 2,
      items: [...DEFAULT_TURN_STATUS_ITEMS],
      customLines: '',
      useQuote: true,
      useColon: true,
      wrapOoc: false
    };
  }

  function ensureWorkPluginData() {
    const work = B.getActiveWork();
    if (!work.pluginData || typeof work.pluginData !== 'object') {
      work.pluginData = {};
    }
    if (!work.pluginData.persona) {
      work.pluginData.persona = {
        master: '',
        targetChars: 500,
        mode: 'ko-bullet',
        output: '',
        slots: []
      };
    }
    const sb = work.pluginData.statusBuilder;
    if (!sb || typeof sb !== 'object' || sb.version !== 2 || !Array.isArray(sb.items)) {
      const legacyCustom = sb && typeof sb.customExtraBlock === 'string' ? sb.customExtraBlock.trim() : '';
      const fresh = createDefaultStatusConfig();
      if (legacyCustom) fresh.customLines = legacyCustom;
      work.pluginData.statusBuilder = fresh;
    } else {
      sb.items = sb.items.filter((id) => VALID_STATUS_ITEM_IDS.has(id));
      if (typeof sb.customLines !== 'string') sb.customLines = '';
      if (typeof sb.useQuote !== 'boolean') sb.useQuote = true;
      if (typeof sb.useColon !== 'boolean') sb.useColon = true;
      if (typeof sb.wrapOoc !== 'boolean') sb.wrapOoc = false;
    }
    if (!Array.isArray(work.pluginData.lorebook)) {
      work.pluginData.lorebook = [];
    }
    return work.pluginData;
  }

  function ensureGlobalStatusPresets() {
    const st = B.getState();
    if (!st.pluginData || typeof st.pluginData !== 'object') st.pluginData = {};
    if (!Array.isArray(st.pluginData.statusPresets)) st.pluginData.statusPresets = [];
    return st.pluginData.statusPresets;
  }

  /* ---------- Prompt Builders ---------- */
  function buildPersonaPrompt(masterText, targetChars, mode) {
    const safeMax = Math.max(120, Math.round(targetChars * 0.94));
    let styleRule = '';
    if (mode === 'en-compact') {
      styleRule = [
        '1. 출력 언어: 간결하고 자연스러운 영어(English)로 번역·압축하세요.',
        `2. 분량: 공백 포함 최대 ${targetChars}자 이내(권장 ${safeMax}자 이하)로 맞추세요.`,
        '3. 형식: AI 롤플레이 프로필에 바로 넣기 좋은 짧은 키워드/개조식 줄바꿈 구조로 작성하고 마크다운(*, **, #)과 불릿 기호를 쓰지 마세요.',
        '4. 원문에 없는 설정을 창작하지 말고 이름, 외형, 성격, 말투, 핵심 배경, 특징을 우선 보존하세요.'
      ].join('\n');
    } else if (mode === 'ko-prose') {
      styleRule = [
        '1. 출력 언어: 자연스러운 한국어 서술형 문장으로 압축하세요.',
        `2. 분량: 공백 포함 절대 ${targetChars}자를 넘기지 마세요(권장 ${safeMax}자 이하).`,
        '3. 형식: 마크다운 기호(*, **, #, -, •, 백틱)를 쓰지 말고 읽기 편한 짧은 문단으로 정리하세요.',
        '4. 원문에 없는 내용을 지어내지 말고 캐릭터/유저의 핵심 매력, 외형, 성격, 배경을 자연스럽게 녹이세요.'
      ].join('\n');
    } else {
      styleRule = [
        '1. 출력 언어: 한국어 개조식(명사형 종결, 짧은 줄바꿈)으로 압축하세요.',
        `2. 분량: 공백 포함 절대 ${targetChars}자를 넘기지 마세요(권장 ${safeMax}자 이하).`,
        '3. 형식: 마크다운·불릿 기호(*, **, #, -, •, 백틱)와 줄 끝 마침표(.)를 쓰지 마세요. (예: 외형: 흑발, 차분한 인상)',
        '4. 없는 설정을 날조하지 말고 이름·나이·외형·성격·말투·배경·취향·특징 순으로 핵심 정보만 밀도 있게 남기세요.'
      ].join('\n');
    }

    return `당신은 AI 캐릭터 챗(롤플레이) 페르소나 프로필 압축 전문가입니다.
아래 [마스터 페르소나]를 지정된 조건에 맞춰 바로 복붙할 수 있는 완성본으로 변환하세요. 인사말이나 설명 없이 결과 본문만 출력하세요.

[변환 조건]
${styleRule}

=== [마스터 페르소나] ===
${masterText.trim()}`;
  }

  function getStatusLineCount(cfg) {
    const selectedCount = (cfg.items || []).filter((id) => VALID_STATUS_ITEM_IDS.has(id)).length;
    const customCount = (cfg.customLines || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean).length;
    return selectedCount + customCount;
  }

  function buildStatusTemplate(cfg) {
    const prefix = cfg.useQuote ? '>' : '';
    const sep = cfg.useColon ? ' : ' : ' ';
    const selectedSet = new Set(cfg.items || []);
    const lines = [];

    ALL_STATUS_ITEMS.forEach((item) => {
      if (selectedSet.has(item.id)) {
        lines.push(`${prefix}[${item.label}]${sep}(${item.hint})`);
      }
    });

    (cfg.customLines || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((raw) => {
        if (prefix && !raw.startsWith('>')) {
          lines.push(`>${raw}`);
        } else {
          lines.push(raw);
        }
      });

    if (lines.length === 0) {
      return '(표시할 상태창 항목을 하나 이상 선택해 주세요)';
    }

    if (cfg.wrapOoc) {
      const header = '[OOC: 본문을 먼저 충분히 쓴 뒤 맨 아래에 아래 현재 턴 상태창을 출력하고, 괄호 안 설명은 실제 내용으로 바꿔 채울 것(설명 문구 출력X · 미해당은 생략). 확인 답 없이 즉시 진행.';
      return `${header}\n${lines.join('\n')}]`;
    }

    return lines.join('\n');
  }

  /* ---------- Extra Global Helpers ---------- */
  function ensureSharedPersonas() {
    return ensureGlobalArchiveContainers().sharedPersonas;
  }

  function ensureSharedPersonaGroups() {
    return ensureGlobalArchiveContainers().sharedPersonaGroups;
  }

  function ensureOocDrawer() {
    return ensureGlobalArchiveContainers().oocDrawer;
  }

  function ensureOocDrawerCats() {
    return ensureGlobalArchiveContainers().oocDrawerCats;
  }

  function populateCategorySelect(selectEl, cats, selectedValue = '') {
    if (!selectEl) return;
    const opts = [...cats];
    if (!opts.includes('미분류')) opts.push('미분류');
    if (selectedValue && !opts.includes(selectedValue)) opts.unshift(selectedValue);
    selectEl.innerHTML = opts.map((c) => `<option value="${B.escapeHtml(c)}">${B.escapeHtml(c)}</option>`).join('');
    selectEl.value = selectedValue && opts.includes(selectedValue) ? selectedValue : opts[0];
  }


  /* ---------- Sudden Event Gacha Helpers (기존 work.pluginData.lab 100% 호환) ---------- */
  function extractOocBlocks(text) {
    if (!text) return [];
    const src = String(text);
    const results = [];
    const startRe = /(\[|\()\s*OOC(?:\s*[:：]|\s+)/gi;
    let m;
    let cursor = 0;
    while ((m = startRe.exec(src)) !== null) {
      if (m.index < cursor) continue;
      const openCh = m[1];
      const closeCh = openCh === '[' ? ']' : ')';
      let depth = 0;
      let endIdx = -1;
      for (let i = m.index; i < src.length; i++) {
        if (src[i] === openCh) depth += 1;
        else if (src[i] === closeCh) {
          depth -= 1;
          if (depth === 0) {
            endIdx = i + 1;
            break;
          }
        }
      }
      if (endIdx !== -1) {
        const block = src.slice(m.index, endIdx).trim();
        if (block) results.push(block);
        cursor = endIdx;
        startRe.lastIndex = endIdx;
      }
    }
    return results;
  }

  function ensureGlobalGachaCats() {
    const st = B.getState();
    if (!st.pluginData || typeof st.pluginData !== 'object') st.pluginData = {};
    if (!Array.isArray(st.pluginData.gachaGenres) || st.pluginData.gachaGenres.length === 0) {
      st.pluginData.gachaGenres = [...DEFAULT_GACHA_GENRES];
    }
    if (!Array.isArray(st.pluginData.gachaMoods)) {
      st.pluginData.gachaMoods = [...DEFAULT_GACHA_MOODS];
    }
    return st.pluginData;
  }

  function normalizeGachaMood(val) {
    const legacyMap = {
      '잔잔·설렘': '설렘·밀착',
      '아찔·밀착': '설렘·밀착',
      '유쾌·티키타카': '일상·코미디',
      '긴장·갈등': '오해·갈등',
      '반전·충격': '반전·스릴'
    };
    const mapped = legacyMap[val] || val;
    const moods = ensureGlobalGachaCats().gachaMoods;
    if (mapped === '전체 랜덤' || moods.includes(mapped)) return mapped;
    return moods[0] || '전체 랜덤';
  }

  function ensureWorkGachaData(work = B.getActiveWork()) {
    if (!work.pluginData || typeof work.pluginData !== 'object') work.pluginData = {};
    if (!work.pluginData.lab || typeof work.pluginData.lab !== 'object') {
      work.pluginData.lab = {};
    }
    const lab = work.pluginData.lab;
    if (typeof lab.genre !== 'string' || !lab.genre) lab.genre = '로맨스';
    lab.mood = normalizeGachaMood(lab.mood || '설렘·밀착');
    if (typeof lab.gachaOutput !== 'string') lab.gachaOutput = '';
    if (!Array.isArray(lab.savedEvents)) lab.savedEvents = [];
    return lab;
  }

  function buildGachaPrompt({ genre, mood, keyword, useNote, currentNote }) {
    const noteBlock = useNote && currentNote.trim()
      ? `\n\n=== [현재 작품 유저노트 (관계·상황 참고)] ===\n${currentNote.trim()}`
      : '';
    const kwBlock = keyword.trim() ? `\n추가 반영 키워드/요소: ${keyword.trim()}` : '';
    const moodText = mood === '전체 랜덤' ? '장르에 어울리는 다채로운 분위기 (설렘·긴장·코미디 골고루)' : mood;

    return `당신은 장편 AI 캐릭터 롤플레이의 전개 막힘을 뚫어주는 시나리오 디렉터입니다.
아래 조건에 맞춰 대화를 흥미롭게 흔들어줄 **돌발 이벤트 3가지**를 제안하세요. (뻔한 교통사고·기억상실 같은 클리셰 금지, 캐릭터의 감정선과 관계가 살아나는 구체적 상황 위주)

[조건]
장르: ${genre}
분위기 필터: ${moodText}${kwBlock}

[출력 형식 - 정확히 아래 형태로만 출력]
[이벤트 1] 한 줄 제목
상황: 사건 내용과 캐릭터의 예상 반응 (2줄 이내)
OOC: [OOC: 다음 턴부터 자연스럽게 (여기에 바로 복붙할 수 있는 구체적 상황 투입 지시문 작성). ${GACHA_OOC_FOOTER}]

[이벤트 2] 한 줄 제목
상황: ...
OOC: [OOC: ... ${GACHA_OOC_FOOTER}]

[이벤트 3] 한 줄 제목
상황: ...
OOC: [OOC: ... ${GACHA_OOC_FOOTER}]${noteBlock}`;
  }

  /* ---------- Rendering ---------- */
  function renderSkeleton(panelEl) {
    rootEl = panelEl;
    panelEl.innerHTML = `
      <!-- Sub-navigation (6개 탭: 상태창 -> 즉석OOC -> 서랍 -> 돌발이벤트 -> 공용페르소나 -> 작품변환) -->
      <div class="ps-subtabs">
        <button type="button" class="ps-subtab-btn active" data-ps-subtab="status">📊 상태창</button>
        <button type="button" class="ps-subtab-btn" data-ps-subtab="ooc">🚑 즉석 OOC</button>
        <button type="button" class="ps-subtab-btn" data-ps-subtab="drawer">🧰 프롬프트·양식 서랍</button>
        <button type="button" class="ps-subtab-btn" data-ps-subtab="gacha">🎲 돌발 이벤트 뽑기</button>
        <button type="button" class="ps-subtab-btn" data-ps-subtab="shared">🪪 공용 페르소나</button>
        <button type="button" class="ps-subtab-btn" data-ps-subtab="persona">✂️ 작품별 변환</button>
      </div>

      <!-- Sub-tab 1 (Default): Current-Turn Status Bar Builder (멜팅 > 인용구 최적화) -->
      <div id="psPanel-status" class="ps-subpanel">
        <div class="ps-grid-2">
          <!-- Left: Status Options -->
          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">STATUS</span>
                <div>
                  <h2 class="step-title">현재 턴 상태창 조립기</h2>
                  <p class="step-desc">유저노트와 겹치지 않는 현재 턴 전용 항목만 모아 멜팅(&gt;) 양식으로 가볍게 조립합니다.</p>
                </div>
              </div>
            </div>

            <div class="field-group">
              <div class="ps-chip-row">
                <span style="font-size:12px;font-weight:700;color:var(--text-muted);">빠른 조합:</span>
                <button type="button" class="btn-xs btn-soft" data-ps-st-recipe="spacetime">🕰️ 초경량 시공간</button>
                <button type="button" class="btn-xs btn-soft" data-ps-st-recipe="multi">👥 다인챗 씬 고정</button>
                <button type="button" class="btn-xs btn-soft" data-ps-st-recipe="emotion">💭 감정·디테일</button>
                <button type="button" class="btn-xs btn-soft" data-ps-st-recipe="fun">🍿 꿀잼 양념</button>
              </div>
            </div>

            <div class="field-group">
              <div class="field-header">
                <span class="field-label">📋 현재 턴 항목 선택 (4~5줄 이내 권장)</span>
                <button id="psClearStatusItemsBtn" type="button" class="btn-xs">전체 해제</button>
              </div>
              <div id="psStatusItemsBox" class="ps-chip-group"></div>
            </div>

            <div class="field-group">
              <div class="field-header">
                <span class="field-label">✏️ 자유 항목 직접 추가 (선택 · 줄바꿈으로 여러 줄)</span>
              </div>
              <textarea id="psStatusCustomLinesInput" rows="2" placeholder="예: [🚗 이동 수단] : (현재 탑승 중인 차량·좌석 배치)"></textarea>
            </div>

            <div class="field-group">
              <div class="field-header">
                <span class="field-label">⚙️ 출력 형식 옵션</span>
              </div>
              <div class="ps-chip-row">
                <label class="ps-pill-check" id="psStatusQuoteLabel" title="멜팅 채팅창 인용구 스타일 (줄 맨 앞에 > 자동 부착)">
                  <input id="psStatusQuoteChk" type="checkbox" checked />
                  <span>&gt; 멜팅 인용구</span>
                </label>
                <label class="ps-pill-check" id="psStatusColonLabel" title="라벨과 설명 사이에 ' : ' 콜론 넣기">
                  <input id="psStatusColonChk" type="checkbox" checked />
                  <span>: 콜론 포함</span>
                </label>
                <label class="ps-pill-check" id="psStatusWrapOocLabel" title="2~3턴쯤 AI에게 첫 상태창을 대신 뽑게 할 때만 켜는 1줄 OOC 안내">
                  <input id="psStatusWrapOocChk" type="checkbox" />
                  <span>💬 첫 투입 OOC 1줄</span>
                </label>
              </div>
              <div class="form-help">기본(OOC 꺼짐)은 2~3턴쯤 AI 직전 답변 수정으로 심을 때, 괄호 <code>(설명)</code> 자리에 현재 장면 내용을 직접 채워 쓰는 용도입니다.</div>
            </div>
          </section>

          <!-- Right: Live Status Preview & Saved Presets -->
          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">PREVIEW</span>
                <div>
                  <h2 class="step-title">완성된 상태창 양식 &amp; 프리셋</h2>
                  <p class="step-desc">체크한 항목이 실시간으로 조합됩니다. 자주 쓰는 조합은 프리셋으로 저장해 두세요.</p>
                </div>
              </div>
            </div>

            <div class="field-group">
              <div class="field-header">
                <div class="field-label">
                  <span id="psStatusOutTitle">완성된 현재 턴 상태창</span>
                  <span id="psStatusBlockBadge" class="badge ok">0줄</span>
                </div>
                <div class="ps-chip-row">
                  <button type="button" class="btn-xs" data-expand-target="psStatusOutput">↕️ 넓게 보기</button>
                  <button id="psRebuildStatusBtn" type="button" class="btn-xs">🔄 자동 재생성</button>
                </div>
              </div>
              <div id="psStatusWarnBox" class="ps-warn-note hidden"></div>
              <textarea id="psStatusOutput" rows="10"></textarea>
            </div>

            <div class="action-row">
              <button id="psCopyStatusBtn" type="button" class="btn-success grow">📋 상태창 양식 복사</button>
              <button id="psSendStatusToMemoBtn" type="button" class="btn-soft btn-sm">📝 작품 메모장에 추가</button>
            </div>

            <hr style="border:none;border-top:1px solid var(--border);margin:16px 0 12px;" />
            <div class="field-header">
              <span class="field-label">⭐ 내 상태창 조합 프리셋 (전 작품 공용 · 동기화)</span>
            </div>
            <div class="inline-input-row" style="margin-bottom:8px;">
              <input id="psStatusPresetNameInput" type="text" placeholder="프리셋 이름 (예: 멜팅 다인챗 5줄, 초경량 시공간)" style="padding:7px 10px;font-size:13px;" />
              <button id="psSaveStatusPresetBtn" type="button" class="btn-soft btn-sm">⭐ 조합 저장</button>
            </div>
            <div id="psStatusPresetList" class="ps-slot-list"></div>
          </section>
        </div>
      </div>

      <!-- Sub-tab 2: Instant OOC Quick-Fix Assembler (PC: Left Checks / Right Output & Save to Drawer) -->
      <div id="psPanel-ooc" class="ps-subpanel hidden">
        <div class="ps-grid-2">
          <!-- Left: Checkboxes & Custom Request -->
          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">QUICK FIX</span>
                <div>
                  <h2 class="step-title">🚑 즉석 OOC 교정기</h2>
                  <p class="step-desc">방금 턴의 시점·캐붕·분량 이탈을 체크해 즉석 조립합니다. 모바일에서도 스크롤 없이 바로 꺼내 쓰세요.</p>
                </div>
              </div>
            </div>

            <div class="field-group">
              <div class="field-header"><span class="field-label">자주 쓰는 즉석 교정 · 연출 블록</span></div>
              <div id="psOocCheckGrid" class="ps-check-grid"></div>
            </div>

            <div class="field-group">
              <div class="field-header"><span class="field-label">직접 덧붙일 요청 (선택)</span></div>
              <input id="psOocCustomLine" type="text" placeholder="예: 다음 턴에는 비가 갑자기 쏟아지는 상황으로 이어줘" />
            </div>
          </section>

          <!-- Right: Assembled Preview & Save to Drawer -->
          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">OUTPUT</span>
                <h2 class="step-title">조립된 OOC &amp; 서랍 저장</h2>
              </div>
              <div class="ps-chip-row">
                <button type="button" class="btn-xs" data-expand-target="psOocOutput">↕️ 넓게 보기</button>
                <button id="psClearOocBtn" type="button" class="btn-xs">선택 해제</button>
              </div>
            </div>

            <div class="field-group">
              <textarea id="psOocOutput" rows="9" placeholder="왼쪽 항목을 체크하거나 직접 요청을 입력하면 [OOC: ...] 형식으로 자동 조립됩니다."></textarea>
            </div>

            <div class="action-row">
              <button id="psCopyOocBtn" type="button" class="btn-success grow">📋 즉석 OOC 복사</button>
            </div>

            <hr style="border:none;border-top:1px solid var(--border);margin:16px 0 12px;" />

            <div class="field-group">
              <div class="field-header">
                <span class="field-label">🧰 프롬프트·양식 서랍으로 바로 저장</span>
                <button id="psGoDrawerBtn" type="button" class="btn-xs">서랍 열기 →</button>
              </div>
              <div class="inline-input-row" style="margin-bottom:8px;">
                <select id="psOocSaveCatSelect" style="max-width:165px;padding:7px 10px;font-size:13px;"></select>
                <input id="psOocSaveTitleInput" type="text" placeholder="제목 (선택 · 비우면 체크 항목으로 자동 생성)" style="padding:7px 10px;font-size:13px;" />
              </div>
              <button id="psSaveOocToDrawerBtn" type="button" class="btn-soft btn-sm" style="width:100%;">⭐ 서랍으로 저장</button>
              <div class="form-help">저장한 조합은 [🧰 프롬프트·양식 서랍]에 통합 보관되며 모든 작품에서 공용으로 꺼내 쓸 수 있습니다.</div>
            </div>
          </section>
        </div>
      </div>

      <!-- Sub-tab 2: OOC & Prompt Drawer -->
      <div id="psPanel-drawer" class="ps-subpanel hidden">
        <section class="card">
          <div class="step-head">
            <div class="step-head-left">
              <span class="step-tag">DRAWER</span>
              <div>
                <h2 class="step-title">프롬프트 · 양식 서랍</h2>
                <p class="step-desc">완성형 양식(스킵 보고서·장기기억·제작자 프롬프트)과 즉석 OOC 교정기에서 저장한 조합을 한곳에 보관합니다. (전 작품 공용)</p>
              </div>
            </div>
            <div class="step-head-right">
              <button id="psToggleDrawerSortBtn" type="button" class="btn-sm">↕️ 순서</button>
              <button id="psToggleDrawerSelectBtn" type="button" class="btn-sm">☑️ 일괄 선택</button>
              <button id="psToggleDrawerFormBtn" type="button" class="btn-primary btn-sm">+ 새 프롬프트 추가</button>
              <button id="psExportArchiveBtn1" type="button" class="btn-sm">📤 보관함 백업</button>
              <button id="psImportArchiveBtn1" type="button" class="btn-sm">📥 보관함 불러오기</button>
            </div>
          </div>

          <div id="psDrawerFormBox" class="hidden" style="padding:14px;margin-bottom:14px;border:1px solid var(--primary-border);border-radius:11px;background:var(--surface-sub);">
            <div class="field-header" style="margin-bottom:10px;">
              <span id="psDrawerFormTitle" class="field-label">➕ 새 OOC·프롬프트 등록</span>
              <button id="psCancelDrawerFormBtn" type="button" class="btn-xs">닫기</button>
            </div>
            <div class="studio-form-grid-3">
              <select id="psDrawerCatInput"></select>
              <input id="psDrawerTitleInput" type="text" placeholder="제목 (예: 요약 방지, 장면 스킵 보고서)" />
              <input id="psDrawerNoteInput" type="text" placeholder="짧은 메모 / 사용 시점 (선택)" />
            </div>
            <textarea id="psDrawerTextInput" rows="5" placeholder="바로 복사해 쓸 OOC 명령어나 프롬프트 본문을 입력하세요."></textarea>
            <div class="action-row" style="margin-top:8px;">
              <div style="flex:1;"></div>
              <button id="psSaveDrawerBtn" type="button" class="btn-primary btn-sm">💾 서랍에 저장</button>
            </div>
          </div>

          <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;flex:1;min-width:220px;">
              <div id="psDrawerFilterBar" class="ps-chip-row"></div>
              <div class="ps-cat-add">
                <input id="psDrawerNewCatInput" type="text" placeholder="카테고리 추가" maxlength="20" />
                <button id="psDrawerAddCatBtn" type="button" class="btn-xs btn-soft">+ 추가</button>
              </div>
            </div>
            <input id="psDrawerSearchInput" type="text" class="studio-search-input" placeholder="🔍 제목, 메모, 본문 검색..." />
          </div>

          <!-- Drawer Sort Banner -->
          <div id="psDrawerSortBanner" class="grid-sort-banner hidden">
            <span>⋮⋮ 드래그·▲▼로 서랍 항목 순서 변경 / 카테고리 ◀▶로 순서 변경</span>
            <button id="psExitDrawerSortBtn" type="button" class="btn-xs btn-primary">완료</button>
          </div>

          <!-- Drawer Bulk Action Bar -->
          <div id="psDrawerBulkBar" class="ps-bulk-bar hidden">
            <div class="ps-bulk-group">
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;cursor:pointer;user-select:none;">
                <input id="psDrawerSelectAllChk" type="checkbox" class="ps-card-chk" />
                <span>현재 목록 전체 선택</span>
              </label>
              <span id="psDrawerSelectedBadge" class="badge ok">0개 선택</span>
            </div>
            <div class="ps-bulk-group">
              <select id="psDrawerBulkCatSelect" title="이동할 카테고리"></select>
              <button id="psDrawerBulkMoveBtn" type="button" class="btn-xs btn-primary">카테고리 이동</button>
              <button id="psDrawerBulkCopyBtn" type="button" class="btn-xs btn-success">📋 선택 본문 복사</button>
              <button id="psDrawerBulkDeleteBtn" type="button" class="btn-xs btn-danger-soft">🗑️ 선택 삭제</button>
            </div>
          </div>

          <div id="psDrawerGrid" class="ps-lore-grid"></div>
        </section>
      </div>

      <!-- Sub-tab 4: Sudden Event Gacha (덕질공방에서 세팅실로 이관 · 서랍 다음 배치) -->
      <div id="psPanel-gacha" class="ps-subpanel hidden">
        <div class="ps-grid-2">
          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">GACHA</span>
                <div>
                  <h2 class="step-title">돌발 이벤트 생성기</h2>
                  <p class="step-desc">원하는 분위기 필터를 골라 바로 투입할 사건과 OOC 지시문을 뽑아줍니다.</p>
                </div>
              </div>
            </div>

            <div class="field-group">
              <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:6px;">장르 (클릭 선택 · 커스텀 추가/삭제 가능)</label>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <div id="psGenreChipRow" class="ps-chip-row"></div>
                <div class="ps-cat-add">
                  <input id="psNewGenreInput" type="text" placeholder="장르 추가" maxlength="20" />
                  <button id="psAddGenreBtn" type="button" class="btn-xs btn-soft">+ 추가</button>
                </div>
              </div>
            </div>

            <div class="field-group">
              <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:6px;">분위기 필터 칩 (오프라인 랜덤 · API 생성 모두 반영)</label>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <div id="psMoodChipRow" class="ps-chip-row"></div>
                <div class="ps-cat-add">
                  <input id="psNewMoodInput" type="text" placeholder="분위기 추가" maxlength="20" />
                  <button id="psAddMoodBtn" type="button" class="btn-xs btn-soft">+ 추가</button>
                </div>
              </div>
            </div>

            <div class="field-group">
              <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:5px;">추가 키워드 / 원하는 요소 (AI 생성용 · 선택)</label>
              <input id="psKeywordInput" type="text" placeholder="예: 비 오는 밤, 질투 유발, 과거 비밀 단서, 단둘이 갇힘" />
            </div>

            <div class="field-group">
              <label class="ps-check-line">
                <input id="psUseNoteChk" type="checkbox" checked />
                <span>현재 작품의 유저노트(STEP 2) 관계·상황 자동 반영</span>
              </label>
              <div id="psNoteStatusHint" class="form-help"></div>
            </div>

            <div class="action-row">
              <button id="psOfflineRollBtn" type="button" class="btn-soft grow">🎲 오프라인 랜덤 뽑기</button>
              <button id="psAiRollBtn" type="button" class="btn-primary grow">
                <span id="psGachaSpinner" class="spinner hidden"></span>
                <span>✨ API 맞춤 이벤트 3종</span>
              </button>
            </div>
            <div class="action-row" style="margin-top:8px;">
              <button id="psCopyGachaPromptBtn" type="button" class="btn-sm btn-soft" title="API 없이 외부 웹 AI에 붙여넣을 돌발 이벤트 생성 프롬프트 복사">📋 수동 생성 프롬프트 복사</button>
            </div>
          </section>

          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">RESULT</span>
                <h2 class="step-title">뽑힌 이벤트 &amp; 보관함</h2>
              </div>
              <div class="ps-chip-row">
                <button type="button" class="btn-xs" data-expand-target="psGachaOutput">↕️ 넓게 보기</button>
                <button id="psCopyOocOnlyBtn" type="button" class="btn-xs btn-success" title="채팅창에 바로 붙여넣을 [OOC: ...] 부분만 복사">📋 OOC만 복사</button>
                <button id="psCopyGachaOutBtn" type="button" class="btn-xs">📋 전체 복사</button>
                <button id="psSaveEventBtn" type="button" class="btn-xs btn-soft">⭐ 보관함 저장</button>
              </div>
            </div>

            <div id="psOocQuickBar" class="ps-ooc-bar hidden"></div>

            <textarea id="psGachaOutput" rows="10" placeholder="왼쪽에서 분위기 칩을 고르고 뽑거나, 외부 웹 AI에서 받은 이벤트 3종 답변을 그대로 붙여넣어 보세요.&#10;[OOC: ...] 블록이 여러 개면 상단에 [이벤트 1·2·3 OOC 복사] 버튼이 자동으로 생성됩니다."></textarea>

            <hr style="border:none;border-top:1px solid var(--border);margin:14px 0 10px;" />

            <div class="field-header">
              <span class="field-label">⭐ 이 작품에 찜해둔 전개 아이디어</span>
              <span id="psSavedEventsCount" style="font-size:12px;color:var(--text-muted);">0개</span>
            </div>
            <div id="psSavedEventsList" class="ps-slot-list"></div>
          </section>
        </div>
      </div>

      <!-- Sub-tab 5: Shared Personas -->
      <div id="psPanel-shared" class="ps-subpanel hidden">
        <section class="card">
          <div class="step-head">
            <div class="step-head-left">
              <span class="step-tag">SHARED</span>
              <div>
                <h2 class="step-title">공용 페르소나 보관함</h2>
                <p class="step-desc">사이트별 원본 유지(⭕/❌)·출력량·컨셉별 기본 페르소나를 보관하고, 원클릭 복사하거나 작품별 변환기로 바로 보냅니다.</p>
              </div>
            </div>
            <div class="step-head-right">
              <button id="psToggleSpSortBtn" type="button" class="btn-sm">↕️ 순서</button>
              <button id="psToggleSpSelectBtn" type="button" class="btn-sm">☑️ 일괄 선택</button>
              <button id="psToggleSpFormBtn" type="button" class="btn-primary btn-sm">+ 새 공용 페르소나 추가</button>
              <button id="psExportArchiveBtn2" type="button" class="btn-sm">📤 보관함 백업</button>
              <button id="psImportArchiveBtn2" type="button" class="btn-sm">📥 보관함 불러오기</button>
            </div>
          </div>

          <div id="psSpFormBox" class="hidden" style="padding:14px;margin-bottom:14px;border:1px solid var(--primary-border);border-radius:11px;background:var(--surface-sub);">
            <div class="field-header" style="margin-bottom:10px;">
              <span id="psSpFormTitle" class="field-label">➕ 새 공용 페르소나 등록</span>
              <button id="psCancelSpFormBtn" type="button" class="btn-xs">닫기</button>
            </div>
            <div class="studio-form-grid-3">
              <select id="psSpGroupInput"></select>
              <input id="psSpTitleInput" type="text" placeholder="이름 (예: 원본유지 ⭕ · 출력량 ❌)" />
              <input id="psSpNoteInput" type="text" placeholder="용도/참고 메모 (선택)" />
            </div>
            <textarea id="psSpTextInput" rows="7" placeholder="페르소나 본문 또는 초기 투입용 설정을 입력하세요."></textarea>
            <div class="action-row" style="margin-top:8px;">
              <div style="flex:1;"></div>
              <button id="psSaveSpBtn" type="button" class="btn-primary btn-sm">💾 보관함에 저장</button>
            </div>
          </div>

          <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;flex:1;min-width:220px;">
              <div id="psSpFilterBar" class="ps-chip-row"></div>
              <div class="ps-cat-add">
                <input id="psSpNewGroupInput" type="text" placeholder="카테고리 추가" maxlength="20" />
                <button id="psSpAddGroupBtn" type="button" class="btn-xs btn-soft">+ 추가</button>
              </div>
            </div>
            <input id="psSpSearchInput" type="text" class="studio-search-input" placeholder="🔍 페르소나 제목, 내용 검색..." />
          </div>

          <!-- Shared Persona Sort Banner -->
          <div id="psSpSortBanner" class="grid-sort-banner hidden">
            <span>⋮⋮ 드래그·▲▼로 공용 페르소나 순서 변경 / 카테고리 ◀▶로 순서 변경</span>
            <button id="psExitSpSortBtn" type="button" class="btn-xs btn-primary">완료</button>
          </div>

          <!-- Shared Persona Bulk Action Bar -->
          <div id="psSpBulkBar" class="ps-bulk-bar hidden">
            <div class="ps-bulk-group">
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;cursor:pointer;user-select:none;">
                <input id="psSpSelectAllChk" type="checkbox" class="ps-card-chk" />
                <span>현재 목록 전체 선택</span>
              </label>
              <span id="psSpSelectedBadge" class="badge ok">0개 선택</span>
            </div>
            <div class="ps-bulk-group">
              <select id="psSpBulkCatSelect" title="이동할 카테고리"></select>
              <button id="psSpBulkMoveBtn" type="button" class="btn-xs btn-primary">카테고리 이동</button>
              <button id="psSpBulkDeleteBtn" type="button" class="btn-xs btn-danger-soft">🗑️ 선택 삭제</button>
            </div>
          </div>

          <div id="psSpGrid" class="ps-lore-grid"></div>
        </section>
      </div>

      <!-- Sub-tab 4: Work-specific Persona Converter -->
      <div id="psPanel-persona" class="ps-subpanel hidden">
        <div class="ps-grid-2">
          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">MASTER</span>
                <div>
                  <h2 class="step-title">작품별 마스터 페르소나</h2>
                  <p class="step-desc">공용 페르소나를 불러오거나 직접 적은 뒤, 플랫폼 글자 수 제한에 맞춰 원클릭 변환합니다.</p>
                </div>
              </div>
              <div class="ps-chip-row"><button type="button" class="btn-xs" data-expand-target="psMasterInput">↕️ 넓게 보기</button><span id="psMasterCountBadge" class="badge">0자</span></div>
            </div>

            <textarea id="psMasterInput" rows="12" placeholder="이름, 나이, 외형, 성격, 말투, 배경, 습관, 캐릭터와의 초기 관계 등 상세 페르소나를 자유롭게 적어두세요. (작품별로 자동 저장 &amp; 동기화됩니다)"></textarea>

            <div class="field-group" style="margin-top:12px;">
              <div class="field-header">
                <span class="field-label">🎯 변환 목표 &amp; 스타일</span>
              </div>
              <div class="ps-chip-row" style="margin-bottom:8px;">
                <button type="button" class="btn-xs btn-soft" data-ps-preset="300|ko-bullet">300자 핵심</button>
                <button type="button" class="btn-xs btn-soft" data-ps-preset="500|ko-bullet">500자 표준</button>
                <button type="button" class="btn-xs btn-soft" data-ps-preset="1000|ko-bullet">1000자 상세</button>
                <button type="button" class="btn-xs btn-soft" data-ps-preset="600|en-compact">영문 토큰절약</button>
              </div>
              <div class="inline-input-row">
                <input id="psTargetChars" type="number" min="150" max="5000" step="50" value="500" style="max-width:110px;font-weight:700;" />
                <span style="font-size:13px;font-weight:700;color:var(--text-sub);">자</span>
                <select id="psConvertMode">
                  <option value="ko-bullet">한국어 개조식 (기호 최소화)</option>
                  <option value="ko-prose">한국어 자연 서술형</option>
                  <option value="en-compact">영어 압축본 (토큰 절약용)</option>
                </select>
              </div>
            </div>

            <div class="action-row">
              <button id="psRunConvertBtn" type="button" class="btn-primary grow">
                <span id="psConvertSpinner" class="spinner hidden"></span>
                <span>✨ API 페르소나 변환</span>
              </button>
              <button id="psCopyManualPromptBtn" type="button" class="btn-soft" title="API 없이 외부 웹 AI에 붙여넣을 페르소나 변환 프롬프트 복사">📋 수동 변환 프롬프트 복사</button>
            </div>
          </section>

          <section class="card">
            <div class="step-head">
              <div class="step-head-left">
                <span class="step-tag">OUTPUT</span>
                <h2 class="step-title">변환 결과 &amp; 저장 슬롯</h2>
              </div>
              <div class="ps-chip-row">
                <button type="button" class="btn-xs" data-expand-target="psOutputInput">↕️ 넓게 보기</button>
                <span id="psOutputCountBadge" class="badge">0 / 500자</span>
                <span id="psOutputTokenBadge" class="badge">~0 tok</span>
              </div>
            </div>

            <textarea id="psOutputInput" rows="10" placeholder="API 변환 결과 또는 외부 웹 AI에서 받은 페르소나를 여기에 붙여넣으세요.&#10;글자 수·토큰 자동 계산, [🧹 기호 세탁], [💾 슬롯 저장]을 바로 활용할 수 있습니다."></textarea>

            <div class="action-row">
              <button id="psCopyOutputBtn" type="button" class="btn-success grow">📋 변환본 복사</button>
              <button id="psCleanOutputBtn" type="button" class="btn-sm">🧹 기호 세탁</button>
              <button id="psSaveSlotBtn" type="button" class="btn-soft btn-sm">💾 슬롯 저장</button>
            </div>

            <hr style="border:none;border-top:1px solid var(--border);margin:14px 0 10px;" />

            <div class="field-header">
              <span class="field-label">🗂️ 이 작품의 저장된 페르소나 버전</span>
              <span id="psSlotCountHint" style="font-size:12px;color:var(--text-muted);">0개</span>
            </div>
            <div id="psSlotList" class="ps-slot-list"></div>
          </section>
        </div>
      </div>
    `;
  }

  function renderPersonaSection() {
    const pd = ensureWorkPluginData().persona;
    rootEl.querySelector('#psMasterInput').value = pd.master || '';
    rootEl.querySelector('#psTargetChars').value = pd.targetChars || 500;
    rootEl.querySelector('#psConvertMode').value = pd.mode || 'ko-bullet';
    rootEl.querySelector('#psOutputInput').value = pd.output || '';
    updatePersonaBadges();
    renderPersonaSlots();
  }

  function updatePersonaBadges() {
    const pd = ensureWorkPluginData().persona;
    const masterLen = (rootEl.querySelector('#psMasterInput').value || '').length;
    const outText = rootEl.querySelector('#psOutputInput').value || '';
    const target = Math.max(150, parseInt(rootEl.querySelector('#psTargetChars').value, 10) || 500);

    rootEl.querySelector('#psMasterCountBadge').textContent = `${masterLen.toLocaleString()}자`;
    const outBadge = rootEl.querySelector('#psOutputCountBadge');
    outBadge.textContent = `${outText.length.toLocaleString()} / ${target.toLocaleString()}자`;
    outBadge.className = outText.length === 0 ? 'badge' : outText.length > target ? 'badge danger' : 'badge ok';
    rootEl.querySelector('#psOutputTokenBadge').textContent = `~${estimateTokens(outText).toLocaleString()} tok`;
    pd.targetChars = target;
  }

  function renderPersonaSlots() {
    const pd = ensureWorkPluginData().persona;
    const listEl = rootEl.querySelector('#psSlotList');
    const slots = pd.slots || [];
    rootEl.querySelector('#psSlotCountHint').textContent = `${slots.length}개`;

    if (slots.length === 0) {
      listEl.innerHTML = '<div class="ps-empty">아직 저장된 페르소나 버전이 없습니다.<br>변환 결과를 [💾 슬롯 저장]으로 플랫폼별로 보관해 보세요.</div>';
      return;
    }

    listEl.innerHTML = slots.map((slot) => `
      <div class="ps-slot-card">
        <div class="ps-slot-head">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="font-size:13px;">${B.escapeHtml(slot.label)}</strong>
            <span class="badge">${slot.text.length.toLocaleString()}자</span>
          </div>
          <div style="display:flex;gap:4px;">
            <button type="button" class="btn-xs btn-soft" data-ps-slot-action="copy" data-slot-id="${slot.id}">📋 복사</button>
            <button type="button" class="btn-xs" data-ps-slot-action="load" data-slot-id="${slot.id}">편집창으로</button>
            <button type="button" class="btn-xs btn-danger-soft" data-ps-slot-action="delete" data-slot-id="${slot.id}">삭제</button>
          </div>
        </div>
        <div class="ps-slot-body">${B.escapeHtml(slot.text)}</div>
      </div>
    `).join('');
  }

  function updateStatusDiagnostics(cfg) {
    const count = getStatusLineCount(cfg);
    const titleEl = rootEl.querySelector('#psStatusOutTitle');
    if (titleEl) {
      titleEl.textContent = cfg.wrapOoc ? '완성된 현재 턴 상태창 (첫 투입 OOC)' : '완성된 현재 턴 상태창 (직접 수정용)';
    }
    const badge = rootEl.querySelector('#psStatusBlockBadge');
    if (badge) {
      if (count === 0) {
        badge.className = 'badge';
        badge.textContent = '0줄';
      } else if (count >= 6) {
        badge.className = 'badge warn';
        badge.textContent = `⚠️ ${count}줄 (다소 많음)`;
      } else {
        badge.className = 'badge ok';
        badge.textContent = `✅ ${count}줄 (적정)`;
      }
    }
    const warnBox = rootEl.querySelector('#psStatusWarnBox');
    if (warnBox) {
      if (count >= 6) {
        warnBox.textContent = `💡 현재 ${count}줄이 켜져 있어요. 멜팅에서 본문 분량을 지키며 안정적으로 유지하려면 4~5줄 이하가 가장 좋습니다.`;
        warnBox.classList.remove('hidden');
      } else {
        warnBox.classList.add('hidden');
      }
    }
  }

  function renderStatusAndOocSection() {
    const cfg = ensureWorkPluginData().statusBuilder;
    const selectedSet = new Set(cfg.items || []);

    rootEl.querySelector('#psStatusItemsBox').innerHTML = STATUS_ITEM_GROUPS.map((g) => `
      <div class="ps-chip-group-row">
        <span class="ps-chip-group-label">${B.escapeHtml(g.group)}</span>
        ${g.items.map((item) => {
          const checked = selectedSet.has(item.id);
          return `
            <label class="ps-pill-check ${checked ? 'checked' : ''}" title="설명: ${B.escapeHtml(item.hint)}">
              <input type="checkbox" data-ps-st-item="${item.id}" ${checked ? 'checked' : ''} />
              <span>${B.escapeHtml(item.label)}</span>
            </label>
          `;
        }).join('')}
      </div>
    `).join('');

    rootEl.querySelector('#psStatusCustomLinesInput').value = cfg.customLines || '';

    const quoteChk = rootEl.querySelector('#psStatusQuoteChk');
    quoteChk.checked = Boolean(cfg.useQuote);
    rootEl.querySelector('#psStatusQuoteLabel').classList.toggle('checked', quoteChk.checked);

    const colonChk = rootEl.querySelector('#psStatusColonChk');
    colonChk.checked = Boolean(cfg.useColon);
    rootEl.querySelector('#psStatusColonLabel').classList.toggle('checked', colonChk.checked);

    const oocChk = rootEl.querySelector('#psStatusWrapOocChk');
    oocChk.checked = Boolean(cfg.wrapOoc);
    rootEl.querySelector('#psStatusWrapOocLabel').classList.toggle('checked', oocChk.checked);

    updateStatusDiagnostics(cfg);
    rootEl.querySelector('#psStatusOutput').value = buildStatusTemplate(cfg);
    renderStatusPresets();

    const oocGrid = rootEl.querySelector('#psOocCheckGrid');
    if (!oocGrid.dataset.rendered) {
      oocGrid.innerHTML = OOC_PRESETS.map((p) => `
        <label class="ps-check-item" title="${B.escapeHtml(p.text)}">
          <input type="checkbox" data-ps-ooc-preset="${p.id}" />
          <span>${B.escapeHtml(p.label)}</span>
        </label>
      `).join('');
      oocGrid.dataset.rendered = '1';
    }
    const saveCatSel = rootEl.querySelector('#psOocSaveCatSelect');
    populateCategorySelect(saveCatSel, ensureOocDrawerCats(), saveCatSel ? saveCatSel.value : '');
  }

  function renderStatusPresets() {
    const list = ensureGlobalStatusPresets();
    const container = rootEl.querySelector('#psStatusPresetList');
    if (list.length === 0) {
      container.innerHTML = '<div class="ps-empty">저장된 상태창 프리셋이 없습니다. 자주 쓰는 조합을 저장해 두면 새 방에서 1초 만에 꺼내 쓸 수 있어요.</div>';
      return;
    }
    container.innerHTML = list.map((item, idx) => {
      let badgeLabel = '이전 양식';
      if (item.cfg && item.cfg.version === 2) {
        const cnt = getStatusLineCount(item.cfg);
        badgeLabel = `${item.cfg.wrapOoc ? '💬 OOC' : '> 직접수정'} · ${cnt}줄`;
      }
      return `
      <div class="ps-slot-card">
        <div class="ps-slot-head">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge">${B.escapeHtml(badgeLabel)}</span>
            <strong style="font-size:13px;">${B.escapeHtml(item.label)}</strong>
          </div>
          <div style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="icon-btn" data-ps-sp-action="up" data-sp-id="${item.id}" title="위로" ${idx === 0 ? 'disabled' : ''}>▲</button>
            <button type="button" class="icon-btn" data-ps-sp-action="down" data-sp-id="${item.id}" title="아래로" ${idx === list.length - 1 ? 'disabled' : ''}>▼</button>
            <button type="button" class="btn-xs btn-soft" data-ps-sp-action="copy" data-sp-id="${item.id}">📋 복사</button>
            <button type="button" class="btn-xs" data-ps-sp-action="load" data-sp-id="${item.id}">불러오기</button>
            <button type="button" class="btn-xs btn-danger-soft" data-ps-sp-action="delete" data-sp-id="${item.id}">삭제</button>
          </div>
        </div>
        <div class="ps-slot-body">${B.escapeHtml(item.text)}</div>
      </div>
    `;
    }).join('');
  }

  function rebuildOocPreview(changedId = null) {
    if (changedId) {
      const changedDef = OOC_PRESETS.find((p) => p.id === changedId);
      const changedEl = rootEl.querySelector(`[data-ps-ooc-preset="${changedId}"]`);
      if (changedDef && changedDef.conflictsWith && changedEl && changedEl.checked) {
        const conflictEl = rootEl.querySelector(`[data-ps-ooc-preset="${changedDef.conflictsWith}"]`);
        if (conflictEl && conflictEl.checked) {
          conflictEl.checked = false;
          const conflictDef = OOC_PRESETS.find((p) => p.id === changedDef.conflictsWith);
          B.showToast(`'${changedDef.label}'과 충돌하는 '${conflictDef?.label}'을 자동 해제했습니다.`);
        }
      }
    }

    const selectedTexts = [];
    rootEl.querySelectorAll('[data-ps-ooc-preset]').forEach((chk) => {
      const wrap = chk.closest('.ps-check-item');
      if (wrap) wrap.classList.toggle('checked', chk.checked);
      if (chk.checked) {
        const found = OOC_PRESETS.find((p) => p.id === chk.dataset.psOocPreset);
        if (found) selectedTexts.push(found.text);
      }
    });
    const customLine = (rootEl.querySelector('#psOocCustomLine').value || '').trim().replace(/\.+$/, '');
    if (customLine) selectedTexts.push(customLine);

    const outBox = rootEl.querySelector('#psOocOutput');
    if (selectedTexts.length === 0) {
      outBox.value = '';
    } else if (selectedTexts.length === 1) {
      outBox.value = `[OOC: ${selectedTexts[0]}. ${OOC_FOOTER}]`;
    } else {
      const numbered = selectedTexts.map((t, i) => `${i + 1}. ${t}`).join('\n');
      outBox.value = `[OOC: 다음 규칙을 반드시 반영할 것.\n${numbered}\n${OOC_FOOTER}]`;
    }
  }

  /* --- Render Sub-tab 2: OOC & Prompt Drawer --- */
  function renderDrawerSection() {
    const items = ensureOocDrawer();
    const cats = ensureOocDrawerCats();
    const catSet = new Set(cats);

    const catSelect = rootEl.querySelector('#psDrawerCatInput');
    populateCategorySelect(catSelect, cats, catSelect ? catSelect.value : '');
    const quickSaveCatSelect = rootEl.querySelector('#psOocSaveCatSelect');
    populateCategorySelect(quickSaveCatSelect, cats, quickSaveCatSelect ? quickSaveCatSelect.value : '');

    const uncatCount = items.filter((x) => !x.category || !catSet.has(x.category)).length;
    if (drawerFilterCat !== '전체' && drawerFilterCat !== '미분류' && !catSet.has(drawerFilterCat)) {
      drawerFilterCat = '전체';
    }
    if (drawerFilterCat === '미분류' && uncatCount === 0) {
      drawerFilterCat = '전체';
    }

    const filterBar = rootEl.querySelector('#psDrawerFilterBar');
    let chipsHtml = `<button type="button" class="btn-xs ${drawerFilterCat === '전체' ? 'btn-primary' : ''}" data-ps-drawer-cat="전체">전체 (${items.length})</button>`;
    chipsHtml += cats.map((cat, idx) => {
      const count = items.filter((x) => x.category === cat).length;
      const active = drawerFilterCat === cat;
      return `
        <div class="ps-cat-chip ${active ? 'active' : ''}">
          <button type="button" class="ps-cat-chip-btn" data-ps-drawer-cat="${B.escapeHtml(cat)}">${B.escapeHtml(cat)} (${count})</button>
          ${drawerSortMode
            ? `<button type="button" class="ps-cat-chip-move" data-ps-drawer-move-cat="left" data-cat-idx="${idx}" title="왼쪽으로 이동" ${idx === 0 ? 'disabled' : ''}>◀</button>
               <button type="button" class="ps-cat-chip-move" data-ps-drawer-move-cat="right" data-cat-idx="${idx}" title="오른쪽으로 이동" ${idx === cats.length - 1 ? 'disabled' : ''}>▶</button>`
            : `<button type="button" class="ps-cat-chip-del" data-ps-drawer-del-cat="${B.escapeHtml(cat)}" title="'${B.escapeHtml(cat)}' 카테고리 삭제">×</button>`}
        </div>
      `;
    }).join('');
    if (uncatCount > 0) {
      chipsHtml += `<button type="button" class="btn-xs ${drawerFilterCat === '미분류' ? 'btn-primary' : ''}" data-ps-drawer-cat="미분류">미분류 (${uncatCount})</button>`;
    }
    filterBar.innerHTML = chipsHtml;

    const q = drawerSearchQuery.trim().toLowerCase();
    const filtered = items
      .filter((x) => {
        if (drawerFilterCat === '전체') return true;
        if (drawerFilterCat === '미분류') return !x.category || !catSet.has(x.category);
        return x.category === drawerFilterCat;
      })
      .filter((x) => !q || `${x.title} ${x.note || ''} ${x.text}`.toLowerCase().includes(q));

    const existingDrawerIds = new Set(items.map((x) => x.id));
    [...selectedDrawerIds].forEach((id) => { if (!existingDrawerIds.has(id)) selectedDrawerIds.delete(id); });

    const toggleDrwSortBtn = rootEl.querySelector('#psToggleDrawerSortBtn');
    if (toggleDrwSortBtn) {
      toggleDrwSortBtn.classList.toggle('btn-soft', drawerSortMode);
      toggleDrwSortBtn.textContent = drawerSortMode ? '✓ 완료' : '↕️ 순서';
    }
    const drwSortBanner = rootEl.querySelector('#psDrawerSortBanner');
    if (drwSortBanner) drwSortBanner.classList.toggle('hidden', !drawerSortMode);

    const toggleDrwBtn = rootEl.querySelector('#psToggleDrawerSelectBtn');
    if (toggleDrwBtn) {
      toggleDrwBtn.classList.toggle('btn-soft', drawerSelectMode);
      toggleDrwBtn.textContent = drawerSelectMode ? '✓ 선택 완료' : '☑️ 일괄 선택';
    }
    const drwBulkBar = rootEl.querySelector('#psDrawerBulkBar');
    if (drwBulkBar) {
      drwBulkBar.classList.toggle('hidden', !drawerSelectMode);
      if (drawerSelectMode) {
        const bulkCatSel = rootEl.querySelector('#psDrawerBulkCatSelect');
        populateCategorySelect(bulkCatSel, cats, bulkCatSel ? bulkCatSel.value : '');
        const selInFiltered = filtered.filter((x) => selectedDrawerIds.has(x.id)).length;
        const allChk = rootEl.querySelector('#psDrawerSelectAllChk');
        if (allChk) {
          allChk.checked = filtered.length > 0 && selInFiltered === filtered.length;
          allChk.indeterminate = selInFiltered > 0 && selInFiltered < filtered.length;
        }
        const badge = rootEl.querySelector('#psDrawerSelectedBadge');
        if (badge) badge.textContent = `${selectedDrawerIds.size}개 선택`;
      }
    }

    const grid = rootEl.querySelector('#psDrawerGrid');
    if (filtered.length === 0) {
      grid.innerHTML = '<div class="ps-empty" style="grid-column:1/-1;">등록된 OOC·프롬프트가 없습니다.<br>[+ 새 프롬프트 추가] 버튼으로 자주 쓰는 OOC나 프롬프트를 등록해 보세요.</div>';
      return;
    }

    grid.innerHTML = filtered.map((item, idx) => {
      const isChecked = drawerSelectMode && selectedDrawerIds.has(item.id);
      return `
        <div class="ps-lore-card ${drawerSelectMode ? 'selectable' : ''} ${isChecked ? 'selected' : ''}" data-ps-drawer-card-id="${item.id}">
          <div class="ps-lore-head">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              ${drawerSortMode ? `<span class="drag-handle" title="드래그해서 순서 이동">⋮⋮</span>` : ''}
              ${drawerSelectMode ? `<input type="checkbox" class="ps-card-chk" ${isChecked ? 'checked' : ''} />` : ''}
              <span class="badge">${B.escapeHtml(item.category || '미분류')}</span>
              <strong style="font-size:13.5px;">${B.escapeHtml(item.title)}</strong>
            </div>
            ${drawerSortMode ? `
              <div style="display:flex;gap:2px;">
                <button type="button" class="icon-btn" data-ps-drawer-action="move-up" data-drawer-id="${item.id}" title="앞으로 이동" ${idx === 0 ? 'disabled' : ''}>▲</button>
                <button type="button" class="icon-btn" data-ps-drawer-action="move-down" data-drawer-id="${item.id}" title="뒤로 이동" ${idx === filtered.length - 1 ? 'disabled' : ''}>▼</button>
              </div>
            ` : (drawerSelectMode ? '' : `
              <div style="display:flex;gap:3px;">
                <button type="button" class="icon-btn" data-ps-drawer-action="edit" data-drawer-id="${item.id}" title="수정">✏️</button>
                <button type="button" class="icon-btn danger" data-ps-drawer-action="delete" data-drawer-id="${item.id}" title="삭제">🗑️</button>
              </div>
            `)}
          </div>
          ${item.note ? `<div class="ps-keywords">💡 ${B.escapeHtml(item.note)}</div>` : ''}
          <div class="ps-lore-body">${B.escapeHtml(item.text)}</div>
          <div class="action-row" style="margin-top:8px;">
            ${(drawerSelectMode || drawerSortMode) ? '' : `<button type="button" class="btn-xs btn-success grow" data-ps-drawer-action="copy" data-drawer-id="${item.id}">📋 복사</button>`}
            <span class="badge">${item.text.length.toLocaleString()}자</span>
          </div>
        </div>
      `;
    }).join('');
  }

  /* --- Render Sub-tab 3: Shared Personas --- */
  function renderSharedPersonaSection() {
    const items = ensureSharedPersonas();
    const groups = ensureSharedPersonaGroups();
    const grpSet = new Set(groups);

    const grpSelect = rootEl.querySelector('#psSpGroupInput');
    populateCategorySelect(grpSelect, groups, grpSelect ? grpSelect.value : '');

    const uncatCount = items.filter((x) => !x.group || !grpSet.has(x.group)).length;
    if (spFilterGroup !== '전체' && spFilterGroup !== '미분류' && !grpSet.has(spFilterGroup)) {
      spFilterGroup = '전체';
    }
    if (spFilterGroup === '미분류' && uncatCount === 0) {
      spFilterGroup = '전체';
    }

    const filterBar = rootEl.querySelector('#psSpFilterBar');
    let chipsHtml = `<button type="button" class="btn-xs ${spFilterGroup === '전체' ? 'btn-primary' : ''}" data-ps-sp-group="전체">전체 (${items.length})</button>`;
    chipsHtml += groups.map((g, idx) => {
      const count = items.filter((x) => x.group === g).length;
      const active = spFilterGroup === g;
      return `
        <div class="ps-cat-chip ${active ? 'active' : ''}">
          <button type="button" class="ps-cat-chip-btn" data-ps-sp-group="${B.escapeHtml(g)}">${B.escapeHtml(g)} (${count})</button>
          ${spSortMode
            ? `<button type="button" class="ps-cat-chip-move" data-ps-sp-move-group="left" data-grp-idx="${idx}" title="왼쪽으로 이동" ${idx === 0 ? 'disabled' : ''}>◀</button>
               <button type="button" class="ps-cat-chip-move" data-ps-sp-move-group="right" data-grp-idx="${idx}" title="오른쪽으로 이동" ${idx === groups.length - 1 ? 'disabled' : ''}>▶</button>`
            : `<button type="button" class="ps-cat-chip-del" data-ps-sp-del-group="${B.escapeHtml(g)}" title="'${B.escapeHtml(g)}' 카테고리 삭제">×</button>`}
        </div>
      `;
    }).join('');
    if (uncatCount > 0) {
      chipsHtml += `<button type="button" class="btn-xs ${spFilterGroup === '미분류' ? 'btn-primary' : ''}" data-ps-sp-group="미분류">미분류 (${uncatCount})</button>`;
    }
    filterBar.innerHTML = chipsHtml;

    const q = spSearchQuery.trim().toLowerCase();
    const filtered = items
      .filter((x) => {
        if (spFilterGroup === '전체') return true;
        if (spFilterGroup === '미분류') return !x.group || !grpSet.has(x.group);
        return x.group === spFilterGroup;
      })
      .filter((x) => !q || `${x.title} ${x.note || ''} ${x.text}`.toLowerCase().includes(q));

    const existingSpIds = new Set(items.map((x) => x.id));
    [...selectedSpIds].forEach((id) => { if (!existingSpIds.has(id)) selectedSpIds.delete(id); });

    const toggleSpSortBtn = rootEl.querySelector('#psToggleSpSortBtn');
    if (toggleSpSortBtn) {
      toggleSpSortBtn.classList.toggle('btn-soft', spSortMode);
      toggleSpSortBtn.textContent = spSortMode ? '✓ 완료' : '↕️ 순서';
    }
    const spSortBanner = rootEl.querySelector('#psSpSortBanner');
    if (spSortBanner) spSortBanner.classList.toggle('hidden', !spSortMode);

    const toggleSpBtn = rootEl.querySelector('#psToggleSpSelectBtn');
    if (toggleSpBtn) {
      toggleSpBtn.classList.toggle('btn-soft', spSelectMode);
      toggleSpBtn.textContent = spSelectMode ? '✓ 선택 완료' : '☑️ 일괄 선택';
    }
    const spBulkBar = rootEl.querySelector('#psSpBulkBar');
    if (spBulkBar) {
      spBulkBar.classList.toggle('hidden', !spSelectMode);
      if (spSelectMode) {
        const bulkCatSel = rootEl.querySelector('#psSpBulkCatSelect');
        populateCategorySelect(bulkCatSel, groups, bulkCatSel ? bulkCatSel.value : '');
        const selInFiltered = filtered.filter((x) => selectedSpIds.has(x.id)).length;
        const allChk = rootEl.querySelector('#psSpSelectAllChk');
        if (allChk) {
          allChk.checked = filtered.length > 0 && selInFiltered === filtered.length;
          allChk.indeterminate = selInFiltered > 0 && selInFiltered < filtered.length;
        }
        const badge = rootEl.querySelector('#psSpSelectedBadge');
        if (badge) badge.textContent = `${selectedSpIds.size}개 선택`;
      }
    }

    const grid = rootEl.querySelector('#psSpGrid');
    if (filtered.length === 0) {
      grid.innerHTML = '<div class="ps-empty" style="grid-column:1/-1;">등록된 공용 페르소나가 없습니다.<br>[+ 새 공용 페르소나 추가] 버튼으로 기본 페르소나를 등록해 보세요.</div>';
      return;
    }

    grid.innerHTML = filtered.map((item, idx) => {
      const isChecked = spSelectMode && selectedSpIds.has(item.id);
      return `
        <div class="ps-lore-card ${spSelectMode ? 'selectable' : ''} ${isChecked ? 'selected' : ''}" data-ps-sp-card-id="${item.id}">
          <div class="ps-lore-head">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              ${spSortMode ? `<span class="drag-handle" title="드래그해서 순서 이동">⋮⋮</span>` : ''}
              ${spSelectMode ? `<input type="checkbox" class="ps-card-chk" ${isChecked ? 'checked' : ''} />` : ''}
              <span class="badge">${B.escapeHtml(item.group || '미분류')}</span>
              <strong style="font-size:13.5px;">${B.escapeHtml(item.title)}</strong>
            </div>
            ${spSortMode ? `
              <div style="display:flex;gap:2px;">
                <button type="button" class="icon-btn" data-ps-shared-action="move-up" data-shared-id="${item.id}" title="앞으로 이동" ${idx === 0 ? 'disabled' : ''}>▲</button>
                <button type="button" class="icon-btn" data-ps-shared-action="move-down" data-shared-id="${item.id}" title="뒤로 이동" ${idx === filtered.length - 1 ? 'disabled' : ''}>▼</button>
              </div>
            ` : (spSelectMode ? '' : `
              <div style="display:flex;gap:3px;">
                <button type="button" class="icon-btn" data-ps-shared-action="edit" data-shared-id="${item.id}" title="수정">✏️</button>
                <button type="button" class="icon-btn danger" data-ps-shared-action="delete" data-shared-id="${item.id}" title="삭제">🗑️</button>
              </div>
            `)}
          </div>
          ${item.note ? `<div class="ps-keywords">💡 ${B.escapeHtml(item.note)}</div>` : ''}
          <div class="ps-lore-body">${B.escapeHtml(item.text)}</div>
          <div class="action-row" style="margin-top:8px;">
            ${(spSelectMode || spSortMode) ? '' : `
              <button type="button" class="btn-xs btn-success" data-ps-shared-action="copy" data-shared-id="${item.id}">📋 복사</button>
              <button type="button" class="btn-xs btn-soft" data-ps-shared-action="send-conv" data-shared-id="${item.id}">✂️ 변환기로 보내기</button>
            `}
            <span class="badge">${item.text.length.toLocaleString()}자</span>
          </div>
        </div>
      `;
    }).join('');
  }


  /* --- Render Sub-tab 4: Sudden Event Gacha --- */
  function renderGachaGenreChips(currentGenre) {
    const genres = ensureGlobalGachaCats().gachaGenres;
    const row = rootEl.querySelector('#psGenreChipRow');
    if (!row) return;
    row.innerHTML = genres.map((g) => {
      const active = g === currentGenre;
      return `
        <div class="ps-cat-chip ${active ? 'active' : ''}">
          <button type="button" class="ps-cat-chip-btn" data-ps-genre="${B.escapeHtml(g)}">${B.escapeHtml(g)}</button>
          ${genres.length > 1 ? `<button type="button" class="ps-cat-chip-del" data-ps-del-genre="${B.escapeHtml(g)}" title="'${B.escapeHtml(g)}' 장르 삭제">×</button>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderGachaMoodChips(currentMood) {
    const moods = ensureGlobalGachaCats().gachaMoods;
    const row = rootEl.querySelector('#psMoodChipRow');
    if (!row) return;
    let html = moods.map((m) => {
      const active = m === currentMood;
      const icon = MOOD_ICON_MAP[m] || '';
      return `
        <div class="ps-cat-chip ${active ? 'active' : ''}">
          <button type="button" class="ps-cat-chip-btn" data-ps-mood="${B.escapeHtml(m)}">${icon}${B.escapeHtml(m)}</button>
          <button type="button" class="ps-cat-chip-del" data-ps-del-mood="${B.escapeHtml(m)}" title="'${B.escapeHtml(m)}' 분위기 삭제">×</button>
        </div>
      `;
    }).join('');
    html += `<button type="button" class="btn-xs ${currentMood === '전체 랜덤' ? 'btn-primary' : ''}" data-ps-mood="전체 랜덤">🎲 전체 랜덤</button>`;
    row.innerHTML = html;
  }

  function renderGachaOocQuickBar() {
    if (!rootEl) return;
    const bar = rootEl.querySelector('#psOocQuickBar');
    const txt = rootEl.querySelector('#psGachaOutput').value || '';
    const oocs = extractOocBlocks(txt);
    if (oocs.length <= 1) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }
    bar.classList.remove('hidden');
    bar.innerHTML = `
      <span style="font-size:12px;font-weight:700;color:var(--success);">💬 원하는 이벤트 OOC만 골라 복사:</span>
      ${oocs.map((_, idx) => `<button type="button" class="btn-xs btn-success" data-ps-quick-ooc="${idx}">이벤트 ${idx + 1} OOC 복사</button>`).join('')}
    `;
  }

  function renderSavedGachaEvents() {
    const lab = ensureWorkGachaData();
    const listEl = rootEl.querySelector('#psSavedEventsList');
    rootEl.querySelector('#psSavedEventsCount').textContent = `${lab.savedEvents.length}개`;
    if (lab.savedEvents.length === 0) {
      listEl.innerHTML = '<div class="ps-empty">아직 찜해둔 이벤트가 없습니다. 마음에 드는 전개가 나오면 [⭐ 보관함 저장]을 눌러두세요.</div>';
      return;
    }
    listEl.innerHTML = lab.savedEvents.map((ev) => `
      <div class="ps-slot-card">
        <div class="ps-slot-head">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge">${B.escapeHtml(ev.tag || '이벤트')}</span>
            <strong style="font-size:13px;">${B.escapeHtml(ev.title)}</strong>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button type="button" class="btn-xs btn-success" data-ps-ev-act="copy-ooc" data-ev-id="${ev.id}">📋 OOC 복사</button>
            <button type="button" class="btn-xs" data-ps-ev-act="copy" data-ev-id="${ev.id}">📋 전체 복사</button>
            <button type="button" class="btn-xs" data-ps-ev-act="load" data-ev-id="${ev.id}">불러오기</button>
            <button type="button" class="btn-xs btn-danger-soft" data-ps-ev-act="delete" data-ev-id="${ev.id}">삭제</button>
          </div>
        </div>
        <div class="ps-slot-body">${B.escapeHtml(ev.text)}</div>
      </div>
    `).join('');
  }

  function renderGachaSection() {
    if (!rootEl) return;
    const work = B.getActiveWork();
    const lab = ensureWorkGachaData(work);
    const noteLen = (work.currentNote || '').trim().length;
    const gGenres = ensureGlobalGachaCats().gachaGenres;
    if (!gGenres.includes(lab.genre)) lab.genre = gGenres[0] || '로맨스';
    renderGachaGenreChips(lab.genre);
    renderGachaMoodChips(lab.mood);
    rootEl.querySelector('#psGachaOutput').value = lab.gachaOutput || '';
    rootEl.querySelector('#psNoteStatusHint').textContent = noteLen > 0
      ? `✅ 현재 작품 "${work.title}"의 유저노트(${noteLen.toLocaleString()}자)가 연동 준비되었습니다.`
      : `ℹ️ 현재 작품 "${work.title}"의 STEP 2 유저노트가 비어 있습니다. (체크해도 일반 생성으로 동작)`;
    renderGachaOocQuickBar();
    renderSavedGachaEvents();
  }

  function renderAll() {
    if (!rootEl) return;
    renderStatusAndOocSection();
    renderDrawerSection();
    renderGachaSection();
    renderSharedPersonaSection();
    renderPersonaSection();
    switchSubTab(activeSubTab);
  }

  function switchSubTab(subId) {
    activeSubTab = subId;
    rootEl.querySelectorAll('[data-ps-subtab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.psSubtab === subId);
    });
    rootEl.querySelectorAll('.ps-subpanel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== `psPanel-${subId}`);
    });
  }

  /* ---------- Event Binding ---------- */
  function bindEvents() {
    rootEl.addEventListener('click', (e) => {
      const subBtn = e.target.closest('[data-ps-subtab]');
      if (subBtn) switchSubTab(subBtn.dataset.psSubtab);
    });

    window.addEventListener('studio-archive-updated', () => {
      if (rootEl) {
        renderStatusPresets();
        renderDrawerSection();
        renderGachaSection();
        renderSharedPersonaSection();
      }
    });

    /* --- Archive JSON Export --- */
    rootEl.querySelector('#psExportArchiveBtn1').addEventListener('click', () => window.StudioArchiveIO.exportArchiveJson());
    rootEl.querySelector('#psExportArchiveBtn2').addEventListener('click', () => window.StudioArchiveIO.exportArchiveJson());
    rootEl.querySelector('#psImportArchiveBtn1').addEventListener('click', () => window.StudioArchiveIO.promptImportArchiveJson());
    rootEl.querySelector('#psImportArchiveBtn2').addEventListener('click', () => window.StudioArchiveIO.promptImportArchiveJson());

    /* --- 1. Status Bar & OOC Builder Events --- */
    const syncStatusFromDom = (syncMode = 'immediate') => {
      const cfg = ensureWorkPluginData().statusBuilder;

      const items = [];
      rootEl.querySelectorAll('[data-ps-st-item]').forEach((chk) => {
        const wrap = chk.closest('.ps-pill-check');
        if (wrap) wrap.classList.toggle('checked', chk.checked);
        if (chk.checked) items.push(chk.dataset.psStItem);
      });
      cfg.items = items;
      cfg.customLines = rootEl.querySelector('#psStatusCustomLinesInput').value;

      const quoteChk = rootEl.querySelector('#psStatusQuoteChk');
      cfg.useQuote = quoteChk.checked;
      rootEl.querySelector('#psStatusQuoteLabel').classList.toggle('checked', quoteChk.checked);

      const colonChk = rootEl.querySelector('#psStatusColonChk');
      cfg.useColon = colonChk.checked;
      rootEl.querySelector('#psStatusColonLabel').classList.toggle('checked', colonChk.checked);

      const oocChk = rootEl.querySelector('#psStatusWrapOocChk');
      cfg.wrapOoc = oocChk.checked;
      rootEl.querySelector('#psStatusWrapOocLabel').classList.toggle('checked', oocChk.checked);

      updateStatusDiagnostics(cfg);
      rootEl.querySelector('#psStatusOutput').value = buildStatusTemplate(cfg);
      B.saveState(false, syncMode);
    };

    rootEl.addEventListener('click', (e) => {
      const recipeBtn = e.target.closest('[data-ps-st-recipe]');
      if (!recipeBtn) return;
      const list = STATUS_RECIPES[recipeBtn.dataset.psStRecipe];
      if (!list) return;
      const cfg = ensureWorkPluginData().statusBuilder;
      cfg.items = [...list];
      B.saveState(false, 'immediate');
      renderStatusAndOocSection();
      B.showToast('추천 조합을 적용했습니다!');
    });

    rootEl.querySelector('#psClearStatusItemsBtn').addEventListener('click', () => {
      const cfg = ensureWorkPluginData().statusBuilder;
      if ((cfg.items || []).length === 0 && !(cfg.customLines || '').trim()) return;
      cfg.items = [];
      cfg.customLines = '';
      B.saveState(false, 'immediate');
      renderStatusAndOocSection();
      B.showToast('선택된 상태창 항목을 모두 해제했습니다.');
    });

    rootEl.querySelector('#psStatusItemsBox').addEventListener('change', () => syncStatusFromDom('immediate'));
    rootEl.querySelector('#psStatusCustomLinesInput').addEventListener('input', () => syncStatusFromDom('debounce'));
    rootEl.querySelector('#psStatusQuoteChk').addEventListener('change', () => syncStatusFromDom('immediate'));
    rootEl.querySelector('#psStatusColonChk').addEventListener('change', () => syncStatusFromDom('immediate'));
    rootEl.querySelector('#psStatusWrapOocChk').addEventListener('change', () => syncStatusFromDom('immediate'));

    rootEl.querySelector('#psRebuildStatusBtn').addEventListener('click', () => {
      syncStatusFromDom('none');
      B.showToast('현재 체크 설정대로 상태창 양식을 재생성했습니다.');
    });

    rootEl.querySelector('#psCopyStatusBtn').addEventListener('click', async () => {
      const text = rootEl.querySelector('#psStatusOutput').value.trim();
      if (!text || text.startsWith('(표시할 상태창')) return B.showToast('복사할 상태창 양식이 비어 있습니다.', 'error');
      const ok = await B.copyToClipboard(text);
      B.showToast(ok ? '현재 턴 상태창 양식을 복사했습니다!' : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    rootEl.querySelector('#psSendStatusToMemoBtn').addEventListener('click', () => {
      const text = rootEl.querySelector('#psStatusOutput').value.trim();
      if (!text || text.startsWith('(표시할 상태창')) return B.showToast('추가할 상태창 양식이 비어 있습니다.', 'error');
      const work = B.getActiveWork();
      work.memo = work.memo && work.memo.trim() ? `${work.memo.trim()}\n\n${text}` : text;
      const memoEl = document.getElementById('workMemoInput');
      if (memoEl) memoEl.value = work.memo;
      if (typeof B.renderMemoState === 'function') B.renderMemoState();
      B.saveState(false, 'immediate');
      B.showToast('현재 작품의 보조 메모장에 상태창 양식을 추가했습니다!', 'success');
    });

    const saveCurrentStatusPreset = () => {
      const text = rootEl.querySelector('#psStatusOutput').value.trim();
      if (!text || text.startsWith('(표시할 상태창')) return B.showToast('저장할 상태창 양식이 비어 있습니다.', 'error');
      const cfg = ensureWorkPluginData().statusBuilder;
      const nameInput = rootEl.querySelector('#psStatusPresetNameInput');
      const customName = nameInput.value.trim();
      const autoLabel = `${cfg.wrapOoc ? 'OOC' : '직접수정'} · ${getStatusLineCount(cfg)}줄`;
      const label = customName || autoLabel;

      const list = ensureGlobalStatusPresets();
      list.push({
        id: B.uid('sp'),
        label,
        cfg: JSON.parse(JSON.stringify(cfg)),
        text
      });
      nameInput.value = '';
      B.saveState(false, 'immediate');
      renderStatusPresets();
      B.showToast(`"${label}" 상태창 프리셋을 저장했습니다!`, 'success');
    };

    rootEl.querySelector('#psSaveStatusPresetBtn').addEventListener('click', saveCurrentStatusPreset);
    rootEl.querySelector('#psStatusPresetNameInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveCurrentStatusPreset();
    });

    rootEl.querySelector('#psStatusPresetList').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-ps-sp-action]');
      if (!btn) return;
      const list = ensureGlobalStatusPresets();
      const item = list.find((x) => x.id === btn.dataset.spId);
      if (!item) return;
      const act = btn.dataset.psSpAction;
      if (act === 'up' || act === 'down') {
        if (B.stepArrayById(list, item.id, act === 'up' ? -1 : 1)) {
          B.saveState(false, 'immediate');
          renderStatusPresets();
        }
      } else if (act === 'copy') {
        const ok = await B.copyToClipboard(item.text);
        B.showToast(ok ? `"${item.label}" 복사 완료!` : '복사에 실패했습니다.', ok ? 'success' : 'error');
      } else if (act === 'load') {
        if (item.cfg && item.cfg.version === 2) {
          ensureWorkPluginData().statusBuilder = JSON.parse(JSON.stringify(item.cfg));
          renderStatusAndOocSection();
        } else {
          rootEl.querySelector('#psStatusOutput').value = item.text;
        }
        B.saveState(false, 'immediate');
        B.showToast(`"${item.label}" 프리셋을 불러왔습니다!`);
      } else if (act === 'delete') {
        B.getState().pluginData.statusPresets = list.filter((x) => x.id !== item.id);
        B.saveState(false, 'immediate');
        renderStatusPresets();
      }
    });

    rootEl.querySelector('#psOocCheckGrid').addEventListener('change', (e) => {
      const chk = e.target.closest('[data-ps-ooc-preset]');
      rebuildOocPreview(chk ? chk.dataset.psOocPreset : null);
    });
    rootEl.querySelector('#psOocCustomLine').addEventListener('input', () => rebuildOocPreview(null));

    rootEl.querySelector('#psClearOocBtn').addEventListener('click', () => {
      rootEl.querySelectorAll('[data-ps-ooc-preset]').forEach((chk) => {
        chk.checked = false;
        const wrap = chk.closest('.ps-check-item');
        if (wrap) wrap.classList.remove('checked');
      });
      rootEl.querySelector('#psOocCustomLine').value = '';
      rootEl.querySelector('#psOocOutput').value = '';
    });

    rootEl.querySelector('#psCopyOocBtn').addEventListener('click', async () => {
      const text = rootEl.querySelector('#psOocOutput').value.trim();
      if (!text) return B.showToast('조립된 OOC 명령어가 비어 있습니다.', 'error');
      const ok = await B.copyToClipboard(text);
      B.showToast(ok ? 'OOC 명령어를 복사했습니다!' : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    const saveAssembledOocToDrawer = () => {
      const text = rootEl.querySelector('#psOocOutput').value.trim();
      if (!text) return B.showToast('저장할 OOC 내용이 비어 있습니다.', 'error');
      const category = rootEl.querySelector('#psOocSaveCatSelect').value || '미분류';
      const titleInput = rootEl.querySelector('#psOocSaveTitleInput');
      const customTitle = titleInput.value.trim();

      const checkedLabels = [];
      rootEl.querySelectorAll('[data-ps-ooc-preset]:checked').forEach((chk) => {
        const found = OOC_PRESETS.find((p) => p.id === chk.dataset.psOocPreset);
        if (found) checkedLabels.push(found.label);
      });
      const fallbackText = text.replace(/^\[OOC:\s*/i, '').slice(0, 22);
      const autoTitle = checkedLabels.length > 0
        ? checkedLabels.slice(0, 2).join(' + ') + (checkedLabels.length > 2 ? ` 외 ${checkedLabels.length - 2}건` : '')
        : `즉석 OOC (${fallbackText}${text.length > 26 ? '…' : ''})`;
      const title = customTitle || autoTitle;

      const drawer = ensureOocDrawer();
      drawer.push({
        id: B.uid('drw'),
        category,
        title,
        note: '즉석 OOC 교정기에서 저장',
        text
      });
      titleInput.value = '';
      B.saveState(false, 'immediate');
      renderDrawerSection();
      B.showToast(`"${title}" 조합을 [${category}] 서랍에 저장했습니다!`, 'success');
    };

    rootEl.querySelector('#psSaveOocToDrawerBtn').addEventListener('click', saveAssembledOocToDrawer);
    rootEl.querySelector('#psOocSaveTitleInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) saveAssembledOocToDrawer();
    });
    rootEl.querySelector('#psGoDrawerBtn').addEventListener('click', () => {
      switchSubTab('drawer');
    });

    /* --- 2. OOC & Prompt Drawer Events --- */
    const openDrawerForm = (item = null) => {
      const box = rootEl.querySelector('#psDrawerFormBox');
      const cats = ensureOocDrawerCats();
      editingDrawerId = item ? item.id : null;
      rootEl.querySelector('#psDrawerFormTitle').textContent = item ? '✏️ OOC·프롬프트 수정' : '➕ 새 OOC·프롬프트 등록';
      const defaultCat = item
        ? (item.category || '미분류')
        : (drawerFilterCat !== '전체' && drawerFilterCat !== '미분류' && cats.includes(drawerFilterCat) ? drawerFilterCat : (cats[0] || '미분류'));
      populateCategorySelect(rootEl.querySelector('#psDrawerCatInput'), cats, defaultCat);
      rootEl.querySelector('#psDrawerTitleInput').value = item ? item.title : '';
      rootEl.querySelector('#psDrawerNoteInput').value = item ? (item.note || '') : '';
      rootEl.querySelector('#psDrawerTextInput').value = item ? item.text : '';
      box.classList.remove('hidden');
      rootEl.querySelector('#psDrawerTitleInput').focus();
    };

    rootEl.querySelector('#psToggleDrawerFormBtn').addEventListener('click', () => {
      const box = rootEl.querySelector('#psDrawerFormBox');
      if (!box.classList.contains('hidden') && !editingDrawerId) {
        box.classList.add('hidden');
      } else {
        openDrawerForm(null);
      }
    });

    rootEl.querySelector('#psCancelDrawerFormBtn').addEventListener('click', () => {
      editingDrawerId = null;
      rootEl.querySelector('#psDrawerFormBox').classList.add('hidden');
    });

    rootEl.querySelector('#psSaveDrawerBtn').addEventListener('click', () => {
      const category = rootEl.querySelector('#psDrawerCatInput').value || '미분류';
      const title = rootEl.querySelector('#psDrawerTitleInput').value.trim();
      const note = rootEl.querySelector('#psDrawerNoteInput').value.trim();
      const text = rootEl.querySelector('#psDrawerTextInput').value.trim();
      if (!title || !text) return B.showToast('제목과 본문을 모두 입력해 주세요.', 'error');

      const list = ensureOocDrawer();
      if (editingDrawerId) {
        const target = list.find((x) => x.id === editingDrawerId);
        if (target) {
          target.category = category;
          target.title = title;
          target.note = note;
          target.text = text;
        }
        B.showToast(`"${title}" 항목을 수정했습니다.`, 'success');
      } else {
        list.push({ id: B.uid('drw'), category, title, note, text });
        B.showToast(`"${title}" 항목을 서랍에 추가했습니다!`, 'success');
      }
      editingDrawerId = null;
      rootEl.querySelector('#psDrawerFormBox').classList.add('hidden');
      B.saveState(false, 'immediate');
      renderDrawerSection();
    });

    const addDrawerCategory = () => {
      const inp = rootEl.querySelector('#psDrawerNewCatInput');
      const val = inp.value.trim();
      if (!val) return B.showToast('추가할 카테고리 이름을 입력해 주세요.', 'error');
      if (val === '전체' || val === '미분류') return B.showToast(`"${val}"은 예약된 이름입니다.`, 'error');
      const cats = ensureOocDrawerCats();
      if (cats.includes(val)) return B.showToast(`"${val}" 카테고리가 이미 있습니다.`, 'error');
      cats.push(val);
      inp.value = '';
      B.saveState(false, 'immediate');
      renderDrawerSection();
      B.showToast(`"${val}" 카테고리를 추가했습니다!`, 'success');
    };

    rootEl.querySelector('#psDrawerAddCatBtn').addEventListener('click', addDrawerCategory);
    rootEl.querySelector('#psDrawerNewCatInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) addDrawerCategory();
    });

    rootEl.querySelector('#psDrawerFilterBar').addEventListener('click', async (e) => {
      const moveBtn = e.target.closest('[data-ps-drawer-move-cat]');
      if (moveBtn) {
        e.stopPropagation();
        const dir = moveBtn.dataset.psDrawerMoveCat === 'left' ? -1 : 1;
        const idx = parseInt(moveBtn.dataset.catIdx, 10);
        const cats = ensureOocDrawerCats();
        const nextIdx = idx + dir;
        if (idx >= 0 && nextIdx >= 0 && nextIdx < cats.length) {
          [cats[idx], cats[nextIdx]] = [cats[nextIdx], cats[idx]];
          B.saveState(false, 'immediate');
          renderDrawerSection();
        }
        return;
      }
      const delBtn = e.target.closest('[data-ps-drawer-del-cat]');
      if (delBtn) {
        e.stopPropagation();
        const cat = delBtn.dataset.psDrawerDelCat;
        const list = ensureOocDrawer();
        const usedCount = list.filter((x) => x.category === cat).length;
        if (usedCount > 0) {
          const ok = await B.showConfirm(
            `"${cat}" 카테고리를 삭제할까요?\n(이 카테고리에 들어있던 항목 ${usedCount}개는 지워지지 않고 '미분류'로 이동됩니다.)`,
            { title: '카테고리 삭제', okText: '삭제', danger: true }
          );
          if (!ok) return;
          list.forEach((x) => { if (x.category === cat) x.category = '미분류'; });
        }
        ensureGlobalArchiveContainers().oocDrawerCats = ensureOocDrawerCats().filter((c) => c !== cat);
        if (drawerFilterCat === cat) drawerFilterCat = '전체';
        B.saveState(false, 'immediate');
        renderDrawerSection();
        B.showToast(`"${cat}" 카테고리를 삭제했습니다.`);
        return;
      }
      const btn = e.target.closest('[data-ps-drawer-cat]');
      if (!btn) return;
      drawerFilterCat = btn.dataset.psDrawerCat;
      renderDrawerSection();
    });

    rootEl.querySelector('#psDrawerSearchInput').addEventListener('input', (e) => {
      drawerSearchQuery = e.target.value;
      renderDrawerSection();
    });

    rootEl.querySelector('#psToggleDrawerSortBtn').addEventListener('click', () => {
      drawerSortMode = !drawerSortMode;
      if (drawerSortMode) {
        drawerSelectMode = false;
        selectedDrawerIds.clear();
      }
      renderDrawerSection();
    });
    rootEl.querySelector('#psExitDrawerSortBtn').addEventListener('click', () => {
      drawerSortMode = false;
      renderDrawerSection();
    });
    B.attachGridSorter({
      containerEl: rootEl.querySelector('#psDrawerGrid'),
      itemSelector: '.ps-lore-card',
      idAttr: 'data-ps-drawer-card-id',
      isEnabled: () => drawerSortMode,
      onReorder: (srcId, targetId, placeAfter) => {
        if (B.reorderArrayById(ensureOocDrawer(), srcId, targetId, placeAfter)) {
          B.saveState(false, 'immediate');
          renderDrawerSection();
        }
      }
    });

    rootEl.querySelector('#psToggleDrawerSelectBtn').addEventListener('click', () => {
      drawerSelectMode = !drawerSelectMode;
      if (drawerSelectMode) drawerSortMode = false;
      else selectedDrawerIds.clear();
      renderDrawerSection();
    });

    rootEl.querySelector('#psDrawerSelectAllChk').addEventListener('change', (e) => {
      const shouldCheck = e.target.checked;
      rootEl.querySelectorAll('[data-ps-drawer-card-id]').forEach((card) => {
        const id = card.dataset.psDrawerCardId;
        if (shouldCheck) selectedDrawerIds.add(id);
        else selectedDrawerIds.delete(id);
      });
      renderDrawerSection();
    });

    rootEl.querySelector('#psDrawerBulkMoveBtn').addEventListener('click', () => {
      if (selectedDrawerIds.size === 0) return B.showToast('먼저 이동할 항목을 체크해 주세요.', 'error');
      const targetCat = rootEl.querySelector('#psDrawerBulkCatSelect').value || '미분류';
      let moved = 0;
      ensureOocDrawer().forEach((item) => {
        if (selectedDrawerIds.has(item.id)) {
          item.category = targetCat;
          moved += 1;
        }
      });
      B.saveState(false, 'immediate');
      renderDrawerSection();
      B.showToast(`선택한 ${moved}개 항목을 [${targetCat}] 카테고리로 일괄 이동했습니다!`, 'success');
    });

    rootEl.querySelector('#psDrawerBulkCopyBtn').addEventListener('click', async () => {
      if (selectedDrawerIds.size === 0) return B.showToast('먼저 복사할 항목을 체크해 주세요.', 'error');
      const picked = ensureOocDrawer().filter((x) => selectedDrawerIds.has(x.id));
      const combined = picked.map((x) => x.text).join('\n\n');
      const ok = await B.copyToClipboard(combined);
      B.showToast(ok ? `선택한 ${picked.length}개 항목 본문을 합쳐서 복사했습니다!` : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    rootEl.querySelector('#psDrawerBulkDeleteBtn').addEventListener('click', async () => {
      if (selectedDrawerIds.size === 0) return B.showToast('먼저 삭제할 항목을 체크해 주세요.', 'error');
      const count = selectedDrawerIds.size;
      const ok = await B.showConfirm(`선택한 서랍 항목 ${count}개를 한꺼번에 삭제할까요?`, {
        title: '서랍 일괄 삭제',
        okText: `${count}개 삭제`,
        danger: true
      });
      if (!ok) return;
      ensureGlobalArchiveContainers().oocDrawer = ensureOocDrawer().filter((x) => !selectedDrawerIds.has(x.id));
      selectedDrawerIds.clear();
      B.saveState(false, 'immediate');
      renderDrawerSection();
      B.showToast(`서랍 항목 ${count}개를 일괄 삭제했습니다.`);
    });

    rootEl.querySelector('#psDrawerGrid').addEventListener('click', async (e) => {
      if (drawerSelectMode) {
        const card = e.target.closest('[data-ps-drawer-card-id]');
        if (!card) return;
        const id = card.dataset.psDrawerCardId;
        if (selectedDrawerIds.has(id)) selectedDrawerIds.delete(id);
        else selectedDrawerIds.add(id);
        renderDrawerSection();
        return;
      }
      const btn = e.target.closest('[data-ps-drawer-action]');
      if (!btn) return;
      const list = ensureOocDrawer();
      const item = list.find((x) => x.id === btn.dataset.drawerId);
      if (!item) return;
      const act = btn.dataset.psDrawerAction;
      if (act === 'move-up' || act === 'move-down') {
        const visibleIds = [...rootEl.querySelectorAll('#psDrawerGrid [data-ps-drawer-card-id]')].map((el) => el.dataset.psDrawerCardId);
        if (B.stepArrayById(list, item.id, act === 'move-up' ? -1 : 1, visibleIds)) {
          B.saveState(false, 'immediate');
          renderDrawerSection();
        }
      } else if (act === 'copy') {
        const ok = await B.copyToClipboard(item.text);
        B.showToast(ok ? `"${item.title}" 복사 완료!` : '복사에 실패했습니다.', ok ? 'success' : 'error');
      } else if (act === 'edit') {
        openDrawerForm(item);
      } else if (act === 'delete') {
        const ok = await B.showConfirm(`"${item.title}" 항목을 서랍에서 삭제할까요?`, { title: '항목 삭제', okText: '삭제', danger: true });
        if (!ok) return;
        ensureGlobalArchiveContainers().oocDrawer = list.filter((x) => x.id !== item.id);
        B.saveState(false, 'immediate');
        renderDrawerSection();
        B.showToast('삭제했습니다.');
      }
    });


    /* --- 2.5 Sudden Event Gacha Events (세팅실 이관) --- */
    const addGachaGenre = () => {
      const inp = rootEl.querySelector('#psNewGenreInput');
      const val = inp.value.trim();
      if (!val) return B.showToast('추가할 장르 이름을 입력해 주세요.', 'error');
      const genres = ensureGlobalGachaCats().gachaGenres;
      if (genres.includes(val)) return B.showToast(`"${val}" 장르가 이미 있습니다.`, 'error');
      genres.push(val);
      ensureWorkGachaData().genre = val;
      inp.value = '';
      B.saveState(false, 'immediate');
      renderGachaGenreChips(val);
      B.showToast(`"${val}" 장르를 추가했습니다!`, 'success');
    };

    rootEl.querySelector('#psAddGenreBtn').addEventListener('click', addGachaGenre);
    rootEl.querySelector('#psNewGenreInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) addGachaGenre();
    });

    rootEl.querySelector('#psGenreChipRow').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-ps-del-genre]');
      if (delBtn) {
        e.stopPropagation();
        const g = delBtn.dataset.psDelGenre;
        const genres = ensureGlobalGachaCats().gachaGenres;
        if (genres.length <= 1) return B.showToast('최소 1개 이상의 장르가 필요합니다.', 'error');
        ensureGlobalGachaCats().gachaGenres = genres.filter((x) => x !== g);
        const lab = ensureWorkGachaData();
        if (lab.genre === g) lab.genre = ensureGlobalGachaCats().gachaGenres[0];
        B.saveState(false, 'immediate');
        renderGachaGenreChips(lab.genre);
        B.showToast(`"${g}" 장르를 삭제했습니다.`);
        return;
      }
      const btn = e.target.closest('[data-ps-genre]');
      if (!btn) return;
      const g = btn.dataset.psGenre;
      ensureWorkGachaData().genre = g;
      renderGachaGenreChips(g);
      B.saveState(false, 'immediate');
    });

    const addGachaMood = () => {
      const inp = rootEl.querySelector('#psNewMoodInput');
      const val = inp.value.trim();
      if (!val) return B.showToast('추가할 분위기 이름을 입력해 주세요.', 'error');
      if (val === '전체 랜덤') return B.showToast('"전체 랜덤"은 기본 고정 항목입니다.', 'error');
      const moods = ensureGlobalGachaCats().gachaMoods;
      if (moods.includes(val)) return B.showToast(`"${val}" 분위기가 이미 있습니다.`, 'error');
      moods.push(val);
      ensureWorkGachaData().mood = val;
      inp.value = '';
      B.saveState(false, 'immediate');
      renderGachaMoodChips(val);
      B.showToast(`"${val}" 분위기를 추가했습니다!`, 'success');
    };

    rootEl.querySelector('#psAddMoodBtn').addEventListener('click', addGachaMood);
    rootEl.querySelector('#psNewMoodInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) addGachaMood();
    });

    rootEl.querySelector('#psMoodChipRow').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-ps-del-mood]');
      if (delBtn) {
        e.stopPropagation();
        const m = delBtn.dataset.psDelMood;
        ensureGlobalGachaCats().gachaMoods = ensureGlobalGachaCats().gachaMoods.filter((x) => x !== m);
        const lab = ensureWorkGachaData();
        if (lab.mood === m) lab.mood = ensureGlobalGachaCats().gachaMoods[0] || '전체 랜덤';
        B.saveState(false, 'immediate');
        renderGachaMoodChips(lab.mood);
        B.showToast(`"${m}" 분위기를 삭제했습니다.`);
        return;
      }
      const btn = e.target.closest('[data-ps-mood]');
      if (!btn) return;
      const mood = btn.dataset.psMood;
      ensureWorkGachaData().mood = mood;
      renderGachaMoodChips(mood);
      B.saveState(false, 'immediate');
    });

    rootEl.querySelector('#psGachaOutput').addEventListener('input', (e) => {
      ensureWorkGachaData().gachaOutput = e.target.value;
      renderGachaOocQuickBar();
      B.saveState(false, 'debounce');
    });

    rootEl.querySelector('#psOocQuickBar').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-ps-quick-ooc]');
      if (!btn) return;
      const idx = parseInt(btn.dataset.psQuickOoc, 10);
      const oocs = extractOocBlocks(rootEl.querySelector('#psGachaOutput').value);
      if (!oocs[idx]) return;
      const ok = await B.copyToClipboard(oocs[idx]);
      B.showToast(ok ? `이벤트 ${idx + 1} OOC 지시문을 복사했습니다!` : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    rootEl.querySelector('#psOfflineRollBtn').addEventListener('click', () => {
      const lab = ensureWorkGachaData();
      const genre = lab.genre || ensureGlobalGachaCats().gachaGenres[0] || '로맨스';
      const mood = lab.mood || '전체 랜덤';
      const allItems = Object.values(OFFLINE_EVENTS).flat();
      const genrePool = OFFLINE_EVENTS[genre] || allItems;

      let pool = mood === '전체 랜덤'
        ? genrePool
        : genrePool.filter((item) => item.mood === mood);

      if (pool.length === 0) {
        pool = allItems.filter((item) => item.mood === mood);
        if (pool.length === 0) pool = genrePool;
      }

      const candidates = pool.length > 1 ? pool.filter((item) => item.text !== lastOfflineText) : pool;
      const pickedObj = candidates[Math.floor(Math.random() * candidates.length)];
      const picked = pickedObj.text;
      const toneLabel = mood === '전체 랜덤' ? pickedObj.mood : mood;
      lastOfflineText = picked;

      const formatted = `[랜덤 돌발 이벤트 · ${genre} / ${toneLabel}]\n상황: ${picked}\n\n[OOC: 다음 턴부터 ${picked}이 자연스럽게 벌어지도록 전개하며 전체 분위기는 '${toneLabel}' 톤으로 맞출 것. ${GACHA_OOC_FOOTER}]`;
      rootEl.querySelector('#psGachaOutput').value = formatted;
      lab.gachaOutput = formatted;
      renderGachaOocQuickBar();
      B.saveState(false, 'immediate');
      B.showToast(`🎲 [${genre} · ${toneLabel}] 돌발 이벤트를 뽑았습니다! [📋 OOC만 복사]로 바로 투입해 보세요.`, 'success');
    });

    rootEl.querySelector('#psCopyGachaPromptBtn').addEventListener('click', async () => {
      const work = B.getActiveWork();
      const lab = ensureWorkGachaData(work);
      const promptText = buildGachaPrompt({
        genre: lab.genre || ensureGlobalGachaCats().gachaGenres[0] || '로맨스',
        mood: lab.mood || '전체 랜덤',
        keyword: rootEl.querySelector('#psKeywordInput').value,
        useNote: rootEl.querySelector('#psUseNoteChk').checked,
        currentNote: work.currentNote || ''
      });
      const ok = await B.copyToClipboard(promptText);
      B.showToast(ok ? '돌발 이벤트 생성 프롬프트를 복사했습니다!' : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    rootEl.querySelector('#psAiRollBtn').addEventListener('click', async () => {
      const work = B.getActiveWork();
      const lab = ensureWorkGachaData(work);
      const btn = rootEl.querySelector('#psAiRollBtn');
      const spinner = rootEl.querySelector('#psGachaSpinner');
      btn.disabled = true;
      spinner.classList.remove('hidden');
      try {
        const promptText = buildGachaPrompt({
          genre: lab.genre || ensureGlobalGachaCats().gachaGenres[0] || '로맨스',
          mood: lab.mood || '전체 랜덤',
          keyword: rootEl.querySelector('#psKeywordInput').value,
          useNote: rootEl.querySelector('#psUseNoteChk').checked,
          currentNote: work.currentNote || ''
        });
        const out = await B.callGeminiAPI(promptText, null, { rawOutput: true });
        const targetWork = B.getState().works.find((w) => w.id === work.id) || work;
        ensureWorkGachaData(targetWork).gachaOutput = out.trim();
        B.saveState(false, 'immediate');
        if (B.getActiveWork().id === work.id) {
          rootEl.querySelector('#psGachaOutput').value = out.trim();
          renderGachaOocQuickBar();
        }
        B.showToast('✨ 맞춤 돌발 이벤트 3종 생성 완료!', 'success');
      } catch (err) {
        B.showToast(`생성 실패: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        spinner.classList.add('hidden');
      }
    });

    rootEl.querySelector('#psCopyOocOnlyBtn').addEventListener('click', async () => {
      const txt = rootEl.querySelector('#psGachaOutput').value.trim();
      if (!txt) return B.showToast('복사할 이벤트가 비어 있습니다.', 'error');
      const oocs = extractOocBlocks(txt);
      if (oocs.length === 0) {
        return B.showToast('[OOC: ...] 형식을 찾지 못했습니다. 전체 복사를 이용해 주세요.', 'error');
      }
      const ok = await B.copyToClipboard(oocs[0]);
      if (!ok) return B.showToast('복사에 실패했습니다.', 'error');
      if (oocs.length > 1) {
        B.showToast('이벤트 1 OOC를 복사했습니다! (2·3번은 위 초록 버튼으로 바로 복사 가능)', 'success');
      } else {
        B.showToast('채팅 투입용 [OOC: ...] 지시문만 깔끔하게 복사했습니다!', 'success');
      }
    });

    rootEl.querySelector('#psCopyGachaOutBtn').addEventListener('click', async () => {
      const txt = rootEl.querySelector('#psGachaOutput').value.trim();
      if (!txt) return B.showToast('복사할 이벤트가 비어 있습니다.', 'error');
      const ok = await B.copyToClipboard(txt);
      B.showToast(ok ? '이벤트 전체 내용을 복사했습니다!' : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    rootEl.querySelector('#psSaveEventBtn').addEventListener('click', () => {
      const txt = rootEl.querySelector('#psGachaOutput').value.trim();
      if (!txt) return B.showToast('저장할 이벤트 내용이 비어 있습니다.', 'error');
      const lab = ensureWorkGachaData();
      const tag = `${lab.genre || '로맨스'} · ${lab.mood}`;
      const lines = txt.split('\n').map((l) => l.trim()).filter(Boolean);
      const summaryLine = lines.find((l) => l.startsWith('상황:')) || lines[0] || '저장된 이벤트';
      const title = summaryLine.replace(/^(상황:\s*|\[.*?\]\s*)/, '').slice(0, 28) || '저장된 이벤트';
      lab.savedEvents.push({ id: B.uid('ev'), tag, title, text: txt });
      B.saveState(false, 'immediate');
      renderSavedGachaEvents();
      B.showToast('전개 보관함에 저장했습니다!', 'success');
    });

    rootEl.querySelector('#psSavedEventsList').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-ps-ev-act]');
      if (!btn) return;
      const lab = ensureWorkGachaData();
      const item = lab.savedEvents.find((x) => x.id === btn.dataset.evId);
      if (!item) return;
      const act = btn.dataset.psEvAct;
      if (act === 'copy-ooc') {
        const oocs = extractOocBlocks(item.text);
        const targetText = oocs.length > 0 ? oocs.join('\n\n') : item.text;
        const ok = await B.copyToClipboard(targetText);
        B.showToast(ok ? (oocs.length > 0 ? 'OOC 지시문만 복사 완료!' : '전체 내용 복사 완료!') : '복사에 실패했습니다.', ok ? 'success' : 'error');
      } else if (act === 'copy') {
        const ok = await B.copyToClipboard(item.text);
        B.showToast(ok ? '이벤트 전체 복사 완료!' : '복사에 실패했습니다.', ok ? 'success' : 'error');
      } else if (act === 'load') {
        rootEl.querySelector('#psGachaOutput').value = item.text;
        lab.gachaOutput = item.text;
        renderGachaOocQuickBar();
        B.saveState(false, 'immediate');
      } else if (act === 'delete') {
        lab.savedEvents = lab.savedEvents.filter((x) => x.id !== item.id);
        B.saveState(false, 'immediate');
        renderSavedGachaEvents();
      }
    });

    /* --- 3. Shared Personas Events --- */
    const openSpForm = (item = null) => {
      const box = rootEl.querySelector('#psSpFormBox');
      const groups = ensureSharedPersonaGroups();
      editingSpId = item ? item.id : null;
      rootEl.querySelector('#psSpFormTitle').textContent = item ? '✏️ 공용 페르소나 수정' : '➕ 새 공용 페르소나 등록';
      const defaultGrp = item
        ? (item.group || '미분류')
        : (spFilterGroup !== '전체' && spFilterGroup !== '미분류' && groups.includes(spFilterGroup) ? spFilterGroup : (groups[0] || '미분류'));
      populateCategorySelect(rootEl.querySelector('#psSpGroupInput'), groups, defaultGrp);
      rootEl.querySelector('#psSpTitleInput').value = item ? item.title : '';
      rootEl.querySelector('#psSpNoteInput').value = item ? (item.note || '') : '';
      rootEl.querySelector('#psSpTextInput').value = item ? item.text : '';
      box.classList.remove('hidden');
      rootEl.querySelector('#psSpTitleInput').focus();
    };

    rootEl.querySelector('#psToggleSpFormBtn').addEventListener('click', () => {
      const box = rootEl.querySelector('#psSpFormBox');
      if (!box.classList.contains('hidden') && !editingSpId) {
        box.classList.add('hidden');
      } else {
        openSpForm(null);
      }
    });

    rootEl.querySelector('#psCancelSpFormBtn').addEventListener('click', () => {
      editingSpId = null;
      rootEl.querySelector('#psSpFormBox').classList.add('hidden');
    });

    rootEl.querySelector('#psSaveSpBtn').addEventListener('click', () => {
      const group = rootEl.querySelector('#psSpGroupInput').value || '미분류';
      const title = rootEl.querySelector('#psSpTitleInput').value.trim();
      const note = rootEl.querySelector('#psSpNoteInput').value.trim();
      const text = rootEl.querySelector('#psSpTextInput').value.trim();
      if (!title || !text) return B.showToast('이름과 본문을 모두 입력해 주세요.', 'error');

      const list = ensureSharedPersonas();
      if (editingSpId) {
        const target = list.find((x) => x.id === editingSpId);
        if (target) {
          target.group = group;
          target.title = title;
          target.note = note;
          target.text = text;
        }
        B.showToast(`"${title}" 페르소나를 수정했습니다.`, 'success');
      } else {
        list.push({ id: B.uid('spn'), group, title, note, text });
        B.showToast(`"${title}" 공용 페르소나를 저장했습니다!`, 'success');
      }
      editingSpId = null;
      rootEl.querySelector('#psSpFormBox').classList.add('hidden');
      B.saveState(false, 'immediate');
      renderSharedPersonaSection();
    });

    const addSpGroup = () => {
      const inp = rootEl.querySelector('#psSpNewGroupInput');
      const val = inp.value.trim();
      if (!val) return B.showToast('추가할 카테고리 이름을 입력해 주세요.', 'error');
      if (val === '전체' || val === '미분류') return B.showToast(`"${val}"은 예약된 이름입니다.`, 'error');
      const groups = ensureSharedPersonaGroups();
      if (groups.includes(val)) return B.showToast(`"${val}" 카테고리가 이미 있습니다.`, 'error');
      groups.push(val);
      inp.value = '';
      B.saveState(false, 'immediate');
      renderSharedPersonaSection();
      B.showToast(`"${val}" 카테고리를 추가했습니다!`, 'success');
    };

    rootEl.querySelector('#psSpAddGroupBtn').addEventListener('click', addSpGroup);
    rootEl.querySelector('#psSpNewGroupInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) addSpGroup();
    });

    rootEl.querySelector('#psSpFilterBar').addEventListener('click', async (e) => {
      const moveBtn = e.target.closest('[data-ps-sp-move-group]');
      if (moveBtn) {
        e.stopPropagation();
        const dir = moveBtn.dataset.psSpMoveGroup === 'left' ? -1 : 1;
        const idx = parseInt(moveBtn.dataset.grpIdx, 10);
        const groups = ensureSharedPersonaGroups();
        const nextIdx = idx + dir;
        if (idx >= 0 && nextIdx >= 0 && nextIdx < groups.length) {
          [groups[idx], groups[nextIdx]] = [groups[nextIdx], groups[idx]];
          B.saveState(false, 'immediate');
          renderSharedPersonaSection();
        }
        return;
      }
      const delBtn = e.target.closest('[data-ps-sp-del-group]');
      if (delBtn) {
        e.stopPropagation();
        const grp = delBtn.dataset.psSpDelGroup;
        const list = ensureSharedPersonas();
        const usedCount = list.filter((x) => x.group === grp).length;
        if (usedCount > 0) {
          const ok = await B.showConfirm(
            `"${grp}" 카테고리를 삭제할까요?\n(이 카테고리에 들어있던 페르소나 ${usedCount}개는 지워지지 않고 '미분류'로 이동됩니다.)`,
            { title: '카테고리 삭제', okText: '삭제', danger: true }
          );
          if (!ok) return;
          list.forEach((x) => { if (x.group === grp) x.group = '미분류'; });
        }
        ensureGlobalArchiveContainers().sharedPersonaGroups = ensureSharedPersonaGroups().filter((g) => g !== grp);
        if (spFilterGroup === grp) spFilterGroup = '전체';
        B.saveState(false, 'immediate');
        renderSharedPersonaSection();
        B.showToast(`"${grp}" 카테고리를 삭제했습니다.`);
        return;
      }
      const btn = e.target.closest('[data-ps-sp-group]');
      if (!btn) return;
      spFilterGroup = btn.dataset.psSpGroup;
      renderSharedPersonaSection();
    });

    rootEl.querySelector('#psSpSearchInput').addEventListener('input', (e) => {
      spSearchQuery = e.target.value;
      renderSharedPersonaSection();
    });

    rootEl.querySelector('#psToggleSpSortBtn').addEventListener('click', () => {
      spSortMode = !spSortMode;
      if (spSortMode) {
        spSelectMode = false;
        selectedSpIds.clear();
      }
      renderSharedPersonaSection();
    });
    rootEl.querySelector('#psExitSpSortBtn').addEventListener('click', () => {
      spSortMode = false;
      renderSharedPersonaSection();
    });
    B.attachGridSorter({
      containerEl: rootEl.querySelector('#psSpGrid'),
      itemSelector: '.ps-lore-card',
      idAttr: 'data-ps-sp-card-id',
      isEnabled: () => spSortMode,
      onReorder: (srcId, targetId, placeAfter) => {
        if (B.reorderArrayById(ensureSharedPersonas(), srcId, targetId, placeAfter)) {
          B.saveState(false, 'immediate');
          renderSharedPersonaSection();
        }
      }
    });

    rootEl.querySelector('#psToggleSpSelectBtn').addEventListener('click', () => {
      spSelectMode = !spSelectMode;
      if (spSelectMode) spSortMode = false;
      else selectedSpIds.clear();
      renderSharedPersonaSection();
    });

    rootEl.querySelector('#psSpSelectAllChk').addEventListener('change', (e) => {
      const shouldCheck = e.target.checked;
      rootEl.querySelectorAll('[data-ps-sp-card-id]').forEach((card) => {
        const id = card.dataset.psSpCardId;
        if (shouldCheck) selectedSpIds.add(id);
        else selectedSpIds.delete(id);
      });
      renderSharedPersonaSection();
    });

    rootEl.querySelector('#psSpBulkMoveBtn').addEventListener('click', () => {
      if (selectedSpIds.size === 0) return B.showToast('먼저 이동할 페르소나를 체크해 주세요.', 'error');
      const targetGrp = rootEl.querySelector('#psSpBulkCatSelect').value || '미분류';
      let moved = 0;
      ensureSharedPersonas().forEach((item) => {
        if (selectedSpIds.has(item.id)) {
          item.group = targetGrp;
          moved += 1;
        }
      });
      B.saveState(false, 'immediate');
      renderSharedPersonaSection();
      B.showToast(`선택한 ${moved}개 페르소나를 [${targetGrp}] 카테고리로 일괄 이동했습니다!`, 'success');
    });

    rootEl.querySelector('#psSpBulkDeleteBtn').addEventListener('click', async () => {
      if (selectedSpIds.size === 0) return B.showToast('먼저 삭제할 페르소나를 체크해 주세요.', 'error');
      const count = selectedSpIds.size;
      const ok = await B.showConfirm(`선택한 공용 페르소나 ${count}개를 한꺼번에 삭제할까요?`, {
        title: '공용 페르소나 일괄 삭제',
        okText: `${count}개 삭제`,
        danger: true
      });
      if (!ok) return;
      ensureGlobalArchiveContainers().sharedPersonas = ensureSharedPersonas().filter((x) => !selectedSpIds.has(x.id));
      selectedSpIds.clear();
      B.saveState(false, 'immediate');
      renderSharedPersonaSection();
      B.showToast(`공용 페르소나 ${count}개를 일괄 삭제했습니다.`);
    });

    rootEl.querySelector('#psSpGrid').addEventListener('click', async (e) => {
      if (spSelectMode) {
        const card = e.target.closest('[data-ps-sp-card-id]');
        if (!card) return;
        const id = card.dataset.psSpCardId;
        if (selectedSpIds.has(id)) selectedSpIds.delete(id);
        else selectedSpIds.add(id);
        renderSharedPersonaSection();
        return;
      }
      const btn = e.target.closest('[data-ps-shared-action]');
      if (!btn) return;
      const list = ensureSharedPersonas();
      const item = list.find((x) => x.id === btn.dataset.sharedId);
      if (!item) return;
      const act = btn.dataset.psSharedAction;
      if (act === 'move-up' || act === 'move-down') {
        const visibleIds = [...rootEl.querySelectorAll('#psSpGrid [data-ps-sp-card-id]')].map((el) => el.dataset.psSpCardId);
        if (B.stepArrayById(list, item.id, act === 'move-up' ? -1 : 1, visibleIds)) {
          B.saveState(false, 'immediate');
          renderSharedPersonaSection();
        }
      } else if (act === 'copy') {
        const ok = await B.copyToClipboard(item.text);
        B.showToast(ok ? `"${item.title}" 복사 완료!` : '복사에 실패했습니다.', ok ? 'success' : 'error');
      } else if (act === 'send-conv') {
        const pd = ensureWorkPluginData().persona;
        pd.master = item.text;
        rootEl.querySelector('#psMasterInput').value = item.text;
        B.saveState(false, 'immediate');
        updatePersonaBadges();
        switchSubTab('persona');
        B.showToast(`"${item.title}"을 작품별 변환기 마스터 칸으로 보냈습니다!`, 'success');
      } else if (act === 'edit') {
        openSpForm(item);
      } else if (act === 'delete') {
        const ok = await B.showConfirm(`"${item.title}" 공용 페르소나를 삭제할까요?`, { title: '페르소나 삭제', okText: '삭제', danger: true });
        if (!ok) return;
        ensureGlobalArchiveContainers().sharedPersonas = list.filter((x) => x.id !== item.id);
        B.saveState(false, 'immediate');
        renderSharedPersonaSection();
        B.showToast('삭제했습니다.');
      }
    });

    /* --- 4. Work-specific Persona Converter Events --- */
    rootEl.querySelector('#psMasterInput').addEventListener('input', (e) => {
      ensureWorkPluginData().persona.master = e.target.value;
      B.saveState(false, 'debounce');
      updatePersonaBadges();
    });

    rootEl.querySelector('#psTargetChars').addEventListener('input', () => {
      updatePersonaBadges();
      B.saveState(false, 'debounce');
    });

    rootEl.querySelector('#psConvertMode').addEventListener('change', (e) => {
      ensureWorkPluginData().persona.mode = e.target.value;
      B.saveState(false, 'immediate');
    });

    rootEl.querySelector('#psOutputInput').addEventListener('input', (e) => {
      ensureWorkPluginData().persona.output = e.target.value;
      B.saveState(false, 'debounce');
      updatePersonaBadges();
    });

    rootEl.addEventListener('click', (e) => {
      const pBtn = e.target.closest('[data-ps-preset]');
      if (!pBtn) return;
      const [charsStr, mode] = pBtn.dataset.psPreset.split('|');
      const pd = ensureWorkPluginData().persona;
      pd.targetChars = parseInt(charsStr, 10) || 500;
      pd.mode = mode;
      rootEl.querySelector('#psTargetChars').value = pd.targetChars;
      rootEl.querySelector('#psConvertMode').value = pd.mode;
      B.saveState(false, 'immediate');
      updatePersonaBadges();
      B.showToast(`${pd.targetChars}자 변환 프리셋을 적용했습니다.`);
    });

    rootEl.querySelector('#psCopyManualPromptBtn').addEventListener('click', async () => {
      const master = rootEl.querySelector('#psMasterInput').value.trim();
      if (!master) return B.showToast('먼저 마스터 페르소나를 입력해 주세요.', 'error');
      const target = parseInt(rootEl.querySelector('#psTargetChars').value, 10) || 500;
      const mode = rootEl.querySelector('#psConvertMode').value;
      const promptText = buildPersonaPrompt(master, target, mode);
      const ok = await B.copyToClipboard(promptText);
      B.showToast(ok ? `${target}자 페르소나 변환 프롬프트를 복사했습니다!` : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    rootEl.querySelector('#psRunConvertBtn').addEventListener('click', async () => {
      const work = B.getActiveWork();
      const master = rootEl.querySelector('#psMasterInput').value.trim();
      if (!master) return B.showToast('먼저 마스터 페르소나를 입력해 주세요.', 'error');
      const target = parseInt(rootEl.querySelector('#psTargetChars').value, 10) || 500;
      const mode = rootEl.querySelector('#psConvertMode').value;

      const btn = rootEl.querySelector('#psRunConvertBtn');
      const spinner = rootEl.querySelector('#psConvertSpinner');
      btn.disabled = true;
      spinner.classList.remove('hidden');
      try {
        const promptText = buildPersonaPrompt(master, target, mode);
        const result = await B.callGeminiAPI(promptText, null, { rawOutput: true });
        const cleaned = mode === 'ko-bullet' ? B.cleanForbiddenSymbols(result) : result.trim();
        const targetWork = B.getState().works.find((w) => w.id === work.id) || work;
        if (!targetWork.pluginData) targetWork.pluginData = {};
        if (!targetWork.pluginData.persona) targetWork.pluginData.persona = { master, targetChars: target, mode, output: '', slots: [] };
        targetWork.pluginData.persona.output = cleaned;
        B.saveState(false, 'immediate');
        if (B.getActiveWork().id === work.id) {
          rootEl.querySelector('#psOutputInput').value = cleaned;
          updatePersonaBadges();
        }
        B.showToast(`페르소나 변환 완료! (${cleaned.length} / ${target}자)`, 'success');
      } catch (err) {
        B.showToast(`변환 실패: ${err.message}`, 'error');
      } finally {
        btn.disabled = false;
        spinner.classList.add('hidden');
      }
    });

    rootEl.querySelector('#psCopyOutputBtn').addEventListener('click', async () => {
      const text = rootEl.querySelector('#psOutputInput').value.trim();
      if (!text) return B.showToast('복사할 변환 결과가 비어 있습니다.', 'error');
      const ok = await B.copyToClipboard(text);
      B.showToast(ok ? '변환된 페르소나를 복사했습니다!' : '복사에 실패했습니다.', ok ? 'success' : 'error');
    });

    rootEl.querySelector('#psCleanOutputBtn').addEventListener('click', () => {
      const box = rootEl.querySelector('#psOutputInput');
      if (!box.value.trim()) return B.showToast('세탁할 내용이 없습니다.', 'error');
      const cleaned = B.cleanForbiddenSymbols(box.value);
      box.value = cleaned;
      ensureWorkPluginData().persona.output = cleaned;
      B.saveState(false, 'immediate');
      updatePersonaBadges();
      B.showToast('금지 기호와 줄 끝 마침표를 정리했습니다!', 'success');
    });

    rootEl.querySelector('#psSaveSlotBtn').addEventListener('click', () => {
      const text = rootEl.querySelector('#psOutputInput').value.trim();
      if (!text) return B.showToast('저장할 변환 결과가 비어 있습니다.', 'error');
      const modeMap = { 'ko-bullet': '개조식', 'ko-prose': '서술형', 'en-compact': '영문본' };
      const modeLabel = modeMap[rootEl.querySelector('#psConvertMode').value] || '버전';
      const label = `${text.length}자 ${modeLabel}`;
      const pd = ensureWorkPluginData().persona;
      if (!Array.isArray(pd.slots)) pd.slots = [];
      pd.slots.push({ id: B.uid('ps'), label, text });
      B.saveState(false, 'immediate');
      renderPersonaSlots();
      B.showToast(`"${label}" 슬롯으로 저장했습니다!`, 'success');
    });

    rootEl.querySelector('#psSlotList').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-ps-slot-action]');
      if (!btn) return;
      const pd = ensureWorkPluginData().persona;
      const slot = (pd.slots || []).find((s) => s.id === btn.dataset.slotId);
      if (!slot) return;
      const act = btn.dataset.psSlotAction;
      if (act === 'copy') {
        const ok = await B.copyToClipboard(slot.text);
        B.showToast(ok ? `"${slot.label}" 복사 완료!` : '복사에 실패했습니다.', ok ? 'success' : 'error');
      } else if (act === 'load') {
        rootEl.querySelector('#psOutputInput').value = slot.text;
        pd.output = slot.text;
        B.saveState(false, 'immediate');
        updatePersonaBadges();
        B.showToast('편집창으로 불러왔습니다.');
      } else if (act === 'delete') {
        pd.slots = pd.slots.filter((s) => s.id !== slot.id);
        B.saveState(false, 'immediate');
        renderPersonaSlots();
      }
    });
  }

  /* ---------- Register Tab into Studio ---------- */
  B.registerTab({
    id: 'persona',
    label: '🎛️ 세팅실',
    mount(panelEl) {
      injectStyles();
      renderSkeleton(panelEl);
      bindEvents();
      renderAll();
    },
    onActivate() {
      renderAll();
    },
    onWorkChange() {
      renderAll();
    },
    onStateReload() {
      renderAll();
    }
  });
})();
