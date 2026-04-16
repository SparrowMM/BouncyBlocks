const STORAGE_KEY = "female_hit_save_v4";

function getInitialUnlockedItems(wardrobe, categoryOrder) {
  const unlocked = {};
  for (let i = 0; i < categoryOrder.length; i++) {
    const items = wardrobe[categoryOrder[i]];
    for (let j = 0; j < items.length; j++) {
      if (items[j].unlocked) {
        unlocked[items[j].id] = true;
      }
    }
  }
  return unlocked;
}

function buildDefaultPlayerData(wardrobe, categoryOrder) {
  return {
    gold: 300,
    diamond: 20,
    ticket: 0,
    stamina: 8,
    staminaUpdatedAt: Date.now(),
    clearedLevels: [],
    seenGuide: false,
    bestScore: 0,
    totalClears: 0,
    totalGacha: 0,
    pityCounter: 0,
    dailyDayKey: "",
    clearsToday: 0,
    gachaToday: 0,
    taskClaimedClear1: false,
    taskClaimedGacha1: false,
    taskClaimedCollect8: false,
    lastSignInDay: 0,
    signInDays: 0,
    mailClaimed: {},
    eventClaimed: {},
    firstRechargeBought: false,
    monthCardActive: false,
    monthCardDaysLeft: 0,
    monthCardLastClaimKey: "",
    endingRoute: "",
    endingUnlocked: {},
    affection: {
      "顾言": 0,
      "陆川": 0,
      "沈星野": 0
    },
    unlockedItems: getInitialUnlockedItems(wardrobe, categoryOrder),
    outfit: {
      hair: "hair_short",
      top: "top_shirt",
      bottom: "bottom_skirt",
      dress: "dress_none",
      shoes: "shoes_heels",
      accessory: "acc_watch"
    }
  };
}

function loadPlayerData(wardrobe, categoryOrder) {
  const defaultData = buildDefaultPlayerData(wardrobe, categoryOrder);

  try {
    const saved = wx.getStorageSync(STORAGE_KEY);
    if (saved) {
      return Object.assign({}, defaultData, saved, {
        affection: Object.assign({}, defaultData.affection, saved.affection || {}),
        unlockedItems: Object.assign({}, defaultData.unlockedItems, saved.unlockedItems || {}),
        outfit: Object.assign({}, defaultData.outfit, saved.outfit || {}),
        mailClaimed: Object.assign({}, defaultData.mailClaimed, saved.mailClaimed || {}),
        eventClaimed: Object.assign({}, defaultData.eventClaimed, saved.eventClaimed || {})
      });
    }
  } catch (error) {
    console.warn("load storage failed", error);
  }

  return defaultData;
}

function syncCloudSave(player) {
  try {
    const snapshot = {
      gold: player.gold,
      diamond: player.diamond,
      stamina: player.stamina,
      clearedLevels: player.clearedLevels.length,
      bestScore: player.bestScore,
      updatedAt: Date.now()
    };
    wx.setStorageSync("female_hit_cloud_snapshot", snapshot);
  } catch (error) {
    console.warn("cloud snapshot failed", error);
  }
}

function savePlayerData(player) {
  try {
    wx.setStorageSync(STORAGE_KEY, player);
    syncCloudSave(player);
  } catch (error) {
    console.warn("save storage failed", error);
  }
}

module.exports = {
  STORAGE_KEY,
  loadPlayerData,
  savePlayerData,
  syncCloudSave,
  getInitialUnlockedItems,
  buildDefaultPlayerData
};
