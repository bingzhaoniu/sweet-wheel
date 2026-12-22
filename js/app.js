// 甜蜜审判大转盘 · 核心交互与物理引擎
(function () {
  'use strict';

  const STORAGE_KEYS = {
    CUSTOM_ITEMS: 'spw_custom_items_v1',
    DISABLED_IDS: 'spw_disabled_ids_v1',
    LEDGER: 'spw_ledger_v1',
    NO_REPEAT: 'spw_no_repeat_v1',
    MERCY_SLICE: 'spw_mercy_slice_v1'
  };

  // ==================== 全局状态 ====================
  const state = {
    categories: [],
    disabledIds: new Set(),
    drawnIds: new Set(),
    ledger: [],

    mode: 'two-stage',       // 'two-stage' | 'category' | 'chaos'
    twoStageStep: 1,         // 1: 定刑种, 2: 抽具体惩罚
    selectedCatId: 'money',
    chaosPool: [],

    noRepeat: false,
    mercySlice: false,

    // 转盘当前扇区与物理量
    slices: [],
    wheelAngle: 0,
    omega: 0,
    isSpinning: false,
    activeSliceIdx: 0,

    // 拨片弹簧物理
    clapperAngle: 0,
    clapperVel: 0,

    // 蓄力状态
    isCharging: false,
    chargeStart: 0,
    chargeRatio: 0,

    // 手势拨盘状态
    isDraggingWheel: false,
    dragStartAngle: 0,
    lastPointerAngle: 0,
    totalDragRad: 0,
    velocitySamples: [],

    // 当前开奖结果与求饶硬币状态
    currentResult: null,
    currentStamped: false,
    coinFlippedThisTurn: false,
    isDoublePenaltyTurn: false,
    pendingExtraSpin: false,

    // 倒计时器
    timerTotalSec: 0,
    timerRemainSec: 0,
    timerInterval: null,

    // 题库弹窗当前筛选
    poolFilterCat: 'all',

    // 跑马灯相位
    marqueeTick: 0
  };

  // ==================== DOM 引用 ====================
  const els = {};
  function cacheDom() {
    const ids = [
      'confettiCanvas', 'soundToggleBtn', 'soundIcon', 'openPoolBtn', 'poolCountBadge',
      'scrollToLedgerBtn', 'ledgerCountBadge', 'contextBar', 'pointerHud', 'hudTag', 'hudText',
      'wheelCabinet', 'marqueeRing', 'wheelClapper', 'wheelCanvas', 'centerSpinBtn',
      'chargeRingBar', 'hubMainText', 'hubSubText', 'powerMeter', 'powerMeterFill',
      'powerMeterLabel', 'mainSpinBtn', 'mainSpinBtnText', 'quickActionBtn', 'quickActionText',
      'sideEmoji', 'sideTitle', 'sideSubtitle', 'catMiniGrid', 'noRepeatToggle',
      'mercySliceToggle', 'drawnResetRow', 'drawnCountInfo', 'resetDrawnBtn',
      'ledgerSection', 'clearDoneLedgerBtn', 'ledgerList',
      'resultModal', 'decreeCard', 'closeResultBtn', 'doublePenaltyBanner',
      'resCategoryPill', 'resStars', 'resultModalTitle', 'resFullText', 'decreeStamp',
      'timerWidget', 'timerDisplay', 'timerStartBtn', 'timerResetBtn',
      'mercyCoinBox', 'mercyCoinVisual', 'mercyCoinStatus', 'flipCoinBtn',
      'acceptStampBtn', 'makePosterBtn', 'copyTextBtn', 'spinAgainBtn',
      'posterModal', 'closePosterBtn', 'posterPreviewImg', 'downloadPosterLink',
      'poolModal', 'closePoolBtn', 'poolFilterTabs', 'addCustomForm',
      'customCatSelect', 'customTextInput', 'poolItemsList', 'poolSummaryText',
      'toggleAllCatBtn', 'resetDefaultPoolBtn', 'toastContainer'
    ];
    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
  }

  // ==================== 数据初始化与持久化 ====================
  function loadStateFromStorage() {
    // 深拷贝默认题库
    state.categories = JSON.parse(JSON.stringify(window.DEFAULT_CATEGORIES));

    // 合并自定义惩罚
    try {
      const customList = JSON.parse(localStorage.getItem(STORAGE_KEYS.CUSTOM_ITEMS) || '[]');
      if (Array.isArray(customList)) {
        customList.forEach((cItem) => {
          const cat = state.categories.find((c) => c.id === cItem.categoryId);
          if (cat && cItem.text) {
            cat.items.push({
              id: cItem.id,
              short: cItem.short || makeShortLabel(cat.emoji, cItem.text),
              text: cItem.text,
              stars: cItem.stars || 4,
              isCustom: true
            });
          }
        });
      }
    } catch (_) {}

    // 禁用项
    try {
      const dis = JSON.parse(localStorage.getItem(STORAGE_KEYS.DISABLED_IDS) || '[]');
      if (Array.isArray(dis)) state.disabledIds = new Set(dis);
    } catch (_) {}

    // 账本
    try {
      const savedLedger = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEDGER) || '[]');
      if (Array.isArray(savedLedger)) state.ledger = savedLedger;
    } catch (_) {}

    state.noRepeat = localStorage.getItem(STORAGE_KEYS.NO_REPEAT) === '1';
    state.mercySlice = localStorage.getItem(STORAGE_KEYS.MERCY_SLICE) === '1';

    els.noRepeatToggle.checked = state.noRepeat;
    els.mercySliceToggle.checked = state.mercySlice;
    updateSoundIcon();
  }

  function saveCustomItems() {
    const customList = [];
    state.categories.forEach((cat) => {
      cat.items.forEach((item) => {
        if (item.isCustom) {
          customList.push({
            id: item.id,
            categoryId: cat.id,
            short: item.short,
            text: item.text,
            stars: item.stars
          });
        }
      });
    });
    localStorage.setItem(STORAGE_KEYS.CUSTOM_ITEMS, JSON.stringify(customList));
  }

  function saveDisabledIds() {
    localStorage.setItem(STORAGE_KEYS.DISABLED_IDS, JSON.stringify(Array.from(state.disabledIds)));
  }

  function saveLedger() {
    localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify(state.ledger));
  }

  function makeShortLabel(emoji, text) {
    const clean = text.replace(/[“”"'，。！？、：\s]/g, '');
    const core = Array.from(clean).slice(0, 6).join('');
    return `${emoji} ${core}`;
  }

  // ==================== 辅助查询 ====================
  function getCategory(catId) {
    return state.categories.find((c) => c.id === catId) || state.categories[0];
  }

  function getAvailableItemsForCategory(cat, ignoreNoRepeat = false) {
    return cat.items.filter((item) => {
      if (state.disabledIds.has(item.id)) return false;
      if (!ignoreNoRepeat && state.noRepeat && state.drawnIds.has(item.id)) return false;
      return true;
    });
  }

  function getTotalEnabledCount() {
    let enabled = 0;
    let total = 0;
    state.categories.forEach((cat) => {
      cat.items.forEach((it) => {
        total++;
        if (!state.disabledIds.has(it.id)) enabled++;
      });
    });
    return { enabled, total };
  }

  // ==================== 构建当前转盘扇区 ====================
  function createMercySlice() {
    return {
      id: '__mercy__',
      isMercy: true,
      short: '🏅 免死金牌',
      text: '天选锦鲤降临！触发【免死金牌】，本轮惩罚直接免除，逃过一劫！',
      stars: 0,
      bg: '#FACC15',
      fg: '#451A03',
      categoryId: 'mercy',
      categoryName: '免死金牌',
      categoryEmoji: '🏅',
      categorySubtitle: '小满大人特赦 · 本次免罚',
      badgeColor: '#D97706',
      confetti: ['🏅', '🎉', '✨', '🍀', '👑']
    };
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function refreshChaosPool() {
    let allAvail = [];
    state.categories.forEach((cat) => {
      const items = getAvailableItemsForCategory(cat);
      items.forEach((it) => {
        allAvail.push({ item: it, cat });
      });
    });

    if (allAvail.length === 0 && state.noRepeat && state.drawnIds.size > 0) {
      state.drawnIds.clear();
      showToast('🎉 已抽完一轮，已自动恢复全部惩罚池！');
      return refreshChaosPool();
    }

    const picked = shuffleArray(allAvail).slice(0, 12);
    state.chaosPool = picked;
  }

  function rebuildSlices(keepAngle = false) {
    const slices = [];

    if (state.mode === 'two-stage' && state.twoStageStep === 1) {
      // 第一步：5大刑种大盘
      state.categories.forEach((cat, idx) => {
        const enabledInCat = getAvailableItemsForCategory(cat, true);
        if (enabledInCat.length === 0) return;
        const availNow = getAvailableItemsForCategory(cat, false);
        const pal = window.STAGE1_PALETTE[idx % window.STAGE1_PALETTE.length];
        slices.push({
          id: `cat_${cat.id}`,
          isStage1Category: true,
          categoryId: cat.id,
          short: `${cat.emoji} ${cat.name}`,
          subLabel: `${availNow.length || enabledInCat.length}条酷刑`,
          text: `【${cat.emoji} ${cat.name}】${cat.subtitle}`,
          bg: pal.bg,
          fg: pal.fg,
          badgeColor: cat.badgeColor,
          confetti: cat.confetti
        });
      });

      if (state.mercySlice && slices.length > 0) {
        slices.push(createMercySlice());
      }
    } else if (state.mode === 'category' || (state.mode === 'two-stage' && state.twoStageStep === 2)) {
      const cat = getCategory(state.selectedCatId);
      let items = getAvailableItemsForCategory(cat);

      // 如果开启了不重复且该分类已抽空，自动重置该分类已抽项
      if (items.length === 0 && state.noRepeat) {
        const enabledItems = getAvailableItemsForCategory(cat, true);
        if (enabledItems.length > 0) {
          enabledItems.forEach((it) => state.drawnIds.delete(it.id));
          items = getAvailableItemsForCategory(cat);
          showToast(`🔄 【${cat.name}】已抽完一轮，自动重置本类题库！`);
        }
      }

      const rawList = items.map((it) => ({ item: it, cat }));
      if (state.mercySlice && rawList.length > 0) {
        rawList.push({ isMercyPlaceholder: true });
      }

      const total = rawList.length;
      rawList.forEach((entry, idx) => {
        if (entry.isMercyPlaceholder) {
          slices.push(createMercySlice());
          return;
        }
        // 交替深浅配色，且确保首尾扇区不同色
        let colorIdx = idx % cat.sliceColors.length;
        if (idx === total - 1 && total > 1 && colorIdx === 0) {
          colorIdx = 2; // 避开第0格同色
        }
        // 若总数奇数且最后一格与第0格同为深色，改用柔和浅色系过渡
        let bg = cat.sliceColors[colorIdx];
        let fg = cat.textColors[colorIdx];
        if (idx === total - 1 && total > 2 && (idx % 2 === 0) && !state.mercySlice) {
          bg = '#FEF3C7';
          fg = '#92400E';
        }

        slices.push({
          id: entry.item.id,
          short: entry.item.short,
          text: entry.item.text,
          stars: entry.item.stars || 4,
          timerSec: entry.item.timerSec || 0,
          bg,
          fg,
          categoryId: cat.id,
          categoryName: cat.name,
          categoryEmoji: cat.emoji,
          categorySubtitle: cat.subtitle,
          badgeColor: cat.badgeColor,
          confetti: cat.confetti
        });
      });
    } else if (state.mode === 'chaos') {
      if (state.chaosPool.length === 0) {
        refreshChaosPool();
      } else {
        // 过滤掉可能刚被禁用或已抽走的项目
        state.chaosPool = state.chaosPool.filter(({ item }) => {
          if (state.disabledIds.has(item.id)) return false;
          if (state.noRepeat && state.drawnIds.has(item.id)) return false;
          return true;
        });
        if (state.chaosPool.length < 4) {
          refreshChaosPool();
        }
      }

      const entries = state.chaosPool.slice();
      const total = entries.length + (state.mercySlice && entries.length > 0 ? 1 : 0);

      entries.forEach(({ item, cat }, idx) => {
        const isLight = idx % 2 === 1;
        let bg = isLight ? cat.sliceColors[1] : cat.badgeColor;
        let fg = isLight ? cat.textColors[1] : '#FFFFFF';
        if (idx === total - 1 && total > 2 && !isLight) {
          bg = '#FEF3C7';
          fg = '#92400E';
        }
        slices.push({
          id: item.id,
          short: item.short,
          text: item.text,
          stars: item.stars || 4,
          timerSec: item.timerSec || 0,
          bg,
          fg,
          categoryId: cat.id,
          categoryName: cat.name,
          categoryEmoji: cat.emoji,
          categorySubtitle: cat.subtitle,
          badgeColor: cat.badgeColor,
          confetti: cat.confetti
        });
      });

      if (state.mercySlice && entries.length > 0) {
        slices.push(createMercySlice());
      }
    }

    // 兜底：若用户把所有72条都手动取消勾选了
    if (slices.length === 0) {
      slices.push({
        id: '__empty__',
        isEmpty: true,
        short: '📜 请启用题库',
        text: '当前没有启用的惩罚条目，请点击右上角「题库」勾选启用！',
        stars: 1,
        bg: '#E11D48',
        fg: '#FFFFFF',
        categoryName: '提示',
        categoryEmoji: '📜'
      });
    }

    state.slices = slices;

    if (!keepAngle) {
      const sliceAngle = (Math.PI * 2) / slices.length;
      // 初始让第0个扇区正中心对准12点钟方向 (-PI/2)
      state.wheelAngle = -Math.PI / 2 - sliceAngle / 2;
    }

    state.activeSliceIdx = getSliceIndexAtPointer(state.wheelAngle, slices.length);
    applyThemeAccent();
    renderAllUI();
    drawWheel();
  }

  // ==================== 精确指针角度反算 ====================
  // 顶部指针固定在 -Math.PI / 2 (12点钟方向)
  function getSliceIndexAtPointer(wheelAngle, count) {
    if (count <= 0) return 0;
    const twoPi = Math.PI * 2;
    const sliceAngle = twoPi / count;
    const rel = ((-Math.PI / 2 - wheelAngle) % twoPi + twoPi) % twoPi;
    return Math.floor(rel / sliceAngle) % count;
  }

  // ==================== 高清 Canvas 转盘绘制 ====================
  let canvasCssSize = 420;

  function resizeWheelCanvas() {
    const rect = els.wheelCanvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    canvasCssSize = rect.width;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    els.wheelCanvas.width = Math.round(rect.width * dpr);
    els.wheelCanvas.height = Math.round(rect.height * dpr);
    drawWheel();
  }

  function drawWheel() {
    const canvas = els.wheelCanvas;
    const ctx = canvas.getContext('2d');
    const dpr = canvas.width / (canvasCssSize || 420);
    const size = canvasCssSize || 420;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 3;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const slices = state.slices;
    const N = slices.length;
    if (N === 0) {
      ctx.restore();
      return;
    }

    const sliceAngle = (Math.PI * 2) / N;
    const activeIdx = getSliceIndexAtPointer(state.wheelAngle, N);

    // 1. 绘制所有扇区与文字
    for (let i = 0; i < N; i++) {
      const s = slices[i];
      const startA = state.wheelAngle + i * sliceAngle;
      const endA = startA + sliceAngle;
      const midA = startA + sliceAngle / 2;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outerR, startA, endA);
      ctx.closePath();
      ctx.fillStyle = s.bg;
      ctx.fill();

      // 当前瞄准扇区微妙高光
      if (i === activeIdx) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, outerR, startA, endA);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fill();
        ctx.restore();
      }

      // 扇区金色分隔线
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(startA) * outerR, cy + Math.sin(startA) * outerR);
      ctx.lineWidth = N <= 8 ? 3 : 2;
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.stroke();

      // 绘制扇区文字（左半圈自动翻转180度，确保任何角度都不倒立阅读）
      ctx.save();
      ctx.translate(cx, cy);
      const isLeftHalf = Math.cos(midA) < 0;
      ctx.rotate(isLeftHalf ? midA + Math.PI : midA);

      ctx.fillStyle = s.fg;
      ctx.textAlign = isLeftHalf ? 'left' : 'right';
      ctx.textBaseline = 'middle';
      const dirSign = isLeftHalf ? -1 : 1;

      if (N <= 6) {
        // 第一阶段大扇区：大字号 + 副标
        const fontSize = Math.max(14, Math.round(size * 0.048));
        ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.fillText(s.short, dirSign * outerR * 0.86, s.subLabel ? -9 : 0);

        if (s.subLabel) {
          const subSize = Math.max(11, Math.round(size * 0.029));
          ctx.globalAlpha = 0.88;
          ctx.font = `700 ${subSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
          ctx.fillText(s.subLabel, dirSign * outerR * 0.85, 12);
        }
      } else {
        // 12~16格惩罚扇区：精炼短标签清晰排布
        const fontSize = Math.max(11, Math.min(16, Math.round(size * (N > 14 ? 0.0325 : 0.035))));
        ctx.font = `800 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        const maxTextW = outerR * 0.61;
        ctx.fillText(s.short, dirSign * outerR * 0.885, 0, maxTextW);
      }

      ctx.restore();
    }

    // 2. 内圈金边环
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 1.5, 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FDE047';
    ctx.stroke();

    // 中心基座装饰光圈
    const hubRingR = Math.max(44, size * 0.13);
    ctx.beginPath();
    ctx.arc(cx, cy, hubRingR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120, 53, 15, 0.32)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FDE047';
    ctx.stroke();

    // 3. 外圈物理金属撞针 (Pegs)
    const pegR = outerR * 0.935;
    const dotSize = Math.max(3.5, size * 0.0115);
    for (let i = 0; i < N; i++) {
      const a = state.wheelAngle + i * sliceAngle;
      const px = cx + Math.cos(a) * pegR;
      const py = cy + Math.sin(a) * pegR;

      ctx.beginPath();
      ctx.arc(px, py + 1.2, dotSize, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, dotSize, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();
    }

    ctx.restore();
  }

  // ==================== 物理主循环 (60/120Hz 自适应) ====================
  let lastFrameTime = performance.now();

  function tickPhysics(now) {
    requestAnimationFrame(tickPhysics);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    // 1. 蓄力进度更新
    if (state.isCharging) {
      const elapsed = Math.max(0, (now - state.chargeStart) / 1000);
      // 1.3秒蓄满，满蓄力后高频微颤
      if (elapsed < 1.3) {
        state.chargeRatio = elapsed / 1.3;
      } else {
        state.chargeRatio = 0.92 + Math.sin(elapsed * 26) * 0.08;
        els.wheelCabinet.classList.add('charging-shake');
      }
      updateChargeVisual(state.chargeRatio);
      window.soundEngine.updateCharge(state.chargeRatio);
    }

    // 2. 转盘自由旋转减速物理
    if (state.isSpinning && !state.isDraggingWheel) {
      const prevIdx = getSliceIndexAtPointer(state.wheelAngle, state.slices.length);
      state.wheelAngle += state.omega * dt;

      // 非线性阻尼：高速顺滑，低速悬念拉满
      const speed = Math.abs(state.omega);
      const frictionBase = speed > 4 ? 0.48 : (speed > 1.3 ? 0.42 : 0.34);
      state.omega *= Math.pow(frictionBase, dt);

      // 临界撞针物理排斥，避免停在两条线正中间产生争议
      const N = state.slices.length;
      if (N > 0 && speed < 0.85) {
        const twoPi = Math.PI * 2;
        const sliceAngle = twoPi / N;
        const rel = ((-Math.PI / 2 - state.wheelAngle) % twoPi + twoPi) % twoPi;
        const offsetInSlice = rel % sliceAngle;
        const edgeZone = Math.min(0.05, sliceAngle * 0.12);
        if (offsetInSlice < edgeZone) {
          state.omega -= 1.1 * dt;
        } else if (sliceAngle - offsetInSlice < edgeZone) {
          state.omega += 1.1 * dt;
        }
      }

      const currIdx = getSliceIndexAtPointer(state.wheelAngle, N);
      if (currIdx !== prevIdx) {
        onPegCrossed(currIdx, Math.abs(state.omega));
      }

      drawWheel();

      // 停稳判定
      if (Math.abs(state.omega) < 0.048) {
        state.omega = 0;
        state.isSpinning = false;
        const finalIdx = getSliceIndexAtPointer(state.wheelAngle, N);
        state.activeSliceIdx = finalIdx;
        updateLiveHud(state.slices[finalIdx], true);
        onWheelStopped(state.slices[finalIdx]);
      }
    }

    // 3. 顶部拨片弹簧回弹物理
    if (Math.abs(state.clapperAngle) > 0.05 || Math.abs(state.clapperVel) > 0.05) {
      const springK = 260;
      const damping = 18;
      const accel = -springK * state.clapperAngle - damping * state.clapperVel;
      state.clapperVel += accel * dt;
      state.clapperAngle += state.clapperVel * dt;
      els.wheelClapper.style.setProperty('--clapper-deg', `${state.clapperAngle.toFixed(2)}deg`);
    } else if (state.clapperAngle !== 0) {
      state.clapperAngle = 0;
      state.clapperVel = 0;
      els.wheelClapper.style.setProperty('--clapper-deg', '0deg');
    }
  }

  function onPegCrossed(newIdx, currentSpeed) {
    state.activeSliceIdx = newIdx;
    const speedNorm = Math.min(1, currentSpeed / 20);
    const dir = state.omega >= 0 ? -1 : 1; // 顺时针旋转时撞针把拨片往右推（负角度）
    state.clapperAngle = dir * Math.min(30, 11 + speedNorm * 19);
    state.clapperVel = dir * (40 + speedNorm * 95);

    window.soundEngine.playTick(speedNorm);
    updateLiveHud(state.slices[newIdx], false);
  }

  // ==================== 发射与蓄力控制 ====================
  function startCharging(e) {
    if (state.isSpinning || state.isCharging) return;
    if (state.slices.length === 1 && state.slices[0].isEmpty) {
      openPoolModal();
      return;
    }
    if (e && e.cancelable) e.preventDefault();

    window.soundEngine.init();
    state.isCharging = true;
    state.chargeStart = performance.now();
    state.chargeRatio = 0.05;

    els.centerSpinBtn.classList.add('pressing');
    els.mainSpinBtn.classList.add('pressing');
    window.soundEngine.startCharge();
  }

  function releaseChargeAndSpin() {
    if (!state.isCharging) return;
    const heldMs = performance.now() - state.chargeStart;
    const ratio = state.chargeRatio;

    state.isCharging = false;
    els.centerSpinBtn.classList.remove('pressing');
    els.mainSpinBtn.classList.remove('pressing');
    els.wheelCabinet.classList.remove('charging-shake');
    window.soundEngine.stopCharge();
    resetChargeVisual();

    // 轻点(<180ms)给予充沛随机初速度；长按按蓄力比例飙升初速度
    let launchOmega;
    if (heldMs < 185) {
      launchOmega = 16.5 + Math.random() * 9.5;
    } else {
      launchOmega = 12.5 + ratio * 25.5 + Math.random() * 5.5;
    }

    launchWheelWithOmega(launchOmega);
  }

  function launchWheelWithOmega(omegaVal) {
    if (state.isSpinning) return;
    state.omega = omegaVal;
    state.isSpinning = true;
    els.mainSpinBtn.disabled = true;
    els.hubMainText.textContent = '旋转中';
    els.hubSubText.textContent = '祈祷好运...';
  }

  function updateChargeVisual(ratio) {
    const pct = Math.min(100, Math.round(ratio * 100));
    const circumference = 339.29;
    const offset = circumference * (1 - Math.min(1, ratio));
    els.chargeRingBar.style.strokeDashoffset = offset.toFixed(2);
    els.powerMeterFill.style.width = `${pct}%`;

    let levelText = '🌱 温柔轻转';
    if (pct >= 90) levelText = '💥 极限暴走转速！！松手发射！';
    else if (pct >= 60) levelText = '🔥 火力全开 · 大力出奇迹！';
    else if (pct >= 30) levelText = '⚡ 常规审判转速';

    els.powerMeterLabel.textContent = `蓄力 ${pct}% · ${levelText}`;
    els.hubMainText.textContent = `${pct}%`;
    els.hubSubText.textContent = '松手发射';
  }

  function resetChargeVisual() {
    els.chargeRingBar.style.strokeDashoffset = '339.29';
    els.powerMeterFill.style.width = '0%';
    els.powerMeterLabel.textContent = '⚡ 按住下方按钮蓄力，或直接在转盘上滑动拨盘';
    els.hubMainText.textContent = '开转';
    els.hubSubText.textContent = '长按蓄力';
  }

  // ==================== 手势直接拨动转盘 & 点击扇区预览 ====================
  function getAngleFromEvent(e) {
    const rect = els.wheelCanvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(e.clientY - cy, e.clientX - cx);
  }

  function normalizeAngleDelta(d) {
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function bindWheelDragEvents() {
    const canvas = els.wheelCanvas;

    canvas.addEventListener('pointerdown', (e) => {
      if (state.isSpinning || state.isCharging) return;
      window.soundEngine.init();
      canvas.setPointerCapture(e.pointerId);

      const ang = getAngleFromEvent(e);
      state.isDraggingWheel = true;
      state.dragStartAngle = ang;
      state.lastPointerAngle = ang;
      state.totalDragRad = 0;
      state.velocitySamples = [{ t: performance.now(), d: 0 }];
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!state.isDraggingWheel) return;
      const now = performance.now();
      const ang = getAngleFromEvent(e);
      const delta = normalizeAngleDelta(ang - state.lastPointerAngle);
      state.lastPointerAngle = ang;
      state.totalDragRad += Math.abs(delta);

      const prevIdx = getSliceIndexAtPointer(state.wheelAngle, state.slices.length);
      state.wheelAngle += delta;
      const currIdx = getSliceIndexAtPointer(state.wheelAngle, state.slices.length);

      if (currIdx !== prevIdx) {
        state.omega = delta > 0 ? 5 : -5;
        onPegCrossed(currIdx, 5);
        state.omega = 0;
      }

      state.velocitySamples.push({ t: now, d: delta });
      // 只保留最近 100ms 内的角速度样本
      while (state.velocitySamples.length > 2 && now - state.velocitySamples[0].t > 100) {
        state.velocitySamples.shift();
      }

      drawWheel();
    });

    const endDrag = (e) => {
      if (!state.isDraggingWheel) return;
      state.isDraggingWheel = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}

      // 若位移极小，视为点击某个扇区预览完整内容
      if (state.totalDragRad < 0.045) {
        handleSliceTapPreview(e);
        return;
      }

      const now = performance.now();
      const recent = state.velocitySamples.filter((s) => now - s.t <= 120);
      let sumDelta = 0;
      let dtSec = 0.06;
      if (recent.length >= 2) {
        sumDelta = recent.slice(1).reduce((acc, s) => acc + s.d, 0);
        dtSec = Math.max(0.016, (now - recent[0].t) / 1000);
      }
      const rawOmega = sumDelta / dtSec;

      if (Math.abs(rawOmega) >= 2.6) {
        const sign = rawOmega >= 0 ? 1 : -1;
        // 放大手势甩动速度并加入微随机熵保证公平刺激
        const boosted = sign * (Math.min(35, Math.max(12.5, Math.abs(rawOmega) * 1.45)) + Math.random() * 4.2);
        launchWheelWithOmega(boosted);
      } else {
        showToast('💪 再用力甩一下转盘才能正式开转哦（防作弊~）');
      }
    };

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  function handleSliceTapPreview(e) {
    const N = state.slices.length;
    if (N === 0) return;
    const clickAngle = getAngleFromEvent(e);
    const twoPi = Math.PI * 2;
    const sliceAngle = twoPi / N;
    const rel = ((clickAngle - state.wheelAngle) % twoPi + twoPi) % twoPi;
    const idx = Math.floor(rel / sliceAngle) % N;
    const slice = state.slices[idx];
    if (!slice) return;

    window.soundEngine.playPop();
    els.hudTag.textContent = '👀 扇区预览';
    els.hudTag.style.background = slice.badgeColor || '#E11D48';
    els.hudText.textContent = slice.text;
  }

  // ==================== 开奖结算与双阶段流转 ====================
  function onWheelStopped(winner) {
    els.mainSpinBtn.disabled = false;
    els.hubMainText.textContent = '开转';
    els.hubSubText.textContent = '长按蓄力';

    if (!winner || winner.isEmpty) return;

    // 情况 1：抽中免死金牌彩蛋！
    if (winner.isMercy) {
      window.soundEngine.playWinFanfare();
      ConfettiSystem.burst(winner.confetti);
      state.isDoublePenaltyTurn = false;
      state.pendingExtraSpin = false;
      openResultModal(winner);
      return;
    }

    // 情况 2：宿命双连抽的第 1 步（定刑种）完成 -> 酷炫变形进入第 2 步！
    if (state.mode === 'two-stage' && state.twoStageStep === 1 && winner.isStage1Category) {
      window.soundEngine.playStageHit();
      ConfettiSystem.burst(winner.confetti, 28);
      state.selectedCatId = winner.categoryId;
      const hitCat = getCategory(winner.categoryId);
      showToast(`🎯 第一转命中【${hitCat.emoji} ${hitCat.name}】！请开转抽取具体大刑！`);

      setTimeout(() => {
        state.twoStageStep = 2;
        els.wheelCabinet.classList.remove('stage-morph');
        void els.wheelCabinet.offsetWidth;
        els.wheelCabinet.classList.add('stage-morph');
        rebuildSlices(false);
        els.hudTag.textContent = `${hitCat.emoji} 第2步·抽大刑`;
        els.hudText.textContent = `已锁定【${hitCat.name}】！快按住蓄力抽取你的最终惩罚！`;
      }, 650);
      return;
    }

    // 情况 3：抽中具体惩罚条目！
    window.soundEngine.playWinFanfare();
    ConfettiSystem.burst(winner.confetti, 55);

    if (state.noRepeat && winner.id && !winner.isMercy) {
      state.drawnIds.add(winner.id);
    }

    openResultModal(winner);
    renderSidePanel();
  }

  // ==================== 裁决书弹窗、求饶硬币、计时器与盖章 ====================
  function openResultModal(slice) {
    state.currentResult = slice;
    state.currentStamped = false;
    state.coinFlippedThisTurn = false;
    stopPunishTimer();

    // 双倍惩罚横幅
    if (state.isDoublePenaltyTurn) {
      els.doublePenaltyBanner.classList.remove('hidden');
    } else {
      els.doublePenaltyBanner.classList.add('hidden');
    }

    els.resCategoryPill.textContent = `${slice.categoryEmoji || '⚖️'} ${slice.categoryName || '惩罚'}`;
    els.resCategoryPill.style.background = slice.badgeColor || '#E11D48';
    els.resStars.textContent = slice.stars > 0 ? '🔥'.repeat(slice.stars) : '✨ 幸运免罚';
    els.resultModalTitle.textContent = slice.short;
    els.resFullText.textContent = slice.text;

    // 重置印章与按钮事件状态（防止上一次抛硬币残留自定义 onclick）
    els.decreeStamp.classList.add('hidden');
    els.acceptStampBtn.classList.remove('stamped');
    els.acceptStampBtn.disabled = false;
    els.flipCoinBtn.onclick = handleFlipMercyCoin;

    if (slice.isMercy) {
      els.acceptStampBtn.textContent = '🥳 谢小满大人不杀之恩！（关闭）';
      els.mercyCoinBox.classList.add('hidden');
    } else {
      els.acceptStampBtn.textContent = '👆 按手印画押认罚（记入账本）';
      // 如果这已经是求饶失败后的第二罚，不再允许无限套娃抛硬币
      if (state.isDoublePenaltyTurn) {
        els.mercyCoinBox.classList.add('hidden');
      } else {
        els.mercyCoinBox.classList.remove('hidden');
        els.mercyCoinVisual.textContent = '🪙';
        els.mercyCoinStatus.textContent = '正面：小满大人开恩免费重抽 ｜ 反面：求饶失败，罪加一等连罚两条！';
        els.flipCoinBtn.disabled = false;
        els.flipCoinBtn.textContent = '🎲 搏一把！抛求饶硬币 (50%免死)';
      }
    }

    // 限时惩罚专属计时器
    if (slice.timerSec && slice.timerSec > 0) {
      state.timerTotalSec = slice.timerSec;
      state.timerRemainSec = slice.timerSec;
      els.timerDisplay.textContent = formatTime(slice.timerSec);
      els.timerStartBtn.textContent = '▶️ 开始计时';
      els.timerWidget.classList.remove('hidden');
    } else {
      els.timerWidget.classList.add('hidden');
    }

    els.resultModal.classList.remove('hidden');
  }

  function closeResultModal() {
    stopPunishTimer();
    els.resultModal.classList.add('hidden');

    // 如果刚结束一轮完整的双阶段抽奖且没有待追加惩罚，自动回到第一步方便下一轮，也可在子栏随时切
    if (state.pendingExtraSpin) {
      state.pendingExtraSpin = false;
      state.isDoublePenaltyTurn = true;
      rebuildSlices(true);
      setTimeout(() => {
        showToast('⚡ 罪加一等生效！自动开转抽取第 2 条追加惩罚！');
        launchWheelWithOmega(20 + Math.random() * 8);
      }, 320);
      return;
    }

    state.isDoublePenaltyTurn = false;
    // 若开启了不重复，刷新盘面剔除刚才那条
    if (state.noRepeat) {
      rebuildSlices(false);
    }
  }

  function stampAndRecordCurrent(silentToast = false) {
    const res = state.currentResult;
    if (!res) return;
    if (res.isMercy) {
      closeResultModal();
      return;
    }
    if (state.currentStamped) {
      if (!silentToast) showToast('✅ 已经画押记入账本啦！');
      return;
    }

    state.currentStamped = true;
    window.soundEngine.playStamp();
    els.decreeStamp.classList.remove('hidden');
    els.acceptStampBtn.classList.add('stamped');
    els.acceptStampBtn.textContent = silentToast
      ? '✅ 求饶失败 · 已强制画押入账'
      : '✅ 已画押存档至惩罚账本';

    // 主动签字画押后，锁定求饶硬币（「落印无悔」，不可再抛硬币反悔）
    if (!silentToast) {
      els.flipCoinBtn.disabled = true;
      els.flipCoinBtn.textContent = '🔒 已画押认罚，落印无悔不可求饶';
      els.mercyCoinStatus.textContent = '已按手印认罚入账，愿赌服输，请乖乖找小满大人领罚！';
    }

    const record = {
      uid: 'rec_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      text: res.text,
      short: res.short,
      categoryName: res.categoryName,
      categoryEmoji: res.categoryEmoji,
      categorySubtitle: res.categorySubtitle,
      badgeColor: res.badgeColor,
      stars: res.stars,
      timeStr: new Date().toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }),
      done: false
    };

    state.ledger.unshift(record);
    saveLedger();
    renderLedger();
    if (!silentToast) showToast('📕 画押成功！已记入「惩罚执行账本」');
  }

  // 50/50 命运求饶硬币逻辑
  function handleFlipMercyCoin() {
    // 已签字画押后严禁再抛硬币求饶
    if (state.currentStamped || state.coinFlippedThisTurn || !state.currentResult) return;
    state.coinFlippedThisTurn = true;
    els.flipCoinBtn.disabled = true;
    els.acceptStampBtn.disabled = true;

    window.soundEngine.playCoinSpin();
    els.mercyCoinVisual.classList.remove('flipping');
    void els.mercyCoinVisual.offsetWidth;
    els.mercyCoinVisual.classList.add('flipping');
    els.mercyCoinStatus.textContent = '命运硬币高速旋转中……';

    const isHeads = Math.random() < 0.5;

    setTimeout(() => {
      if (isHeads) {
        // 正面：免除本次惩罚！同时锁死画押按钮防止误把已作废惩罚记入账本
        els.mercyCoinVisual.textContent = '👑';
        els.mercyCoinStatus.textContent = '🎉【正面 · 小满大人开恩】求饶成功！本条惩罚作废，免费重抽！';
        els.flipCoinBtn.textContent = '✨ 求饶成功！点击立即免费重抽';
        els.flipCoinBtn.disabled = false;
        els.acceptStampBtn.textContent = '👑 已获小满大人特赦免罚';
        els.acceptStampBtn.disabled = true;
        window.soundEngine.playWinFanfare();
        ConfettiSystem.burst(['👑', '✨', '🍀', '🎉'], 35);

        // 若刚才加入了不重复列表，撤销它因为已作废
        if (state.currentResult.id) {
          state.drawnIds.delete(state.currentResult.id);
        }

        els.flipCoinBtn.onclick = () => {
          els.flipCoinBtn.onclick = handleFlipMercyCoin;
          closeResultModal();
          setTimeout(() => launchWheelWithOmega(19 + Math.random() * 7), 240);
        };
      } else {
        // 反面：求饶失败，本条强制画押入账 + 立刻追加第2条！
        els.mercyCoinVisual.textContent = '⚡';
        els.mercyCoinStatus.textContent = '💀【反面 · 求饶驳回】罪加一等！本条强制画押入账，并追加再抽 1 条！';
        els.flipCoinBtn.textContent = '😭 认命吧！点击抽取追加的第 2 条惩罚';
        els.flipCoinBtn.disabled = false;
        window.soundEngine.playFailTrombone();

        stampAndRecordCurrent(true);
        els.acceptStampBtn.disabled = true;
        state.pendingExtraSpin = true;

        els.flipCoinBtn.onclick = () => {
          els.flipCoinBtn.onclick = handleFlipMercyCoin;
          closeResultModal();
        };
      }
    }, 900);
  }

  // ==================== 限时惩罚倒计时器 ====================
  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function togglePunishTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
      els.timerStartBtn.textContent = '▶️ 继续';
      return;
    }
    if (state.timerRemainSec <= 0) {
      state.timerRemainSec = state.timerTotalSec;
    }
    window.soundEngine.playPop();
    els.timerStartBtn.textContent = '⏸ 暂停';
    state.timerInterval = setInterval(() => {
      state.timerRemainSec--;
      els.timerDisplay.textContent = formatTime(Math.max(0, state.timerRemainSec));
      if (state.timerRemainSec <= 3 && state.timerRemainSec > 0) {
        window.soundEngine.playTick(0.2);
      }
      if (state.timerRemainSec <= 0) {
        stopPunishTimer();
        window.soundEngine.playWinFanfare();
        els.timerStartBtn.textContent = '✅ 挑战完成';
        showToast('⏰ 倒计时结束！请小满大人验收是否合格！');
      }
    }, 1000);
  }

  function resetPunishTimer() {
    stopPunishTimer();
    state.timerRemainSec = state.timerTotalSec;
    els.timerDisplay.textContent = formatTime(state.timerTotalSec);
    els.timerStartBtn.textContent = '▶️ 重新开始';
    window.soundEngine.playPop();
    showToast('🔄 卡壳重来！计时器已归零重置！');
  }

  function stopPunishTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  // ==================== UI 渲染同步 ====================
  function applyThemeAccent() {
    const root = document.documentElement;
    if (state.mode === 'two-stage' && state.twoStageStep === 1) {
      root.style.setProperty('--theme-primary', '#E11D48');
      root.style.setProperty('--theme-glow', 'rgba(251, 191, 36, 0.38)');
    } else if (state.mode === 'chaos') {
      root.style.setProperty('--theme-primary', '#D97706');
      root.style.setProperty('--theme-glow', 'rgba(245, 158, 11, 0.42)');
    } else {
      const cat = getCategory(state.selectedCatId);
      root.style.setProperty('--theme-primary', cat.badgeColor);
      root.style.setProperty('--theme-glow', cat.glow);
    }
  }

  function updateLiveHud(slice, settled = false) {
    if (!slice) return;
    els.hudTag.textContent = settled ? '🎯 当前指向' : '⚡ 飞速掠过';
    els.hudTag.style.background = slice.badgeColor || '#E11D48';
    els.hudText.textContent = settled ? slice.text : `${slice.short} — ${slice.text}`;
  }

  function updateSoundIcon() {
    els.soundIcon.textContent = window.soundEngine.muted ? '🔇' : '🔊';
  }

  function renderAllUI() {
    renderModeTabs();
    renderContextBar();
    renderSidePanel();
    renderLedger();
    const counts = getTotalEnabledCount();
    els.poolCountBadge.textContent = counts.enabled;
    updateLiveHud(state.slices[state.activeSliceIdx], true);
  }

  function renderModeTabs() {
    document.querySelectorAll('.mode-tab').forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (state.mode === 'chaos') {
      els.quickActionText.textContent = '🔀 洗牌换盘';
    } else if (state.mode === 'two-stage') {
      els.quickActionText.textContent = state.twoStageStep === 2 ? '↩ 重选刑种' : '🎲 直抽盲盒';
    } else {
      els.quickActionText.textContent = '🎲 随机换类';
    }
  }

  function renderContextBar() {
    const bar = els.contextBar;
    bar.innerHTML = '';

    if (state.mode === 'two-stage') {
      const s1 = document.createElement('span');
      s1.className = `step-badge ${state.twoStageStep === 1 ? 'current' : 'done'}`;
      s1.textContent = state.twoStageStep === 1 ? '1️⃣ 第一转：定5大刑种' : `✅ 已锁定：${getCategory(state.selectedCatId).emoji}${getCategory(state.selectedCatId).name}`;

      const arrow = document.createElement('span');
      arrow.className = 'step-arrow';
      arrow.textContent = '➔';

      const s2 = document.createElement('span');
      s2.className = `step-badge ${state.twoStageStep === 2 ? 'current' : ''}`;
      s2.textContent = '2️⃣ 第二转：抽具体酷刑';

      bar.appendChild(s1);
      bar.appendChild(arrow);
      bar.appendChild(s2);

      if (state.twoStageStep === 2) {
        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'context-action-btn';
        backBtn.textContent = '↩ 重新转刑种';
        backBtn.addEventListener('click', () => {
          if (state.isSpinning) return;
          window.soundEngine.playPop();
          state.twoStageStep = 1;
          rebuildSlices(false);
        });
        bar.appendChild(backBtn);
      }
    } else if (state.mode === 'category') {
      state.categories.forEach((cat) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `cat-chip ${cat.id === state.selectedCatId ? 'active' : ''}`;
        const avail = getAvailableItemsForCategory(cat).length;
        chip.textContent = `${cat.emoji} ${cat.name} (${avail})`;
        chip.addEventListener('click', () => {
          if (state.isSpinning) return;
          window.soundEngine.playPop();
          state.selectedCatId = cat.id;
          rebuildSlices(false);
        });
        bar.appendChild(chip);
      });
    } else if (state.mode === 'chaos') {
      const info = document.createElement('span');
      info.className = 'step-badge current';
      info.textContent = `🌪️ 全池乱斗：从5大类随机抽取 ${state.slices.length} 格混排`;

      const shuffleBtn = document.createElement('button');
      shuffleBtn.type = 'button';
      shuffleBtn.className = 'context-action-btn';
      shuffleBtn.textContent = '🔀 换一批盘面';
      shuffleBtn.addEventListener('click', () => {
        if (state.isSpinning) return;
        window.soundEngine.playPop();
        refreshChaosPool();
        rebuildSlices(false);
        showToast('🔀 已从全池重新随机洗出12条惩罚！');
      });

      bar.appendChild(info);
      bar.appendChild(shuffleBtn);
    }
  }

  function renderSidePanel() {
    if (state.mode === 'two-stage' && state.twoStageStep === 1) {
      els.sideEmoji.textContent = '🔥';
      els.sideTitle.textContent = '宿命双连抽 · 第1步定刑种';
      els.sideSubtitle.textContent = '先在5大类型中转出命定刑种，再进入该类抽取具体惩罚！';
    } else if (state.mode === 'chaos') {
      els.sideEmoji.textContent = '🌪️';
      els.sideTitle.textContent = '全池盲盒 · 72条大乱斗';
      els.sideSubtitle.textContent = '破财、无厘头、苦力、卖萌、社死随机混排，永远猜不到下一格！';
    } else {
      const cat = getCategory(state.selectedCatId);
      els.sideEmoji.textContent = cat.emoji;
      els.sideTitle.textContent = `${cat.name}（当前盘面 ${state.slices.length} 格）`;
      els.sideSubtitle.textContent = `（${cat.subtitle}）`;
    }

    // 渲染5大刑种迷你卡片（点击可直接切到该分类直抽）
    els.catMiniGrid.innerHTML = '';
    state.categories.forEach((cat) => {
      const avail = getAvailableItemsForCategory(cat).length;
      const div = document.createElement('button');
      div.type = 'button';
      const isSelected = (state.mode === 'category' || (state.mode === 'two-stage' && state.twoStageStep === 2)) && state.selectedCatId === cat.id;
      div.className = `cat-mini-item ${isSelected ? 'selected' : ''}`;
      div.innerHTML = `
        <span class="c-emoji">${cat.emoji}</span>
        <span class="c-name">${cat.name}</span>
        <span class="c-count">${avail}条</span>
      `;
      div.addEventListener('click', () => {
        if (state.isSpinning) return;
        window.soundEngine.playPop();
        state.mode = 'category';
        state.selectedCatId = cat.id;
        rebuildSlices(false);
      });
      els.catMiniGrid.appendChild(div);
    });

    // 已抽不重复重置提示
    if (state.noRepeat && state.drawnIds.size > 0) {
      els.drawnResetRow.classList.remove('hidden');
      els.drawnCountInfo.textContent = `本轮已剔除 ${state.drawnIds.size} 条已抽惩罚`;
    } else {
      els.drawnResetRow.classList.add('hidden');
    }
  }

  // ==================== 惩罚执行账本 ====================
  function renderLedger() {
    const pendingCount = state.ledger.filter((r) => !r.done).length;
    els.ledgerCountBadge.textContent = pendingCount;

    els.ledgerList.innerHTML = '';
    if (state.ledger.length === 0) {
      els.ledgerList.innerHTML = `
        <div class="ledger-empty">
          ✨ 暂无待执行惩罚<br/>转出结果后点击「按手印画押」即可记入账本督办！
        </div>
      `;
      return;
    }

    state.ledger.forEach((rec) => {
      const row = document.createElement('div');
      row.className = `ledger-item ${rec.done ? 'done' : ''}`;
      row.innerHTML = `
        <button type="button" class="ledger-check" title="标记已完成/未完成">${rec.done ? '✓' : ''}</button>
        <div class="ledger-body">
          <div class="ledger-text">${escapeHtml(rec.text)}</div>
          <div class="ledger-meta">
            <span class="ledger-tag">${escapeHtml(rec.categoryEmoji || '⚖️')} ${escapeHtml(rec.categoryName || '惩罚')}</span>
            <span>${escapeHtml(rec.timeStr || '')}</span>
          </div>
        </div>
        <button type="button" class="ledger-del" title="删除记录">✕</button>
      `;

      row.querySelector('.ledger-check').addEventListener('click', () => {
        rec.done = !rec.done;
        window.soundEngine.playPop();
        saveLedger();
        renderLedger();
      });

      row.querySelector('.ledger-del').addEventListener('click', () => {
        state.ledger = state.ledger.filter((x) => x.uid !== rec.uid);
        saveLedger();
        renderLedger();
      });

      els.ledgerList.appendChild(row);
    });
  }

  // ==================== 题库管理弹窗 ====================
  function openPoolModal() {
    renderPoolModal();
    els.poolModal.classList.remove('hidden');
  }

  function renderPoolModal() {
    // 顶部筛选标签
    els.poolFilterTabs.innerHTML = '';
    const counts = getTotalEnabledCount();

    const allTab = document.createElement('button');
    allTab.type = 'button';
    allTab.className = `pool-tab ${state.poolFilterCat === 'all' ? 'active' : ''}`;
    allTab.textContent = `全部 (${counts.enabled}/${counts.total})`;
    allTab.addEventListener('click', () => {
      state.poolFilterCat = 'all';
      renderPoolModal();
    });
    els.poolFilterTabs.appendChild(allTab);

    state.categories.forEach((cat) => {
      const en = cat.items.filter((i) => !state.disabledIds.has(i.id)).length;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `pool-tab ${state.poolFilterCat === cat.id ? 'active' : ''}`;
      tab.textContent = `${cat.emoji} ${cat.name} (${en}/${cat.items.length})`;
      tab.addEventListener('click', () => {
        state.poolFilterCat = cat.id;
        els.customCatSelect.value = cat.id;
        renderPoolModal();
      });
      els.poolFilterTabs.appendChild(tab);
    });

    // 条目列表
    els.poolItemsList.innerHTML = '';
    state.categories.forEach((cat) => {
      if (state.poolFilterCat !== 'all' && state.poolFilterCat !== cat.id) return;
      cat.items.forEach((item) => {
        const isEnabled = !state.disabledIds.has(item.id);
        const row = document.createElement('div');
        row.className = `pool-item-row ${isEnabled ? '' : 'disabled'}`;
        row.innerHTML = `
          <input type="checkbox" ${isEnabled ? 'checked' : ''} aria-label="启用或禁用此惩罚" />
          <span class="pool-item-cat">${cat.emoji} ${cat.name}</span>
          <span class="pool-item-text">${escapeHtml(item.text)}</span>
          ${item.isCustom ? '<span class="pool-custom-badge">自定义</span><button type="button" class="ledger-del" title="删除自定义项">🗑️</button>' : ''}
        `;

        const cb = row.querySelector('input[type="checkbox"]');
        cb.addEventListener('change', () => {
          if (cb.checked) state.disabledIds.delete(item.id);
          else state.disabledIds.add(item.id);
          saveDisabledIds();
          rebuildSlices(true);
          renderPoolModal();
        });

        if (item.isCustom) {
          row.querySelector('.ledger-del').addEventListener('click', () => {
            cat.items = cat.items.filter((x) => x.id !== item.id);
            state.disabledIds.delete(item.id);
            saveCustomItems();
            saveDisabledIds();
            rebuildSlices(false);
            renderPoolModal();
            showToast('🗑️ 已删除自定义惩罚');
          });
        }

        els.poolItemsList.appendChild(row);
      });
    });

    const summary = getTotalEnabledCount();
    els.poolSummaryText.textContent = `当前共启用 ${summary.enabled} / ${summary.total} 条惩罚`;
  }

  // ==================== 24颗街机跑马灯珠（纯百分比极坐标，任意缩放零偏移） ====================
  function initMarqueeBulbs() {
    els.marqueeRing.innerHTML = '';
    const count = 24;
    const radiusPct = 47.85;
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.className = 'marquee-bulb';
      const rad = (i * Math.PI * 2) / count - Math.PI / 2;
      const xPct = 50 + radiusPct * Math.cos(rad);
      const yPct = 50 + radiusPct * Math.sin(rad);
      bulb.style.left = `${xPct.toFixed(3)}%`;
      bulb.style.top = `${yPct.toFixed(3)}%`;
      els.marqueeRing.appendChild(bulb);
    }

    setInterval(() => {
      state.marqueeTick = (state.marqueeTick + 1) % 24;
      const bulbs = els.marqueeRing.children;
      for (let i = 0; i < bulbs.length; i++) {
        if (state.isSpinning || state.isCharging) {
          const lit = (i + state.marqueeTick) % 3 !== 0;
          bulbs[i].classList.toggle('dim', !lit);
        } else {
          const lit = (i + state.marqueeTick) % 2 === 0;
          bulbs[i].classList.toggle('dim', !lit);
        }
      }
    }, 180);
  }

  function updateMarqueeRadius() {
    // 跑马灯已采用纯百分比圆周坐标，自动随容器实时缩放
  }

  // ==================== 表情彩带粒子喷泉 ====================
  const ConfettiSystem = {
    particles: [],
    animating: false,

    burst(emojis = ['🎉', '✨', '💖'], count = 45) {
      const canvas = els.confettiCanvas;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const colors = ['#F43F5E', '#FBBF24', '#EC4899', '#8B5CF6', '#14B8A6', '#FEF08A'];

      for (let i = 0; i < count; i++) {
        const isEmoji = i % 3 === 0;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.35;
        const speed = 8 + Math.random() * 14;
        this.particles.push({
          x: canvas.width / 2 + (Math.random() - 0.5) * 80,
          y: canvas.height * 0.52,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3,
          gravity: 0.34 + Math.random() * 0.14,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          size: isEmoji ? 20 + Math.random() * 10 : 8 + Math.random() * 7,
          isEmoji,
          emoji: emojis[i % emojis.length],
          color: colors[i % colors.length],
          alpha: 1
        });
      }

      if (!this.animating) {
        this.animating = true;
        this.loop();
      }
    },

    loop() {
      const canvas = els.confettiCanvas;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      this.particles = this.particles.filter((p) => p.y < canvas.height + 40 && p.alpha > 0.05);

      for (const p of this.particles) {
        p.x += p.vx;
        p.vy += p.gravity;
        p.y += p.vy;
        p.vx *= 0.985;
        p.rot += p.vRot;
        if (p.y > canvas.height * 0.75) p.alpha -= 0.025;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.isEmoji) {
          ctx.font = `${Math.round(p.size)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.emoji, 0, 0);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        }
        ctx.restore();
      }

      if (this.particles.length > 0) {
        requestAnimationFrame(() => this.loop());
      } else {
        this.animating = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  };

  // ==================== 工具函数 ====================
  function showToast(msg) {
    const div = document.createElement('div');
    div.className = 'toast-msg';
    div.textContent = msg;
    els.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 音效开关
    els.soundToggleBtn.addEventListener('click', () => {
      window.soundEngine.toggleMute();
      updateSoundIcon();
      showToast(window.soundEngine.muted ? '🔇 音效已静音' : '🔊 街机音效已开启');
    });

    // 导航跳账本
    els.scrollToLedgerBtn.addEventListener('click', () => {
      window.soundEngine.playPop();
      els.ledgerSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // 模式切换
    document.querySelectorAll('.mode-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isSpinning) return;
        window.soundEngine.playPop();
        const newMode = btn.dataset.mode;
        state.mode = newMode;
        if (newMode === 'two-stage') {
          state.twoStageStep = 1;
        } else if (newMode === 'chaos') {
          refreshChaosPool();
        }
        rebuildSlices(false);
      });
    });

    // 中心按钮 & 主发射按钮长按蓄力
    [els.centerSpinBtn, els.mainSpinBtn].forEach((btn) => {
      btn.addEventListener('pointerdown', startCharging);
      btn.addEventListener('pointerup', releaseChargeAndSpin);
      btn.addEventListener('pointerleave', () => {
        if (state.isCharging) releaseChargeAndSpin();
      });
      btn.addEventListener('pointercancel', () => {
        if (state.isCharging) releaseChargeAndSpin();
      });
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // PC端空格键蓄力支持
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (!els.resultModal.classList.contains('hidden') || !els.poolModal.classList.contains('hidden')) return;
        e.preventDefault();
        startCharging();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' && state.isCharging) {
        e.preventDefault();
        releaseChargeAndSpin();
      }
    });

    // 副按钮（随机换类 / 洗牌 / 返回刑种）
    els.quickActionBtn.addEventListener('click', () => {
      if (state.isSpinning) return;
      window.soundEngine.playPop();
      if (state.mode === 'chaos') {
        refreshChaosPool();
        rebuildSlices(false);
        showToast('🔀 盲盒盘面已重新洗牌！');
      } else if (state.mode === 'two-stage') {
        if (state.twoStageStep === 2) {
          state.twoStageStep = 1;
          rebuildSlices(false);
        } else {
          state.mode = 'chaos';
          refreshChaosPool();
          rebuildSlices(false);
          showToast('🌪️ 已切换至72条全池盲盒模式！');
        }
      } else {
        const others = state.categories.filter((c) => c.id !== state.selectedCatId);
        const pick = others[Math.floor(Math.random() * others.length)];
        state.selectedCatId = pick.id;
        rebuildSlices(false);
        showToast(`🎲 已切换至【${pick.emoji} ${pick.name}】`);
      }
    });

    // 规则开关
    els.noRepeatToggle.addEventListener('change', () => {
      state.noRepeat = els.noRepeatToggle.checked;
      localStorage.setItem(STORAGE_KEYS.NO_REPEAT, state.noRepeat ? '1' : '0');
      window.soundEngine.playPop();
      rebuildSlices(false);
    });

    els.mercySliceToggle.addEventListener('change', () => {
      state.mercySlice = els.mercySliceToggle.checked;
      localStorage.setItem(STORAGE_KEYS.MERCY_SLICE, state.mercySlice ? '1' : '0');
      window.soundEngine.playPop();
      if (state.mercySlice) showToast('🏅 已向转盘混入1格「免死金牌」彩蛋！');
      rebuildSlices(false);
    });

    els.resetDrawnBtn.addEventListener('click', () => {
      state.drawnIds.clear();
      window.soundEngine.playPop();
      rebuildSlices(false);
      showToast('✅ 已恢复本轮所有已抽过的惩罚！');
    });

    // 账本清理已完成
    els.clearDoneLedgerBtn.addEventListener('click', () => {
      const before = state.ledger.length;
      state.ledger = state.ledger.filter((r) => !r.done);
      if (state.ledger.length < before) {
        saveLedger();
        renderLedger();
        showToast('🧹 已清理所有已履行完结的惩罚记录');
      } else {
        showToast('💡 先点击记录左侧方框打勾完成，即可一键清理');
      }
    });

    // 裁决书弹窗按钮
    els.closeResultBtn.addEventListener('click', closeResultModal);
    els.resultModal.addEventListener('click', (e) => {
      if (e.target === els.resultModal) closeResultModal();
    });

    els.acceptStampBtn.addEventListener('click', () => stampAndRecordCurrent(false));
    els.flipCoinBtn.onclick = handleFlipMercyCoin;

    els.timerStartBtn.addEventListener('click', togglePunishTimer);
    els.timerResetBtn.addEventListener('click', resetPunishTimer);

    els.copyTextBtn.addEventListener('click', () => {
      if (!state.currentResult) return;
      const r = state.currentResult;
      const shareStr = `👑【小满大人专属 · 甜蜜审判大转盘】裁决令\n刑种：${r.categoryEmoji || ''}${r.categoryName || ''}\n惩罚内容：“${r.text}”\n—— 小满大人钦定，愿赌服输，立刻执行！`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareStr).then(() => {
          showToast('📋 惩罚判决文案已复制，快发给TA！');
        }).catch(() => fallbackCopy(shareStr));
      } else {
        fallbackCopy(shareStr);
      }
    });

    els.makePosterBtn.addEventListener('click', () => {
      if (!state.currentResult) return;
      window.soundEngine.playPop();
      const dataUrl = window.PosterGenerator.generate(state.currentResult);
      els.posterPreviewImg.src = dataUrl;
      els.downloadPosterLink.href = dataUrl;
      els.posterModal.classList.remove('hidden');
    });

    els.spinAgainBtn.addEventListener('click', () => {
      const wasTwoStageDone = state.mode === 'two-stage' && state.twoStageStep === 2 && !state.pendingExtraSpin;
      closeResultModal();
      if (wasTwoStageDone) {
        // 宿命双连抽再来一轮重新从第1步定刑种开始
        state.twoStageStep = 1;
        rebuildSlices(false);
      } else if (state.mode === 'chaos') {
        refreshChaosPool();
        rebuildSlices(false);
      }
    });

    // 海报弹窗关闭
    els.closePosterBtn.addEventListener('click', () => els.posterModal.classList.add('hidden'));
    els.posterModal.addEventListener('click', (e) => {
      if (e.target === els.posterModal) els.posterModal.classList.add('hidden');
    });

    // 题库管理弹窗
    els.openPoolBtn.addEventListener('click', () => {
      window.soundEngine.playPop();
      openPoolModal();
    });
    els.closePoolBtn.addEventListener('click', () => els.poolModal.classList.add('hidden'));
    els.poolModal.addEventListener('click', (e) => {
      if (e.target === els.poolModal) els.poolModal.classList.add('hidden');
    });

    els.addCustomForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const catId = els.customCatSelect.value;
      const text = els.customTextInput.value.trim();
      if (!text) return;
      const cat = getCategory(catId);
      const newItem = {
        id: 'cust_' + Date.now(),
        short: makeShortLabel(cat.emoji, text),
        text,
        stars: 4,
        isCustom: true
      };
      cat.items.unshift(newItem);
      els.customTextInput.value = '';
      saveCustomItems();
      window.soundEngine.playPop();
      rebuildSlices(false);
      renderPoolModal();
      showToast(`✨ 已添加至【${cat.emoji} ${cat.name}】！`);
    });

    els.toggleAllCatBtn.addEventListener('click', () => {
      const targetCats = state.poolFilterCat === 'all'
        ? state.categories
        : state.categories.filter((c) => c.id === state.poolFilterCat);

      let anyEnabled = false;
      targetCats.forEach((cat) => {
        cat.items.forEach((it) => {
          if (!state.disabledIds.has(it.id)) anyEnabled = true;
        });
      });

      targetCats.forEach((cat) => {
        cat.items.forEach((it) => {
          if (anyEnabled) state.disabledIds.add(it.id);
          else state.disabledIds.delete(it.id);
        });
      });

      saveDisabledIds();
      rebuildSlices(false);
      renderPoolModal();
    });

    els.resetDefaultPoolBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_ITEMS);
      localStorage.removeItem(STORAGE_KEYS.DISABLED_IDS);
      state.disabledIds.clear();
      state.drawnIds.clear();
      state.categories = JSON.parse(JSON.stringify(window.DEFAULT_CATEGORIES));
      window.soundEngine.playPop();
      rebuildSlices(false);
      renderPoolModal();
      showToast('🔄 已恢复原版全部 72 条默认惩罚题库！');
    });

    // 尺寸自适应监听（含 ResizeObserver 实时跟随）
    window.addEventListener('resize', resizeWheelCanvas);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => resizeWheelCanvas());
      ro.observe(els.wheelCanvas);
    }

    bindWheelDragEvents();
  }

  function fallbackCopy(str) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('📋 惩罚文案已复制！');
    } catch (_) {
      showToast('复制失败，请手动长按复制文本');
    }
    ta.remove();
  }

  // ==================== 启动入口 ====================
  function init() {
    cacheDom();
    loadStateFromStorage();
    initMarqueeBulbs();
    bindEvents();
    rebuildSlices(false);
    resizeWheelCanvas();
    lastFrameTime = performance.now();
    requestAnimationFrame(tickPhysics);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
