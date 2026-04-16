const {
  GAME_STATE,
  categoryOrder,
  categoryLabels,
  suitThemes,
  signInRewards,
  eventTasks,
  shopProducts,
  mailTemplates,
  wardrobe,
  levels,
  guideSteps
} = require("./config/game-data");
const { loadPlayerData, savePlayerData } = require("./core/storage");

const screenWidth = wx.getSystemInfoSync().screenWidth;
const screenHeight = wx.getSystemInfoSync().screenHeight;

const canvas = wx.createCanvas();
const context = canvas.getContext("2d");

let currentState = GAME_STATE.LOADING;
let lastTimestamp = 0;
let loadingElapsed = 0;
let selectedCategory = "hair";
let currentLevelIndex = 0;
let lastResult = null;
let storyIndex = 0;
let guideIndex = 0;
let currentLevelPage = 0;
let shopMessage = "今日限定池已开启。";
let pendingChoice = null;
let gachaReward = null;
let gachaBatchRewards = [];
let signInMessage = "";
let taskMessage = "";
let eventMessage = "";
let mailMessage = "";
let payMessage = "";

const buttons = [];
const player = loadPlayerData(wardrobe, categoryOrder);

function normalizePlayerEconomy() {
  if (typeof player.ticket !== "number") {
    player.ticket = 0;
  }
  if (typeof player.monthCardDaysLeft !== "number") {
    player.monthCardDaysLeft = 0;
  }
  if (typeof player.monthCardLastClaimKey !== "string") {
    player.monthCardLastClaimKey = "";
  }
  if (player.monthCardActive && player.monthCardDaysLeft <= 0) {
    player.monthCardDaysLeft = 30;
  }
  if (typeof player.pityCounter !== "number") {
    player.pityCounter = 0;
  }
  if (typeof player.endingRoute !== "string") {
    player.endingRoute = "";
  }
  if (!player.endingUnlocked || typeof player.endingUnlocked !== "object") {
    player.endingUnlocked = {};
  }
}

normalizePlayerEconomy();

function getCurrentLevel() {
  return levels[currentLevelIndex];
}

function getTodayDayNumber() {
  return new Date().getDate();
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function canClaimMonthCard() {
  normalizePlayerEconomy();
  if (!player.monthCardActive || player.monthCardDaysLeft <= 0) {
    return false;
  }
  return player.monthCardLastClaimKey !== getTodayKey();
}

function claimMonthCard() {
  normalizePlayerEconomy();
  if (!player.monthCardActive) {
    payMessage = "你还没有开通月卡。";
    return;
  }
  if (player.monthCardDaysLeft <= 0) {
    payMessage = "月卡已到期。";
    return;
  }
  if (!canClaimMonthCard()) {
    payMessage = "今天的月卡奖励已经领取过了。";
    return;
  }

  player.monthCardLastClaimKey = getTodayKey();
  player.monthCardDaysLeft = Math.max(0, player.monthCardDaysLeft - 1);
  player.diamond += 6;
  player.stamina = Math.min(12, player.stamina + 1);
  player.staminaUpdatedAt = Date.now();
  payMessage = "月卡奖励已领取：钻石 +6，体力 +1（剩余 " + player.monthCardDaysLeft + " 天）";
  persistPlayer();
}

function ensureDailyReset() {
  const todayKey = getTodayKey();
  if (player.dailyDayKey === todayKey) {
    return;
  }
  player.dailyDayKey = todayKey;
  player.clearsToday = 0;
  player.gachaToday = 0;
  player.taskClaimedClear1 = false;
  player.taskClaimedGacha1 = false;
  player.taskClaimedCollect8 = false;
  taskMessage = "";
  signInMessage = "";
  eventMessage = "";
  mailMessage = "";
  payMessage = "";
  persistPlayer();
}

function ensureStaminaRegen(nowMs) {
  const MAX_STAMINA = 12;
  const REGEN_INTERVAL_MS = 5 * 60 * 1000;
  const now = typeof nowMs === "number" ? nowMs : Date.now();
  const updatedAt = player.staminaUpdatedAt || now;

  if (player.stamina >= MAX_STAMINA) {
    player.staminaUpdatedAt = now;
    return;
  }

  const elapsed = Math.max(0, now - updatedAt);
  const gained = Math.floor(elapsed / REGEN_INTERVAL_MS);
  if (gained <= 0) {
    return;
  }

  player.stamina = Math.min(MAX_STAMINA, player.stamina + gained);
  player.staminaUpdatedAt = updatedAt + gained * REGEN_INTERVAL_MS;
  persistPlayer();
}

function persistPlayer() {
  savePlayerData(player);
}

function getOwnedCount() {
  return Object.keys(player.unlockedItems).length;
}

function getTotalWardrobeCount() {
  let total = 0;
  for (let i = 0; i < categoryOrder.length; i++) {
    const items = wardrobe[categoryOrder[i]] || [];
    total += items.length;
  }
  return total;
}

function clearButtons() {
  buttons.length = 0;
}

function addButton(id, x, y, w, h, text, meta) {
  buttons.push({ id, x, y, w, h, text, meta: meta || null });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCard(x, y, w, h, fillColor) {
  drawRoundedRect(context, x, y, w, h, 16);
  context.fillStyle = fillColor;
  context.fill();
}

function drawButton(x, y, w, h, label, fillColor, id, meta) {
  drawRoundedRect(context, x, y, w, h, 12);
  context.fillStyle = fillColor;
  context.fill();
  context.fillStyle = "#FFFFFF";
  context.font = "16px sans-serif";
  context.textAlign = "center";
  context.fillText(label, x + w / 2, y + h / 2 + 6);
  addButton(id, x, y, w, h, label, meta);
}

function getItemById(category, itemId) {
  const items = wardrobe[category] || [];
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === itemId) {
      return items[i];
    }
  }
  return items[0] || null;
}

function isItemUnlocked(itemId) {
  return !!player.unlockedItems[itemId];
}

function getCurrentOutfitItems() {
  const outfitItems = {};
  for (let i = 0; i < categoryOrder.length; i++) {
    const category = categoryOrder[i];
    outfitItems[category] = getItemById(category, player.outfit[category]);
  }
  return outfitItems;
}

function getSuitBonus(outfitItems, targetTags) {
  let bestBonus = 0;
  for (let i = 0; i < suitThemes.length; i++) {
    const theme = suitThemes[i];
    let ownedPieces = 0;
    let hitTheme = false;

    for (let j = 0; j < categoryOrder.length; j++) {
      const item = outfitItems[categoryOrder[j]];
      if (!item) {
        continue;
      }
      for (let k = 0; k < theme.tags.length; k++) {
        if (item.style.indexOf(theme.tags[k]) !== -1) {
          ownedPieces += 1;
          break;
        }
      }
    }

    for (let m = 0; m < theme.tags.length; m++) {
      if (targetTags.indexOf(theme.tags[m]) !== -1) {
        hitTheme = true;
        break;
      }
    }

    if (hitTheme && ownedPieces >= 3) {
      bestBonus = Math.max(bestBonus, theme.bonus);
    }
  }
  return bestBonus;
}

function getStyleScore(outfitItems, level) {
  let matched = 0;
  let bonus = 20;

  for (let i = 0; i < categoryOrder.length; i++) {
    const item = outfitItems[categoryOrder[i]];
    if (!item) {
      continue;
    }

    for (let j = 0; j < level.targetTags.length; j++) {
      if (item.style.indexOf(level.targetTags[j]) !== -1) {
        matched += 1;
      }
    }

    if (item.rarity === "SR") {
      bonus += 2;
    } else if (item.rarity === "SSR") {
      bonus += 4;
    }
  }

  if (outfitItems.dress && outfitItems.dress.id !== "dress_none") {
    if (level.targetTags.indexOf("formal") !== -1) {
      bonus -= 6;
    }
    if (level.targetTags.indexOf("party") === -1) {
      bonus -= 2;
    }
  }

  bonus += getSuitBonus(outfitItems, level.targetTags);
  return Math.max(30, Math.min(100, 32 + matched * 9 + bonus));
}

function getResultComment(score, level) {
  if (score >= 92) {
    return "你直接成为全场焦点，连空气都在为你让路。";
  }
  if (score >= level.passingScore) {
    return "风格命中得很准，这一章你稳稳拿下。";
  }
  return "整体还差一点点，再围绕主题标签调整会更稳。";
}

function startLevel(levelIndex) {
  const level = levels[levelIndex];
  if (!level) {
    return;
  }
  if (levelIndex > 0 && player.clearedLevels.indexOf(levels[levelIndex - 1].id) === -1) {
    return;
  }
  if (player.stamina < level.staminaCost) {
    shopMessage = "体力不足，先去衣橱领取福利或稍后恢复。";
    currentState = GAME_STATE.SHOP;
    return;
  }
  currentLevelIndex = levelIndex;
  selectedCategory = "hair";
  currentState = GAME_STATE.DRESS;
}

function submitOutfit() {
  const level = getCurrentLevel();
  const outfitItems = getCurrentOutfitItems();
  const score = getStyleScore(outfitItems, level);
  const passed = score >= level.passingScore;
  const firstClear = player.clearedLevels.indexOf(level.id) === -1;

  player.stamina = Math.max(0, player.stamina - level.staminaCost);
  player.staminaUpdatedAt = Date.now();
  lastResult = {
    score,
    passed,
    firstClear,
    comment: getResultComment(score, level)
  };

  if (passed) {
    player.totalClears += 1;
    ensureDailyReset();
    player.clearsToday += 1;
    if (firstClear) {
      player.clearedLevels.push(level.id);
      player.gold += level.reward.gold;
      player.diamond += level.reward.diamond;
    } else {
      player.gold += 40;
    }
    if (score > player.bestScore) {
      player.bestScore = score;
    }
  }

  persistPlayer();
  currentState = GAME_STATE.RESULT;
}

function finishStory() {
  const finishedLevel = getCurrentLevel();
  storyIndex = 0;
  pendingChoice = null;
  if (finishedLevel && finishedLevel.id === "finale") {
    const bestHero = getTopAffectionHero();
    player.endingRoute = bestHero;
    player.endingUnlocked[bestHero] = true;
    eventMessage = "你解锁了「" + bestHero + " 结局」";
  }
  if (currentLevelIndex < levels.length - 1) {
    currentLevelIndex += 1;
    currentLevelPage = Math.floor(currentLevelIndex / 4);
  }
  persistPlayer();
  currentState = GAME_STATE.HOME;
}

function getTopAffectionHero() {
  const heroes = ["顾言", "陆川", "沈星野"];
  let bestHero = heroes[0];
  for (let i = 1; i < heroes.length; i++) {
    if ((player.affection[heroes[i]] || 0) > (player.affection[bestHero] || 0)) {
      bestHero = heroes[i];
    }
  }
  return bestHero;
}

function advanceStory() {
  const level = getCurrentLevel();
  const segment = level.story[storyIndex];

  if (segment && segment.choices) {
    pendingChoice = segment.choices;
    return;
  }

  if (segment && segment.affection) {
    player.affection[level.hero] += segment.affection;
  }

  storyIndex += 1;
  if (storyIndex >= level.story.length) {
    finishStory();
    return;
  }
  persistPlayer();
}

function confirmChoice(choiceIndex) {
  const level = getCurrentLevel();
  const segment = level.story[storyIndex];
  if (!segment || !segment.choices || !segment.choices[choiceIndex]) {
    return;
  }

  const choice = segment.choices[choiceIndex];
  player.affection[level.hero] += choice.affection || 0;
  storyIndex += 1;
  pendingChoice = null;
  if (storyIndex >= level.story.length) {
    finishStory();
    return;
  }
  persistPlayer();
}

function runGacha() {
  runGachaWithMode("diamond");
}

function pickRewardItem(lockedItems, forceRare) {
  if (lockedItems.length === 0) {
    return null;
  }
  if (!forceRare) {
    return lockedItems[Math.floor(Math.random() * lockedItems.length)];
  }
  const rareItems = lockedItems.filter(function (item) {
    return item.rarity === "SR" || item.rarity === "SSR";
  });
  if (rareItems.length > 0) {
    return rareItems[Math.floor(Math.random() * rareItems.length)];
  }
  return lockedItems[Math.floor(Math.random() * lockedItems.length)];
}

function runGachaWithMode(mode, drawCount) {
  normalizePlayerEconomy();
  const count = drawCount || 1;
  const useTicket = mode === "ticket";
  const cost = useTicket ? count : count * 10;
  if (useTicket) {
    if (player.ticket < cost) {
      shopMessage = "限定券不足，需要 " + cost + " 张。";
      return;
    }
  } else {
    if (player.diamond < cost) {
      shopMessage = "钻石不足，需要 " + cost + " 钻石。";
      return;
    }
  }

  if (useTicket) {
    player.ticket -= cost;
  } else {
    player.diamond -= cost;
  }
  gachaBatchRewards = [];
  let convertedGold = 0;
  for (let drawIndex = 0; drawIndex < count; drawIndex++) {
    const lockedItems = [];
    for (let i = 0; i < categoryOrder.length; i++) {
      const items = wardrobe[categoryOrder[i]];
      for (let j = 0; j < items.length; j++) {
        if (!isItemUnlocked(items[j].id)) {
          lockedItems.push(items[j]);
        }
      }
    }

    if (lockedItems.length === 0) {
      convertedGold += 120;
      continue;
    }

    const forceRare = player.pityCounter >= 9;
    const picked = pickRewardItem(lockedItems, forceRare);
    if (!picked) {
      convertedGold += 120;
      continue;
    }
    player.unlockedItems[picked.id] = true;
    gachaBatchRewards.push(picked);
    if (picked.rarity === "SR" || picked.rarity === "SSR") {
      player.pityCounter = 0;
    } else {
      player.pityCounter += 1;
    }
  }

  player.totalGacha += count;
  ensureDailyReset();
  player.gachaToday += count;
  if (convertedGold > 0) {
    player.gold += convertedGold;
  }

  gachaReward = gachaBatchRewards[0] || null;
  if (gachaBatchRewards.length === 0) {
    shopMessage = "衣橱已全收集，本次抽卡自动转化金币 +" + convertedGold + "。";
  } else if (count > 1) {
    shopMessage = "十连完成，解锁 " + gachaBatchRewards.length + " 件服装，保底计数 " + player.pityCounter + "。";
  } else {
    shopMessage = "恭喜解锁：" + gachaReward.name + "（" + gachaReward.rarity + "）" + (useTicket ? "，消耗限定券 1" : "，消耗钻石 10");
  }
  persistPlayer();
  currentState = GAME_STATE.GACHA_RESULT;
}

function restoreStamina() {
  player.stamina = Math.min(12, player.stamina + 3);
  player.staminaUpdatedAt = Date.now();
  shopMessage = "已领取福利视频，体力 +3。";
  persistPlayer();
}

function claimSignIn() {
  const today = getTodayDayNumber();
  if (player.lastSignInDay === today) {
    signInMessage = "今天已经签到过了。";
    return;
  }

  player.lastSignInDay = today;
  player.signInDays = Math.min(7, player.signInDays + 1);
  const reward = signInRewards[player.signInDays - 1];

  if (reward.label === "金币") {
    player.gold += reward.amount;
  } else if (reward.label === "体力") {
    player.stamina = Math.min(12, player.stamina + reward.amount);
    player.staminaUpdatedAt = Date.now();
  } else if (reward.label === "钻石") {
    player.diamond += reward.amount;
  } else if (reward.label === "限定券") {
    normalizePlayerEconomy();
    player.ticket += reward.amount;
  } else {
    player.diamond += 20;
  }

  signInMessage = "签到成功，获得" + reward.label + " +" + reward.amount;
  persistPlayer();
}

function getTaskProgress() {
  ensureDailyReset();
  return [
    { id: "clear_1", title: "今日通关 1 次", progress: Math.min(player.clearsToday || 0, 1), target: 1, reward: "钻石 +5", claimed: !!player.taskClaimedClear1 },
    { id: "gacha_1", title: "今日抽卡 1 次", progress: Math.min(player.gachaToday || 0, 1), target: 1, reward: "金币 +100", claimed: !!player.taskClaimedGacha1 },
    { id: "collect_8", title: "累计收集 8 件服装", progress: Math.min(getOwnedCount(), 8), target: 8, reward: "体力 +2", claimed: !!player.taskClaimedCollect8 }
  ];
}

function claimTask(taskId) {
  const tasks = getTaskProgress();
  let task = null;
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === taskId) {
      task = tasks[i];
      break;
    }
  }
  if (!task) {
    return;
  }
  if (task.claimed) {
    taskMessage = "这个任务奖励已经领过了。";
    return;
  }
  if (task.progress < task.target) {
    taskMessage = "任务还没完成。";
    return;
  }

  if (taskId === "clear_1") {
    player.diamond += 5;
    player.taskClaimedClear1 = true;
  } else if (taskId === "gacha_1") {
    player.gold += 100;
    player.taskClaimedGacha1 = true;
  } else if (taskId === "collect_8") {
    player.stamina = Math.min(12, player.stamina + 2);
    player.staminaUpdatedAt = Date.now();
    player.taskClaimedCollect8 = true;
  }

  taskMessage = "已领取：" + task.reward;
  persistPlayer();
}

function claimEvent(eventId) {
  if (player.eventClaimed[eventId]) {
    eventMessage = "这个活动奖励已经领取。";
    return;
  }

  if (eventId === "event_login") {
    player.diamond += 30;
  } else if (eventId === "event_clear3") {
    if (player.clearedLevels.length < 3) {
      eventMessage = "还需要先通关 3 章。";
      return;
    }
    normalizePlayerEconomy();
    player.ticket += 1;
  } else if (eventId === "event_gacha3") {
    if (player.totalGacha < 3) {
      eventMessage = "还需要再抽卡几次。";
      return;
    }
    player.gold += 300;
  }

  player.eventClaimed[eventId] = true;
  eventMessage = "活动奖励已领取。";
  persistPlayer();
}

function claimMail(mailId) {
  if (player.mailClaimed[mailId]) {
    mailMessage = "该邮件奖励已领取。";
    return;
  }

  let selected = null;
  for (let i = 0; i < mailTemplates.length; i++) {
    if (mailTemplates[i].id === mailId) {
      selected = mailTemplates[i];
      break;
    }
  }
  if (!selected) {
    return;
  }

  if (selected.reward.gold) {
    player.gold += selected.reward.gold;
  }
  if (selected.reward.diamond) {
    player.diamond += selected.reward.diamond;
  }
  if (selected.reward.stamina) {
    player.stamina = Math.min(12, player.stamina + selected.reward.stamina);
  }

  player.mailClaimed[mailId] = true;
  mailMessage = "已领取邮件：" + selected.title;
  persistPlayer();
}

function buyProduct(productId) {
  if (productId === "first_recharge") {
    if (player.firstRechargeBought) {
      payMessage = "首充礼包已经购买过了。";
      return;
    }
    player.firstRechargeBought = true;
    player.diamond += 120;
    player.gold += 300;
    payMessage = "模拟购买成功：首充礼包到账。";
  } else if (productId === "month_card") {
    player.monthCardActive = true;
    normalizePlayerEconomy();
    player.monthCardDaysLeft = Math.max(player.monthCardDaysLeft, 30);
    player.monthCardLastClaimKey = "";
    player.diamond += 30;
    player.stamina = Math.min(12, player.stamina + 2);
    player.staminaUpdatedAt = Date.now();
    payMessage = "模拟购买成功：月卡已激活（可领取 30 天）。已发放开通礼包：钻石 +30，体力 +2。";
  } else if (productId === "fashion_pass") {
    player.gold += 500;
    player.diamond += 50;
    payMessage = "模拟购买成功：时尚战令奖励已发放。";
  }
  persistPlayer();
}

function getHighestRarity(items) {
  if (items.some(function (item) { return item.rarity === "SSR"; })) {
    return "SSR";
  }
  if (items.some(function (item) { return item.rarity === "SR"; })) {
    return "SR";
  }
  return "R";
}

function drawLoading() {
  context.fillStyle = "#FFEFF6";
  context.fillRect(0, 0, screenWidth, screenHeight);
  context.fillStyle = "#FF7AA2";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("少女心装扮物语", screenWidth / 2, screenHeight / 2 - 18);
  context.fillStyle = "#999999";
  context.font = "14px sans-serif";
  context.fillText("正在进入心动都市...", screenWidth / 2, screenHeight / 2 + 14);
}

function drawTopBar() {
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, screenWidth, 54);
  context.fillStyle = "#FF7AA2";
  context.font = "14px sans-serif";
  context.textAlign = "left";
  context.fillText("金币 " + player.gold, 16, 32);
  context.fillText("钻石 " + player.diamond, 106, 32);
  context.fillText("券 " + (player.ticket || 0), 190, 32);
  context.fillText("体力 " + player.stamina, 246, 32);
  if (canClaimMonthCard()) {
    context.fillStyle = "#F39B42";
    context.font = "12px sans-serif";
    context.fillText("月卡可领", screenWidth - 76, 32);
  }
}

function drawGuideScene() {
  clearButtons();
  context.fillStyle = "#FFF4FA";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawCard(24, 120, screenWidth - 48, 240, "#FFFFFF");
  context.fillStyle = "#FF7AA2";
  context.font = "24px sans-serif";
  context.textAlign = "center";
  context.fillText("新手引导", screenWidth / 2, 170);
  context.fillStyle = "#444444";
  context.font = "16px sans-serif";
  context.fillText(guideSteps[guideIndex], screenWidth / 2, 240);
  context.font = "14px sans-serif";
  context.fillStyle = "#888888";
  context.fillText((guideIndex + 1) + " / " + guideSteps.length, screenWidth / 2, 290);
  drawButton(44, 420, screenWidth - 88, 48, guideIndex === guideSteps.length - 1 ? "开始心动旅程" : "下一步", "#FF8FB4", "guide_next");
}

function drawHome() {
  clearButtons();
  const level = levels[currentLevelIndex];
  context.fillStyle = "#FFEFF6";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#FF7AA2";
  context.font = "28px sans-serif";
  context.textAlign = "center";
  context.fillText("少女心装扮物语", screenWidth / 2, 92);
  drawCard(20, 118, screenWidth - 40, 112, "#FFF8FC");
  context.fillStyle = "#333333";
  context.font = "18px sans-serif";
  context.fillText(level.title, screenWidth / 2, 152);
  context.font = "14px sans-serif";
  context.fillText(level.description, screenWidth / 2, 182);
  context.fillText("最佳分数 " + player.bestScore + "  |  当前男主 " + level.hero, screenWidth / 2, 208);
  context.strokeStyle = "#F4B7CB";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(48, 266);
  context.lineTo(screenWidth - 48, 266);
  context.stroke();

  const levelsPerPage = 4;
  const totalPages = Math.ceil(levels.length / levelsPerPage);
  currentLevelPage = Math.max(0, Math.min(currentLevelPage, totalPages - 1));
  const startIndex = currentLevelPage * levelsPerPage;
  const pageLevels = levels.slice(startIndex, startIndex + levelsPerPage);
  for (let i = 0; i < pageLevels.length; i++) {
    const levelIndex = startIndex + i;
    const item = levels[levelIndex];
    const unlocked = levelIndex === 0 || player.clearedLevels.indexOf(levels[levelIndex - 1].id) !== -1;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 96 + col * (screenWidth - 192);
    const y = 252 + row * 84;
    drawRoundedRect(context, x - 46, y - 12, 92, 74, 18);
    context.fillStyle = levelIndex === currentLevelIndex ? "#FFD5E4" : "#FFFFFF";
    context.fill();
    context.beginPath();
    context.fillStyle = unlocked ? "#FF8FB4" : "#D8D8D8";
    context.arc(x, y + 6, 18, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#FFFFFF";
    context.font = "16px sans-serif";
    context.textAlign = "center";
    context.fillText(String(levelIndex + 1), x, y + 12);
    context.fillStyle = unlocked ? "#444444" : "#B6B6B6";
    context.font = "14px sans-serif";
    context.fillText(item.title, x, y + 42);
    context.font = "11px sans-serif";
    context.fillText(unlocked ? "已开放" : "未解锁", x, y + 58);
    addButton("open_level", x - 46, y - 12, 92, 74, item.title, { levelIndex: levelIndex, unlocked });
  }
  context.fillStyle = "#A1546D";
  context.font = "12px sans-serif";
  context.textAlign = "center";
  context.fillText("章节页 " + (currentLevelPage + 1) + " / " + totalPages, screenWidth / 2, 386);
  if (currentLevelPage > 0) {
    drawButton(22, 366, 92, 30, "上一页", "#F0B8CC", "home_prev_page");
  }
  if (currentLevelPage < totalPages - 1) {
    drawButton(screenWidth - 114, 366, 92, 30, "下一页", "#F0B8CC", "home_next_page");
  }

  drawCard(20, 400, screenWidth - 40, 84, "#FFFFFF");
  context.fillStyle = "#555555";
  context.font = "13px sans-serif";
  context.textAlign = "left";
  context.fillText("衣橱收藏：" + getOwnedCount() + " / " + getTotalWardrobeCount(), 34, 430);
  context.fillText("顾言 " + player.affection["顾言"] + "  陆川 " + player.affection["陆川"] + "  沈星野 " + player.affection["沈星野"], 34, 455);
  context.fillText("云存档快照已启用  |  限定券 " + (player.ticket || 0) + " 张", 34, 476);
  if (player.endingRoute) {
    context.fillStyle = "#8E68D8";
    context.font = "12px sans-serif";
    context.fillText("已解锁结局：" + player.endingRoute + " 线", 34, 494);
  }
  if (player.monthCardActive) {
    context.fillStyle = "#666666";
    context.font = "12px sans-serif";
    context.fillText("月卡剩余 " + (player.monthCardDaysLeft || 0) + " 天" + (canClaimMonthCard() ? "（今日可领）" : "（今日已领）"), 34, player.endingRoute ? 512 : 496);
    if (canClaimMonthCard()) {
      drawButton(screenWidth - 170, 486, 146, 30, "领取今日月卡", "#F7B56E", "claim_monthcard");
    }
  }

  const menuWidth = (screenWidth - 108) / 5;
  drawButton(34, 498, screenWidth - 68, 42, "开始当前章节", "#FF8FB4", "dress");
  drawButton(24, 548, menuWidth, 36, "剧情", "#F7B56E", "story");
  drawButton(34 + menuWidth, 548, menuWidth, 36, "衣橱", "#7BCBEF", "shop");
  drawButton(44 + menuWidth * 2, 548, menuWidth, 36, "签到", "#7AC7A1", "signin");
  drawButton(54 + menuWidth * 3, 548, menuWidth, 36, "任务", "#A892E8", "tasks");
  drawButton(64 + menuWidth * 4, 548, menuWidth, 36, "活动", "#FFB26C", "event");
}

function drawAvatarPreview(outfitItems) {
  const cardX = 18;
  const cardY = 70;
  const cardW = screenWidth * 0.44;
  const cardH = 298;
  drawCard(cardX, cardY, cardW, cardH, "#FFFDFE");
  context.fillStyle = "#FFE0EA";
  context.beginPath();
  context.arc(cardX + cardW / 2, cardY + 52, 28, 0, Math.PI * 2);
  context.fill();

  if (outfitItems.hair && outfitItems.hair.color) {
    context.fillStyle = outfitItems.hair.color;
    context.beginPath();
    context.arc(cardX + cardW / 2, cardY + 44, 30, Math.PI, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "#F7D8D0";
  drawRoundedRect(context, cardX + cardW / 2 - 22, cardY + 82, 44, 96, 18);
  context.fill();

  if (outfitItems.dress && outfitItems.dress.id !== "dress_none") {
    context.fillStyle = outfitItems.dress.color;
    drawRoundedRect(context, cardX + cardW / 2 - 38, cardY + 106, 76, 104, 14);
    context.fill();
  } else {
    if (outfitItems.top) {
      context.fillStyle = outfitItems.top.color;
      drawRoundedRect(context, cardX + cardW / 2 - 34, cardY + 106, 68, 48, 12);
      context.fill();
    }
    if (outfitItems.bottom) {
      context.fillStyle = outfitItems.bottom.color;
      drawRoundedRect(context, cardX + cardW / 2 - 34, cardY + 154, 68, 56, 12);
      context.fill();
    }
  }

  if (outfitItems.shoes) {
    context.fillStyle = outfitItems.shoes.color;
    context.fillRect(cardX + cardW / 2 - 30, cardY + 216, 22, 40);
    context.fillRect(cardX + cardW / 2 + 8, cardY + 216, 22, 40);
  }

  if (outfitItems.accessory && outfitItems.accessory.id !== "acc_watch") {
    context.fillStyle = outfitItems.accessory.color;
    context.beginPath();
    context.arc(cardX + cardW / 2 + 24, cardY + 58, 6, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "#555555";
  context.font = "14px sans-serif";
  context.textAlign = "center";
  context.fillText("角色预览", cardX + cardW / 2, cardY + 282);
}

function drawDressScene() {
  clearButtons();
  const level = getCurrentLevel();
  const outfitItems = getCurrentOutfitItems();
  const infoX = screenWidth * 0.44 + 28;
  const infoW = screenWidth - infoX - 14;
  context.fillStyle = "#FDF8FF";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  drawAvatarPreview(outfitItems);
  context.fillStyle = "#FF7AA2";
  context.font = "18px sans-serif";
  context.textAlign = "center";
  context.fillText(level.title, screenWidth / 2, 84);
  drawCard(infoX, 70, infoW, 114, "#FFF8FC");
  context.fillStyle = "#444444";
  context.font = "13px sans-serif";
  context.textAlign = "left";
  context.fillText("主题标签：" + level.targetTags.join(" / "), infoX + 12, 98);
  context.fillText("关卡要求：" + level.description, infoX + 12, 124);
  context.fillText("及格线：" + level.passingScore + "  体力-" + level.staminaCost, infoX + 12, 150);
  context.fillText("当前评分：" + getStyleScore(outfitItems, level), infoX + 12, 176);

  const tabRows = [["hair", "top", "bottom"], ["dress", "shoes", "accessory"]];
  const tabW = infoW / 3;
  for (let row = 0; row < tabRows.length; row++) {
    for (let col = 0; col < tabRows[row].length; col++) {
      const category = tabRows[row][col];
      const x = infoX + col * tabW;
      const y = 196 + row * 36;
      drawRoundedRect(context, x, y, tabW - 4, 28, 8);
      context.fillStyle = selectedCategory === category ? "#FF8FB4" : "#FFD9E6";
      context.fill();
      context.fillStyle = selectedCategory === category ? "#FFFFFF" : "#A1546D";
      context.font = "12px sans-serif";
      context.textAlign = "center";
      context.fillText(categoryLabels[category], x + (tabW - 4) / 2, y + 19);
      addButton("select_category", x, y, tabW - 4, 28, categoryLabels[category], { category });
    }
  }

  const options = wardrobe[selectedCategory];
  for (let i = 0; i < options.length; i++) {
    const option = options[i];
    const y = 274 + i * 54;
    const unlocked = isItemUnlocked(option.id);
    drawRoundedRect(context, infoX, y, infoW, 46, 10);
    context.fillStyle = player.outfit[selectedCategory] === option.id ? "#FFE0EA" : "#FFFFFF";
    context.fill();
    context.fillStyle = option.color || "#EFEFEF";
    context.fillRect(infoX + 10, y + 9, 28, 28);
    context.fillStyle = unlocked ? "#333333" : "#AAAAAA";
    context.font = "13px sans-serif";
    context.textAlign = "left";
    context.fillText(option.name, infoX + 48, y + 19);
    context.font = "11px sans-serif";
    context.fillStyle = unlocked ? "#777777" : "#C0C0C0";
    context.fillText((option.style.join(" / ") || "无") + "  " + option.rarity, infoX + 48, y + 35);
    context.textAlign = "right";
    context.fillText(unlocked ? "已拥有" : "未解锁", infoX + infoW - 10, y + 28);
    addButton("select_item", infoX, y, infoW, 46, option.name, { category: selectedCategory, itemId: option.id, unlocked });
  }

  context.fillStyle = "#7E6A86";
  context.font = "11px sans-serif";
  context.textAlign = "left";
  context.fillText("套装共鸣：命中 3 件同主题可额外加分。", infoX, 508);
  drawButton(16, screenHeight - 52, 82, 36, "返回", "#D8A3B7", "back_home");
  drawButton(screenWidth - 134, screenHeight - 52, 118, 36, "提交搭配", "#FF7AA2", "submit_outfit");
}

function drawResultScene() {
  clearButtons();
  const level = getCurrentLevel();
  context.fillStyle = "#FFF8FC";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  drawCard(24, 88, screenWidth - 48, 294, "#FFFFFF");
  context.fillStyle = "#FF7AA2";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText(lastResult.passed ? "挑战成功" : "挑战失败", screenWidth / 2, 132);
  context.fillStyle = "#333333";
  context.font = "16px sans-serif";
  context.fillText(level.title, screenWidth / 2, 168);
  context.font = "44px sans-serif";
  context.fillText(String(lastResult.score), screenWidth / 2, 234);
  context.font = "14px sans-serif";
  context.fillText("综合评分", screenWidth / 2, 262);
  context.fillStyle = "#666666";
  context.font = "15px sans-serif";
  context.fillText(lastResult.comment, screenWidth / 2, 306);
  context.fillStyle = "#F28AA8";
  context.fillText(lastResult.passed ? (lastResult.firstClear ? "首通奖励：金币 +" + level.reward.gold + "  钻石 +" + level.reward.diamond : "重复通关：金币 +40") : "建议围绕主题标签继续优化搭配。", screenWidth / 2, 344);
  drawButton(34, 414, screenWidth - 68, 44, lastResult.passed ? "进入剧情" : "重新挑战", "#FF8FB4", lastResult.passed ? "story" : "dress");
  drawButton(34, 472, screenWidth - 68, 44, "返回首页", "#D8A3B7", "back_home");
}

function drawStoryScene() {
  clearButtons();
  const level = getCurrentLevel();
  const segment = level.story[storyIndex] || level.story[level.story.length - 1];
  const cardHeight = pendingChoice ? 196 : 118;
  context.fillStyle = "#FFF8F2";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  drawCard(22, 72, screenWidth - 44, 364, "#FFFFFF");
  context.fillStyle = "#FF7AA2";
  context.font = "20px sans-serif";
  context.textAlign = "center";
  context.fillText(level.title + " · 剧情", screenWidth / 2, 112);
  drawRoundedRect(context, 42, 136, screenWidth - 84, 104, 14);
  context.fillStyle = "#FFE6EF";
  context.fill();
  context.fillStyle = "#A1546D";
  context.font = "16px sans-serif";
  context.textAlign = "left";
  context.fillText(segment.speaker, 58, 168);
  context.fillStyle = "#444444";
  context.font = "15px sans-serif";
  wrapText(segment.text, 58, 198, screenWidth - 116, 28);
  drawCard(42, 258, screenWidth - 84, cardHeight, "#FFF8FC");
  context.fillStyle = "#666666";
  context.font = "14px sans-serif";
  context.fillText("顾言好感 " + player.affection["顾言"], 58, 290);
  context.fillText("陆川好感 " + player.affection["陆川"], 58, 316);
  context.fillText("沈星野好感 " + player.affection["沈星野"], 58, 342);

  if (pendingChoice) {
    for (let i = 0; i < pendingChoice.length; i++) {
      drawButton(56, 362 + i * 44, screenWidth - 112, 34, pendingChoice[i].text, "#FFB1C9", "story_choice", { choiceIndex: i });
    }
  }

  drawButton(24, screenHeight - 52, 84, 36, "首页", "#D8A3B7", "back_home");
  drawButton(screenWidth - 136, screenHeight - 52, 120, 36, pendingChoice ? "请选择" : (storyIndex >= level.story.length - 1 ? "章节结束" : "下一句"), "#F7B56E", "story_next");
}

function drawShopScene() {
  clearButtons();
  context.fillStyle = "#F2FBFF";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#FF7AA2";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("梦想衣橱", screenWidth / 2, 84);
  drawCard(20, 110, screenWidth - 40, 92, "#FFFFFF");
  context.fillStyle = "#333333";
  context.font = "17px sans-serif";
  context.textAlign = "left";
  context.fillText("星愿抽卡", 34, 140);
  context.font = "13px sans-serif";
  context.fillStyle = "#666666";
  context.fillText("钻石抽：10 钻石；限定抽：1 张限定券。", 34, 166);
  context.fillText(shopMessage, 34, 188);
  drawButton(screenWidth - 330, 132, 92, 40, "钻石抽", "#7BCBEF", "gacha_once");
  drawButton(screenWidth - 226, 132, 92, 40, "钻十连", "#4EA4CE", "gacha_ten");
  drawButton(screenWidth - 122, 132, 92, 40, "券抽", "#5EA7F3", "gacha_ticket");
  drawButton(screenWidth - 122, 178, 92, 40, "券十连", "#4A86DB", "gacha_ticket_ten");
  drawCard(20, 224, screenWidth - 40, 74, "#FFFFFF");
  context.fillStyle = "#333333";
  context.font = "16px sans-serif";
  context.fillText("福利视频", 34, 252);
  context.font = "13px sans-serif";
  context.fillStyle = "#666666";
  context.fillText("模拟激励广告奖励：领取体力 +3。", 34, 276);
  drawButton(screenWidth - 128, 240, 92, 40, "领取", "#77C889", "watch_ad");
  drawCard(20, 320, screenWidth - 40, 122, "#FFFFFF");
  context.fillStyle = "#333333";
  context.font = "16px sans-serif";
  context.fillText("衣橱收藏", 34, 348);
  context.font = "13px sans-serif";
  context.fillStyle = "#666666";
  context.fillText("已解锁服装：" + getOwnedCount(), 34, 372);
  context.fillText("最高分数：" + player.bestScore, 34, 396);
  context.fillText("当前章节：第 " + (currentLevelIndex + 1) + " 章  |  限定券：" + (player.ticket || 0), 34, 420);
  drawButton(16, screenHeight - 52, 80, 36, "返回", "#9FD2E8", "back_home");
  drawButton(screenWidth - 252, screenHeight - 52, 110, 36, "图鉴", "#7BCBEF", "collection");
  drawButton(screenWidth - 132, screenHeight - 52, 116, 36, "充值", "#5BA9F5", "pay");
}

function drawSignInScene() {
  clearButtons();
  context.fillStyle = "#F3FFF8";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#59B483";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("七日签到", screenWidth / 2, 84);

  for (let i = 0; i < signInRewards.length; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const x = 20 + col * (screenWidth / 2);
    const y = 118 + row * 92;
    const claimed = i < player.signInDays;
    drawCard(x, y, screenWidth / 2 - 30, 72, claimed ? "#DFF5E7" : "#FFFFFF");
    context.fillStyle = "#333333";
    context.font = "15px sans-serif";
    context.textAlign = "left";
    context.fillText("第 " + signInRewards[i].day + " 天", x + 14, y + 26);
    context.font = "13px sans-serif";
    context.fillStyle = "#666666";
    context.fillText(signInRewards[i].label + " +" + signInRewards[i].amount, x + 14, y + 50);
    context.textAlign = "right";
    context.fillText(claimed ? "已领" : "待领", x + screenWidth / 2 - 44, y + 50);
  }

  drawCard(20, 490, screenWidth - 40, 62, "#FFFFFF");
  context.fillStyle = "#555555";
  context.font = "13px sans-serif";
  context.textAlign = "left";
  context.fillText(signInMessage || "每日签到可稳定补充资源，适合首发留存。", 34, 528);
  drawButton(24, screenHeight - 52, 84, 36, "返回", "#8BC6A5", "back_home");
  drawButton(screenWidth - 144, screenHeight - 52, 128, 36, "立即签到", "#59B483", "claim_signin");
}

function drawTasksScene() {
  clearButtons();
  const tasks = getTaskProgress();
  context.fillStyle = "#F7F3FF";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#8E68D8";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("每日任务", screenWidth / 2, 84);

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    const y = 120 + i * 106;
    drawCard(20, y, screenWidth - 40, 86, "#FFFFFF");
    context.fillStyle = "#333333";
    context.font = "16px sans-serif";
    context.textAlign = "left";
    context.fillText(task.title, 34, y + 28);
    context.font = "13px sans-serif";
    context.fillStyle = "#666666";
    context.fillText("进度 " + task.progress + " / " + task.target, 34, y + 52);
    context.fillText("奖励 " + task.reward, 34, y + 72);
    drawButton(screenWidth - 126, y + 24, 92, 34, task.claimed ? "已领取" : "领取", task.claimed ? "#C9C1E8" : "#A892E8", "claim_task", { taskId: task.id });
  }

  drawCard(20, 450, screenWidth - 40, 62, "#FFFFFF");
  context.fillStyle = "#555555";
  context.font = "13px sans-serif";
  context.textAlign = "left";
  context.fillText(taskMessage || "任务系统适合搭配活跃奖励和商业化节奏。", 34, 488);
  drawButton(24, screenHeight - 52, 84, 36, "返回", "#B89AEF", "back_home");
  drawButton(screenWidth - 144, screenHeight - 52, 128, 36, "前往衣橱", "#8E68D8", "shop");
}

function drawEventScene() {
  clearButtons();
  context.fillStyle = "#FFF7EE";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#F39B42";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("限时活动中心", screenWidth / 2, 84);

  for (let i = 0; i < eventTasks.length; i++) {
    const eventItem = eventTasks[i];
    const y = 120 + i * 106;
    drawCard(20, y, screenWidth - 40, 86, "#FFFFFF");
    context.fillStyle = "#333333";
    context.font = "16px sans-serif";
    context.textAlign = "left";
    context.fillText(eventItem.title, 34, y + 28);
    context.font = "13px sans-serif";
    context.fillStyle = "#666666";
    context.fillText(eventItem.desc, 34, y + 52);
    context.fillText("奖励 " + eventItem.reward, 34, y + 72);
    drawButton(screenWidth - 126, y + 24, 92, 34, player.eventClaimed[eventItem.id] ? "已领" : "领取", player.eventClaimed[eventItem.id] ? "#E0D7CB" : "#FFB26C", "claim_event", { eventId: eventItem.id });
  }

  drawCard(20, 450, screenWidth - 40, 62, "#FFFFFF");
  context.fillStyle = "#555555";
  context.font = "13px sans-serif";
  context.textAlign = "left";
  context.fillText(eventMessage || "限时活动适合配合首发投放和开服节奏。", 34, 488);
  drawButton(24, screenHeight - 52, 84, 36, "返回", "#F0A45A", "back_home");
  drawButton(screenWidth - 144, screenHeight - 52, 128, 36, "邮件", "#FFB26C", "mail");
}

function drawMailScene() {
  clearButtons();
  context.fillStyle = "#F8FBFF";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#6A98D6";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("邮箱", screenWidth / 2, 84);

  for (let i = 0; i < mailTemplates.length; i++) {
    const mail = mailTemplates[i];
    const y = 120 + i * 106;
    drawCard(20, y, screenWidth - 40, 86, "#FFFFFF");
    context.fillStyle = "#333333";
    context.font = "16px sans-serif";
    context.textAlign = "left";
    context.fillText(mail.title, 34, y + 28);
    context.font = "13px sans-serif";
    context.fillStyle = "#666666";
    context.fillText(mail.content, 34, y + 52);
    context.fillText("奖励见邮件附件", 34, y + 72);
    drawButton(screenWidth - 126, y + 24, 92, 34, player.mailClaimed[mail.id] ? "已领" : "领取", player.mailClaimed[mail.id] ? "#D4E0F0" : "#7DB1F0", "claim_mail", { mailId: mail.id });
  }

  drawCard(20, 370, screenWidth - 40, 62, "#FFFFFF");
  context.fillStyle = "#555555";
  context.font = "13px sans-serif";
  context.textAlign = "left";
  context.fillText(mailMessage || "邮件系统可承载补偿、活动奖励和召回福利。", 34, 408);
  drawButton(24, screenHeight - 52, 84, 36, "返回", "#8CB6EA", "back_home");
  drawButton(screenWidth - 144, screenHeight - 52, 128, 36, "去活动", "#6A98D6", "event");
}

function drawPayScene() {
  clearButtons();
  context.fillStyle = "#F4F8FF";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#5A8EF0";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("付费中心", screenWidth / 2, 84);

  for (let i = 0; i < shopProducts.length; i++) {
    const product = shopProducts[i];
    const y = 120 + i * 106;
    drawCard(20, y, screenWidth - 40, 86, "#FFFFFF");
    context.fillStyle = "#333333";
    context.font = "16px sans-serif";
    context.textAlign = "left";
    context.fillText(product.title, 34, y + 28);
    context.font = "13px sans-serif";
    context.fillStyle = "#666666";
    context.fillText(product.desc, 34, y + 52);
    context.fillStyle = product.color;
    context.font = "18px sans-serif";
    context.textAlign = "right";
    context.fillText(product.price, screenWidth - 34, y + 30);
    drawButton(screenWidth - 126, y + 42, 92, 30, "购买", product.color, "buy_product", { productId: product.id });
  }

  drawCard(20, 436, screenWidth - 40, 78, "#FFFFFF");
  context.fillStyle = "#555555";
  context.font = "13px sans-serif";
  context.textAlign = "left";
  const monthCardDesc = player.monthCardActive
    ? ("月卡剩余 " + (player.monthCardDaysLeft || 0) + " 天，" + (canClaimMonthCard() ? "今日可领取" : "今日已领取"))
    : "月卡未激活";
  context.fillText(monthCardDesc, 34, 466);
  context.fillText(payMessage || "当前为支付原型页，后续可接微信支付能力。", 34, 490);
  if (canClaimMonthCard()) {
    drawButton(screenWidth - 150, 444, 126, 30, "领今日月卡", "#F39B42", "claim_monthcard");
  }
  drawButton(24, screenHeight - 52, 84, 36, "返回", "#6B9AF3", "back_home");
  drawButton(screenWidth - 144, screenHeight - 52, 128, 36, "去衣橱", "#5A8EF0", "shop");
}

function drawCollectionScene() {
  clearButtons();
  context.fillStyle = "#F7F2FF";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  context.fillStyle = "#8E68D8";
  context.font = "22px sans-serif";
  context.textAlign = "center";
  context.fillText("心动衣橱图鉴", screenWidth / 2, 84);
  let index = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const category = categoryOrder[index];
      const items = wardrobe[category];
      let owned = 0;
      for (let i = 0; i < items.length; i++) {
        if (isItemUnlocked(items[i].id)) {
          owned += 1;
        }
      }
      const x = 20 + col * (screenWidth / 2);
      const y = 118 + row * 108;
      drawCard(x, y, screenWidth / 2 - 30, 88, "#FFFFFF");
      context.fillStyle = "#444444";
      context.font = "16px sans-serif";
      context.textAlign = "left";
      context.fillText(categoryLabels[category], x + 14, y + 28);
      context.font = "13px sans-serif";
      context.fillStyle = "#777777";
      context.fillText("收集进度 " + owned + " / " + items.length, x + 14, y + 54);
      context.fillText("最高稀有度 " + getHighestRarity(items), x + 14, y + 76);
      index += 1;
    }
  }
  drawCard(20, 454, screenWidth - 40, 74, "#FFFFFF");
  context.fillStyle = "#555555";
  context.font = "14px sans-serif";
  context.textAlign = "left";
  context.fillText("总收集：" + getOwnedCount() + " / " + getTotalWardrobeCount(), 34, 482);
  context.fillText("继续抽卡和通关可逐步集齐限定单品。", 34, 508);
  drawButton(16, screenHeight - 52, 80, 36, "返回", "#B89AEF", "back_home");
  drawButton(screenWidth - 132, screenHeight - 52, 116, 36, "去抽卡", "#8E68D8", "shop");
}

function drawGachaResultScene() {
  clearButtons();
  context.fillStyle = "#FFF7FC";
  context.fillRect(0, 0, screenWidth, screenHeight);
  drawTopBar();
  drawCard(30, 100, screenWidth - 60, 320, "#FFFFFF");
  context.fillStyle = "#FF7AA2";
  context.font = "24px sans-serif";
  context.textAlign = "center";
  context.fillText("抽卡结果", screenWidth / 2, 144);

  if (gachaBatchRewards.length > 1) {
    const rarityCount = { R: 0, SR: 0, SSR: 0 };
    for (let i = 0; i < gachaBatchRewards.length; i++) {
      const rarity = gachaBatchRewards[i].rarity;
      rarityCount[rarity] = (rarityCount[rarity] || 0) + 1;
    }
    context.fillStyle = "#444444";
    context.font = "16px sans-serif";
    context.fillText("本次获得 " + gachaBatchRewards.length + " 件新服装", screenWidth / 2, 210);
    context.font = "14px sans-serif";
    context.fillStyle = "#666666";
    context.fillText("R " + rarityCount.R + "  |  SR " + rarityCount.SR + "  |  SSR " + rarityCount.SSR, screenWidth / 2, 236);
    for (let i = 0; i < Math.min(4, gachaBatchRewards.length); i++) {
      const item = gachaBatchRewards[i];
      context.fillStyle = item.color || "#EEE";
      drawRoundedRect(context, 78 + i * 62, 262, 52, 52, 10);
      context.fill();
    }
    context.fillStyle = "#888888";
    context.font = "12px sans-serif";
    context.fillText("保底计数：" + player.pityCounter + " / 10", screenWidth / 2, 344);
  } else if (gachaReward) {
    drawRoundedRect(context, screenWidth / 2 - 56, 180, 112, 112, 20);
    context.fillStyle = gachaReward.color || "#EEEEEE";
    context.fill();
    context.fillStyle = "#333333";
    context.font = "20px sans-serif";
    context.fillText(gachaReward.name, screenWidth / 2, 332);
    context.fillStyle = gachaReward.rarity === "SSR" ? "#E26F98" : "#8E68D8";
    context.font = "16px sans-serif";
    context.fillText("稀有度 " + gachaReward.rarity, screenWidth / 2, 362);
    context.fillStyle = "#666666";
    context.font = "14px sans-serif";
    context.fillText(gachaReward.style.join(" / "), screenWidth / 2, 390);
  }

  drawButton(42, 458, screenWidth - 84, 42, "前往换装试穿", "#FF8FB4", "dress");
  drawButton(42, 512, screenWidth - 84, 42, "继续查看衣橱", "#7BCBEF", "shop");
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  let line = "";
  let offsetY = 0;

  for (let i = 0; i < text.length; i++) {
    const testLine = line + text[i];
    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line, x, y + offsetY);
      line = text[i];
      offsetY += lineHeight;
    } else {
      line = testLine;
    }
  }

  if (line) {
    context.fillText(line, x, y + offsetY);
  }
}

function update(delta) {
  ensureDailyReset();
  ensureStaminaRegen(Date.now());
  if (currentState === GAME_STATE.LOADING) {
    loadingElapsed += delta;
    if (loadingElapsed > 500) {
      currentState = player.seenGuide ? GAME_STATE.HOME : GAME_STATE.GUIDE;
    }
  }
}

function render() {
  if (currentState === GAME_STATE.LOADING) {
    drawLoading();
  } else if (currentState === GAME_STATE.GUIDE) {
    drawGuideScene();
  } else if (currentState === GAME_STATE.HOME) {
    drawHome();
  } else if (currentState === GAME_STATE.DRESS) {
    drawDressScene();
  } else if (currentState === GAME_STATE.RESULT) {
    drawResultScene();
  } else if (currentState === GAME_STATE.STORY) {
    drawStoryScene();
  } else if (currentState === GAME_STATE.SHOP) {
    drawShopScene();
  } else if (currentState === GAME_STATE.COLLECTION) {
    drawCollectionScene();
  } else if (currentState === GAME_STATE.GACHA_RESULT) {
    drawGachaResultScene();
  } else if (currentState === GAME_STATE.SIGNIN) {
    drawSignInScene();
  } else if (currentState === GAME_STATE.TASKS) {
    drawTasksScene();
  } else if (currentState === GAME_STATE.EVENT) {
    drawEventScene();
  } else if (currentState === GAME_STATE.MAIL) {
    drawMailScene();
  } else if (currentState === GAME_STATE.PAY) {
    drawPayScene();
  }
}

function gameLoop(timestamp) {
  const delta = lastTimestamp ? timestamp - lastTimestamp : 16;
  lastTimestamp = timestamp;
  update(delta);
  render();
  requestAnimationFrame(gameLoop);
}

wx.onTouchStart(function (event) {
  const touch = event.touches[0];
  if (!touch) {
    return;
  }

  const x = touch.clientX;
  const y = touch.clientY;
  for (let i = 0; i < buttons.length; i++) {
    const btn = buttons[i];
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      handleButtonTap(btn);
      break;
    }
  }
});

function handleButtonTap(button) {
  if (button.id === "guide_next") {
    guideIndex += 1;
    if (guideIndex >= guideSteps.length) {
      player.seenGuide = true;
      persistPlayer();
      currentState = GAME_STATE.HOME;
    }
    return;
  }

  if (button.id === "dress") {
    startLevel(currentLevelIndex);
    return;
  }
  if (button.id === "story") {
    storyIndex = 0;
    pendingChoice = null;
    currentState = GAME_STATE.STORY;
    return;
  }
  if (button.id === "story_next") {
    if (!pendingChoice) {
      advanceStory();
    }
    return;
  }
  if (button.id === "story_choice") {
    confirmChoice(button.meta.choiceIndex);
    return;
  }
  if (button.id === "shop") {
    currentState = GAME_STATE.SHOP;
    return;
  }
  if (button.id === "collection") {
    currentState = GAME_STATE.COLLECTION;
    return;
  }
  if (button.id === "signin") {
    currentState = GAME_STATE.SIGNIN;
    return;
  }
  if (button.id === "tasks") {
    currentState = GAME_STATE.TASKS;
    return;
  }
  if (button.id === "event") {
    currentState = GAME_STATE.EVENT;
    return;
  }
  if (button.id === "mail") {
    currentState = GAME_STATE.MAIL;
    return;
  }
  if (button.id === "pay") {
    currentState = GAME_STATE.PAY;
    return;
  }
  if (button.id === "back_home") {
    currentState = GAME_STATE.HOME;
    return;
  }
  if (button.id === "open_level") {
    if (button.meta.unlocked) {
      currentLevelIndex = button.meta.levelIndex;
      currentLevelPage = Math.floor(currentLevelIndex / 4);
    }
    return;
  }
  if (button.id === "home_prev_page") {
    currentLevelPage = Math.max(0, currentLevelPage - 1);
    return;
  }
  if (button.id === "home_next_page") {
    currentLevelPage += 1;
    return;
  }
  if (button.id === "select_category") {
    selectedCategory = button.meta.category;
    return;
  }
  if (button.id === "select_item") {
    if (button.meta.unlocked) {
      player.outfit[button.meta.category] = button.meta.itemId;
      persistPlayer();
    } else {
      shopMessage = "这件单品还未解锁，去衣橱抽卡试试。";
    }
    return;
  }
  if (button.id === "submit_outfit") {
    submitOutfit();
    return;
  }
  if (button.id === "gacha_once") {
    runGacha();
    return;
  }
  if (button.id === "gacha_ten") {
    runGachaWithMode("diamond", 10);
    return;
  }
  if (button.id === "gacha_ticket") {
    runGachaWithMode("ticket", 1);
    return;
  }
  if (button.id === "gacha_ticket_ten") {
    runGachaWithMode("ticket", 10);
    return;
  }
  if (button.id === "watch_ad") {
    restoreStamina();
    return;
  }
  if (button.id === "claim_monthcard") {
    claimMonthCard();
    return;
  }
  if (button.id === "claim_signin") {
    claimSignIn();
    return;
  }
  if (button.id === "claim_task") {
    claimTask(button.meta.taskId);
    return;
  }
  if (button.id === "claim_event") {
    claimEvent(button.meta.eventId);
    return;
  }
  if (button.id === "claim_mail") {
    claimMail(button.meta.mailId);
    return;
  }
  if (button.id === "buy_product") {
    buyProduct(button.meta.productId);
  }
}

requestAnimationFrame(gameLoop);
