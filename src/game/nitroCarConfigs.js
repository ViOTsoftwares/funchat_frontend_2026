// Mini Nitro Race V3 — Car Archetypes & Customization Configurations

export const CAR_ARCHETYPES = {
  speedster: {
    id: "speedster",
    name: "Speedster",
    tagline: "High Top Speed & Aerodynamic Flow",
    icon: "🏎️",
    topSpeed: 520, // max velocity (pixels/sec)
    accel: 340, // acceleration (pixels/sec^2)
    brake: 450, // deceleration
    handling: 3.3, // turn rate (rad/sec)
    driftFactor: 0.95, // drift tightness & slide
    nitroCapacity: 100, // nitro meter
    nitroDrainRate: 32, // drain per second
    nitroBoost: 1.40, // +40% speed boost
    weight: 1.0, // collision resistance
    unlockLevel: 1,
    costCoins: 0,
    baseColor: "#3b82f6",
    statBars: {
      speed: 9,
      acceleration: 7,
      handling: 6,
      drift: 5,
      nitro: 7,
    },
  },
  balanced: {
    id: "balanced",
    name: "Balanced",
    tagline: "All-Round Precision & Handling",
    icon: "🚙",
    topSpeed: 485,
    accel: 350,
    brake: 460,
    handling: 3.7,
    driftFactor: 0.93,
    nitroCapacity: 100,
    nitroDrainRate: 30,
    nitroBoost: 1.35,
    weight: 1.05,
    unlockLevel: 1,
    costCoins: 0,
    baseColor: "#10b981",
    statBars: {
      speed: 7,
      acceleration: 7,
      handling: 8,
      drift: 7,
      nitro: 7,
    },
  },
  drift_king: {
    id: "drift_king",
    name: "Drift King",
    tagline: "Unmatched Cornering & Fast Nitro Generation",
    icon: "⚡",
    topSpeed: 475,
    accel: 360,
    brake: 480,
    handling: 4.1,
    driftFactor: 1.18,
    nitroCapacity: 100,
    nitroDrainRate: 28,
    nitroBoost: 1.36,
    weight: 0.95,
    unlockLevel: 5,
    costCoins: 600,
    baseColor: "#f59e0b",
    statBars: {
      speed: 7,
      acceleration: 8,
      handling: 9,
      drift: 10,
      nitro: 6,
    },
  },
  nitro_x: {
    id: "nitro_x",
    name: "Nitro X",
    tagline: "Extended Nitro Tank & Massive Acceleration",
    icon: "🔥",
    topSpeed: 495,
    accel: 345,
    brake: 450,
    handling: 3.3,
    driftFactor: 0.94,
    nitroCapacity: 140,
    nitroDrainRate: 26,
    nitroBoost: 1.48,
    weight: 1.05,
    unlockLevel: 8,
    costCoins: 1200,
    baseColor: "#ec4899",
    statBars: {
      speed: 8,
      acceleration: 7,
      handling: 6,
      drift: 6,
      nitro: 10,
    },
  },
  muscle: {
    id: "muscle",
    name: "Muscle GT",
    tagline: "Heavyweight Power & Collision Bumper",
    icon: "🚗",
    topSpeed: 515,
    accel: 330,
    brake: 440,
    handling: 3.1,
    driftFactor: 0.98,
    nitroCapacity: 110,
    nitroDrainRate: 32,
    nitroBoost: 1.42,
    weight: 1.40,
    unlockLevel: 12,
    costCoins: 2000,
    baseColor: "#ef4444",
    statBars: {
      speed: 8.5,
      acceleration: 6.5,
      handling: 5.5,
      drift: 7.5,
      nitro: 7.5,
    },
  },
  rocket: {
    id: "rocket",
    name: "Rocket V8",
    tagline: "Peak Acceleration & Blistering Straightaways",
    icon: "🚀",
    topSpeed: 540,
    accel: 390,
    brake: 470,
    handling: 3.3,
    driftFactor: 0.90,
    nitroCapacity: 125,
    nitroDrainRate: 36,
    nitroBoost: 1.50,
    weight: 1.15,
    unlockLevel: 16,
    costCoins: 3500,
    baseColor: "#8b5cf6",
    statBars: {
      speed: 9.5,
      acceleration: 9,
      handling: 6,
      drift: 5,
      nitro: 8,
    },
  },
};

export const PAINT_COLORS = [
  { id: "blue", name: "Electric Blue", hex: "#3b82f6", level: 1, cost: 0 },
  { id: "red", name: "Crimson Red", hex: "#ef4444", level: 1, cost: 0 },
  { id: "green", name: "Emerald Green", hex: "#10b981", level: 2, cost: 50 },
  { id: "yellow", name: "Neon Yellow", hex: "#eab308", level: 3, cost: 80 },
  { id: "black", name: "Midnight Stealth", hex: "#18181b", level: 4, cost: 120 },
  { id: "white", name: "Pure Titanium", hex: "#f8fafc", level: 5, cost: 150 },
  { id: "purple", name: "Cyber Violet", hex: "#a855f7", level: 6, cost: 200 },
  { id: "orange", name: "Sunset Blaze", hex: "#f97316", level: 7, cost: 250 },
];

export const WHEEL_STYLES = [
  { id: "classic", name: "Classic Spokes", rimColor: "#94a3b8", level: 1, cost: 0 },
  { id: "sport", name: "Sport Alloy", rimColor: "#38bdf8", level: 2, cost: 100 },
  { id: "gold", name: "24K Gold Rim", rimColor: "#fbbf24", level: 4, cost: 300 },
  { id: "cyber", name: "Cyber Disk Glow", rimColor: "#ec4899", level: 7, cost: 600 },
];

export const DECALS = [
  { id: "none", name: "Clean Look", level: 1, cost: 0 },
  { id: "stripes", name: "Dual Racing Stripes", level: 2, cost: 75 },
  { id: "flames", name: "Inferno Flames", level: 5, cost: 250 },
  { id: "cyber_hex", name: "Cyber Hex Grid", level: 8, cost: 500 },
];

export const NITRO_EFFECTS = [
  { id: "blue_flame", name: "Blue Plasma", color: "#38bdf8", glow: "#0284c7", level: 1, cost: 0 },
  { id: "purple_storm", name: "Void Lightning", color: "#c084fc", glow: "#7e22ce", level: 3, cost: 150 },
  { id: "solar_gold", name: "Solar Gold Flare", color: "#fde047", glow: "#d97706", level: 6, cost: 350 },
  { id: "emerald_pulse", name: "Emerald Laser", color: "#34d399", glow: "#059669", level: 9, cost: 500 },
];

export const TRAILS = [
  { id: "none", name: "No Trail", level: 1, cost: 0 },
  { id: "neon", name: "Neon Light Strip", color: "#60a5fa", level: 2, cost: 100 },
  { id: "smoke", name: "Tire Smoke Puff", color: "#9ca3af", level: 4, cost: 200 },
  { id: "rainbow", name: "Prism Rainbow Glow", color: "rainbow", level: 8, cost: 600 },
];

// Calculate effective stats considering upgrades (Max upgrade level 5)
// Upgrades are normalized in competitive ranked mode for fair competition
export function getCarEffectiveStats(carId, upgrades = {}, isRanked = false) {
  const base = CAR_ARCHETYPES[carId] || CAR_ARCHETYPES.speedster;
  if (isRanked) {
    // In competitive ranked mode, all cars use balanced normalized baseline
    return {
      ...base,
      topSpeed: base.topSpeed,
      accel: base.accel,
      handling: base.handling,
      driftFactor: base.driftFactor,
      nitroBoost: base.nitroBoost,
    };
  }

  const engineLvl = Math.min(5, Math.max(1, upgrades.engine || 1));
  const accelLvl = Math.min(5, Math.max(1, upgrades.acceleration || 1));
  const handlingLvl = Math.min(5, Math.max(1, upgrades.handling || 1));
  const nitroLvl = Math.min(5, Math.max(1, upgrades.nitro || 1));
  const driftLvl = Math.min(5, Math.max(1, upgrades.drift || 1));

  return {
    ...base,
    topSpeed: base.topSpeed + (engineLvl - 1) * 12,
    accel: base.accel + (accelLvl - 1) * 12,
    handling: base.handling + (handlingLvl - 1) * 0.08,
    nitroBoost: base.nitroBoost + (nitroLvl - 1) * 0.02,
    driftFactor: base.driftFactor + (driftLvl - 1) * 0.02,
  };
}

// XP to Level calculation
export function getLevelFromXP(totalXP = 0) {
  // Level N requires N * 150 XP
  let level = 1;
  let xpNeeded = 150;
  let remainingXP = totalXP;

  while (remainingXP >= xpNeeded) {
    remainingXP -= xpNeeded;
    level++;
    xpNeeded = Math.round(level * 150);
  }

  return {
    level,
    currentXP: remainingXP,
    neededXP: xpNeeded,
    progressPercent: Math.min(100, Math.round((remainingXP / xpNeeded) * 100)),
  };
}

// Rank Tier from Elo Rating
export function getRankTierFromRating(rating = 1200) {
  if (rating >= 2000) return { tier: "Master", badge: "👑", color: "#e11d48", min: 2000, max: 3000 };
  if (rating >= 1800) return { tier: "Diamond", badge: "💎", color: "#06b6d4", min: 1800, max: 1999 };
  if (rating >= 1600) return { tier: "Platinum", badge: "💠", color: "#10b981", min: 1600, max: 1799 };
  if (rating >= 1400) return { tier: "Gold", badge: "🥇", color: "#f59e0b", min: 1400, max: 1599 };
  if (rating >= 1200) return { tier: "Silver", badge: "🥈", color: "#94a3b8", min: 1200, max: 1399 };
  return { tier: "Bronze", badge: "🥉", color: "#b45309", min: 0, max: 1199 };
}
