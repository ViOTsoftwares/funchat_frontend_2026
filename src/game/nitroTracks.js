// Mini Nitro Race V3 — Track Definitions & Geometries

export const TRACKS = {
  city_rush: {
    id: "city_rush",
    name: "City Rush",
    icon: "🏙️",
    theme: "city",
    description: "High-speed downtown asphalt circuit with sharp 90-degree corners and neon streetlights.",
    totalLaps: 3,
    canvasWidth: 2600,
    canvasHeight: 1800,
    themeColors: {
      ground: "#0f172a", // Dark asphalt city ground
      road: "#1e293b", // Road tarmac
      curbPrimary: "#ef4444", // Red curb
      curbSecondary: "#f8fafc", // White curb
      barrier: "#334155", // Concrete wall
      line: "#facc15", // Yellow centerline
      startLine: "#ffffff",
      accent: "#38bdf8",
      ambientParticles: "dust",
    },
    // Start / Finish Line
    startFinish: {
      x: 600,
      y: 1450,
      angle: 0, // facing East (right)
      width: 220,
      height: 30,
    },
    // 8 Starting Grid Slots (staggered 2x4 columns behind start line)
    gridPositions: [
      { x: 550, y: 1410, angle: 0 },
      { x: 500, y: 1490, angle: 0 },
      { x: 440, y: 1410, angle: 0 },
      { x: 390, y: 1490, angle: 0 },
      { x: 330, y: 1410, angle: 0 },
      { x: 280, y: 1490, angle: 0 },
      { x: 220, y: 1410, angle: 0 },
      { x: 170, y: 1490, angle: 0 },
    ],
    // 12 Ordered Checkpoints around the circuit
    checkpoints: [
      { id: 0, x: 600, y: 1450, radius: 150, name: "Start/Finish" },
      { id: 1, x: 1150, y: 1450, radius: 150, name: "Main Straight" },
      { id: 2, x: 1850, y: 1450, radius: 150, name: "Turn 1 Entry" },
      { id: 3, x: 2150, y: 1100, radius: 160, name: "Turn 1 Apex" },
      { id: 4, x: 2150, y: 600, radius: 160, name: "East Straight" },
      { id: 5, x: 1850, y: 350, radius: 150, name: "Turn 2 Hairpin" },
      { id: 6, x: 1300, y: 350, radius: 150, name: "North Boulevard" },
      { id: 7, x: 900, y: 650, radius: 150, name: "Chicane In" },
      { id: 8, x: 650, y: 350, radius: 150, name: "Chicane Out" },
      { id: 9, x: 350, y: 550, radius: 160, name: "West Turn" },
      { id: 10, x: 350, y: 950, radius: 160, name: "West Straight" },
      { id: 11, x: 350, y: 1300, radius: 160, name: "Final Corner" },
    ],
    // Centerline waypoints defining circuit curve
    waypoints: [
      { x: 350, y: 1450 },
      { x: 1900, y: 1450 },
      { x: 2150, y: 1200 },
      { x: 2150, y: 550 },
      { x: 1900, y: 350 },
      { x: 1300, y: 350 },
      { x: 950, y: 650 },
      { x: 650, y: 350 },
      { x: 350, y: 550 },
      { x: 350, y: 1450 },
    ],
    roadWidth: 220,
    // Collectible Coins (+10 coins)
    coins: [
      { id: "c1", x: 800, y: 1450 },
      { id: "c2", x: 1000, y: 1450 },
      { id: "c3", x: 1400, y: 1450 },
      { id: "c4", x: 1600, y: 1450 },
      { id: "c5", x: 2050, y: 1300 },
      { id: "c6", x: 2150, y: 850 },
      { id: "c7", x: 2000, y: 450 },
      { id: "c8", x: 1550, y: 350 },
      { id: "c9", x: 1150, y: 480 },
      { id: "c10", x: 800, y: 500 },
      { id: "c11", x: 450, y: 420 },
      { id: "c12", x: 350, y: 750 },
      { id: "c13", x: 350, y: 1100 },
      { id: "c14", x: 420, y: 1380 },
    ],
    // Mystery Power-Up Boxes
    powerUps: [
      { id: "pw1", x: 1300, y: 1450 },
      { id: "pw2", x: 2150, y: 750 },
      { id: "pw3", x: 1450, y: 350 },
      { id: "pw4", x: 750, y: 420 },
      { id: "pw5", x: 350, y: 850 },
    ],
    // Boost Pads (Instant surge when driven over)
    boostPads: [
      { id: "bp1", x: 1650, y: 1450, angle: 0 },
      { id: "bp2", x: 2150, y: 950, angle: -Math.PI / 2 },
      { id: "bp3", x: 1100, y: 350, angle: Math.PI },
      { id: "bp4", x: 350, y: 1200, angle: Math.PI / 2 },
    ],
    // Obstacles
    obstacles: [
      { id: "ob1", x: 1050, y: 1410, radius: 24, type: "cone" },
      { id: "ob2", x: 1950, y: 1380, radius: 28, type: "barrier" },
      { id: "ob3", x: 2150, y: 650, radius: 26, type: "puddle" },
      { id: "ob4", x: 1650, y: 330, radius: 26, type: "barrel" },
      { id: "ob5", x: 350, y: 680, radius: 28, type: "barrier" },
    ],
  },

  desert_run: {
    id: "desert_run",
    name: "Desert Run",
    icon: "🏜️",
    theme: "desert",
    description: "Sweeping sand dune sweeps, rocky canyons, and wide-open drift corners in the blazing heat.",
    totalLaps: 3,
    canvasWidth: 2600,
    canvasHeight: 1800,
    themeColors: {
      ground: "#78350f", // Deep desert canyon
      road: "#b45309", // Warm sandstone road
      curbPrimary: "#f59e0b", // Amber curb
      curbSecondary: "#fef3c7", // Sand curb
      barrier: "#92400e", // Sandstone rock walls
      line: "#fed7aa", // Faded desert line
      startLine: "#ffffff",
      accent: "#f59e0b",
      ambientParticles: "sand",
    },
    startFinish: {
      x: 650,
      y: 1450,
      angle: 0,
      width: 240,
      height: 30,
    },
    gridPositions: [
      { x: 590, y: 1410, angle: 0 },
      { x: 530, y: 1490, angle: 0 },
      { x: 470, y: 1410, angle: 0 },
      { x: 410, y: 1490, angle: 0 },
      { x: 350, y: 1410, angle: 0 },
      { x: 290, y: 1490, angle: 0 },
      { x: 230, y: 1410, angle: 0 },
      { x: 170, y: 1490, angle: 0 },
    ],
    checkpoints: [
      { id: 0, x: 650, y: 1450, radius: 160, name: "Start/Finish" },
      { id: 1, x: 1250, y: 1450, radius: 160, name: "Canyon Straight" },
      { id: 2, x: 1850, y: 1350, radius: 160, name: "Dune Turn 1" },
      { id: 3, x: 2200, y: 950, radius: 160, name: "Oasis Arc" },
      { id: 4, x: 2050, y: 550, radius: 160, name: "East Canyon" },
      { id: 5, x: 1650, y: 350, radius: 160, name: "Ridge Apex" },
      { id: 6, x: 1150, y: 350, radius: 160, name: "North Dunes" },
      { id: 7, x: 750, y: 450, radius: 160, name: "Plateau Bend" },
      { id: 8, x: 400, y: 650, radius: 160, name: "Gorge Descent" },
      { id: 9, x: 350, y: 1000, radius: 160, name: "South S-Curve" },
      { id: 10, x: 500, y: 1250, radius: 160, name: "Cactus Run" },
      { id: 11, x: 450, y: 1450, radius: 160, name: "Home Straight" },
    ],
    waypoints: [
      { x: 450, y: 1450 },
      { x: 1850, y: 1450 },
      { x: 2200, y: 1100 },
      { x: 2100, y: 450 },
      { x: 1650, y: 350 },
      { x: 1100, y: 350 },
      { x: 650, y: 500 },
      { x: 350, y: 750 },
      { x: 350, y: 1150 },
      { x: 450, y: 1450 },
    ],
    roadWidth: 240,
    coins: [
      { id: "c1", x: 900, y: 1450 },
      { id: "c2", x: 1100, y: 1450 },
      { id: "c3", x: 1550, y: 1450 },
      { id: "c4", x: 2050, y: 1250 },
      { id: "c5", x: 2200, y: 800 },
      { id: "c6", x: 1950, y: 420 },
      { id: "c7", x: 1400, y: 350 },
      { id: "c8", x: 950, y: 380 },
      { id: "c9", x: 550, y: 550 },
      { id: "c10", x: 350, y: 900 },
      { id: "c11", x: 420, y: 1200 },
    ],
    powerUps: [
      { id: "pw1", x: 1350, y: 1450 },
      { id: "pw2", x: 2150, y: 650 },
      { id: "pw3", x: 1300, y: 350 },
      { id: "pw4", x: 350, y: 800 },
    ],
    boostPads: [
      { id: "bp1", x: 1650, y: 1450, angle: 0 },
      { id: "bp2", x: 1800, y: 350, angle: Math.PI },
      { id: "bp3", x: 350, y: 1100, angle: Math.PI / 2 },
    ],
    obstacles: [
      { id: "ob1", x: 1450, y: 1410, radius: 26, type: "rock" },
      { id: "ob2", x: 2100, y: 900, radius: 24, type: "cactus" },
      { id: "ob3", x: 1500, y: 380, radius: 26, type: "rock" },
      { id: "ob4", x: 350, y: 950, radius: 24, type: "cactus" },
    ],
  },

  snow_mountain: {
    id: "snow_mountain",
    name: "Snow Mountain",
    icon: "❄️",
    theme: "snow",
    description: "Icy mountain pass with slick hairpin turns, snowdrifts, and lower tire grip for extreme drifting.",
    totalLaps: 3,
    canvasWidth: 2600,
    canvasHeight: 1800,
    frictionMultiplier: 0.88, // slippery ice
    driftGripBonus: 1.15, // extra drift slide!
    themeColors: {
      ground: "#0f172a", // Deep winter night
      road: "#334155", // Frozen asphalt
      curbPrimary: "#0284c7", // Ice cyan curb
      curbSecondary: "#f0f9ff", // Snow white
      barrier: "#1e293b", // Snowbanks
      line: "#e0f2fe", // Frost blue line
      startLine: "#ffffff",
      accent: "#38bdf8",
      ambientParticles: "snow",
    },
    startFinish: {
      x: 650,
      y: 1450,
      angle: 0,
      width: 220,
      height: 30,
    },
    gridPositions: [
      { x: 590, y: 1410, angle: 0 },
      { x: 530, y: 1490, angle: 0 },
      { x: 470, y: 1410, angle: 0 },
      { x: 410, y: 1490, angle: 0 },
      { x: 350, y: 1410, angle: 0 },
      { x: 290, y: 1490, angle: 0 },
      { x: 230, y: 1410, angle: 0 },
      { x: 170, y: 1490, angle: 0 },
    ],
    checkpoints: [
      { id: 0, x: 650, y: 1450, radius: 150, name: "Start/Finish" },
      { id: 1, x: 1200, y: 1450, radius: 150, name: "Glacier Run" },
      { id: 2, x: 1750, y: 1450, radius: 150, name: "Ice Bend In" },
      { id: 3, x: 2150, y: 1250, radius: 160, name: "Frost Apex" },
      { id: 4, x: 2150, y: 700, radius: 160, name: "Summit Climb" },
      { id: 5, x: 1850, y: 400, radius: 150, name: "Pinnacle Hairpin" },
      { id: 6, x: 1300, y: 400, radius: 150, name: "Avalanche Pass" },
      { id: 7, x: 800, y: 550, radius: 150, name: "Slalom In" },
      { id: 8, x: 550, y: 750, radius: 150, name: "Slalom Out" },
      { id: 9, x: 350, y: 1000, radius: 160, name: "Pine Valley" },
      { id: 10, x: 350, y: 1300, radius: 160, name: "Frozen Lake Straight" },
      { id: 11, x: 480, y: 1450, radius: 150, name: "Finish Approach" },
    ],
    waypoints: [
      { x: 350, y: 1450 },
      { x: 1850, y: 1450 },
      { x: 2150, y: 1200 },
      { x: 2150, y: 650 },
      { x: 1800, y: 400 },
      { x: 1200, y: 400 },
      { x: 750, y: 600 },
      { x: 450, y: 800 },
      { x: 350, y: 1100 },
      { x: 350, y: 1450 },
    ],
    roadWidth: 230,
    coins: [
      { id: "c1", x: 950, y: 1450 },
      { id: "c2", x: 1450, y: 1450 },
      { id: "c3", x: 2000, y: 1380 },
      { id: "c4", x: 2150, y: 950 },
      { id: "c5", x: 1950, y: 500 },
      { id: "c6", x: 1500, y: 400 },
      { id: "c7", x: 1050, y: 450 },
      { id: "c8", x: 650, y: 650 },
      { id: "c9", x: 350, y: 850 },
      { id: "c10", x: 350, y: 1200 },
    ],
    powerUps: [
      { id: "pw1", x: 1300, y: 1450 },
      { id: "pw2", x: 2150, y: 800 },
      { id: "pw3", x: 1350, y: 400 },
      { id: "pw4", x: 400, y: 900 },
    ],
    boostPads: [
      { id: "bp1", x: 1600, y: 1450, angle: 0 },
      { id: "bp2", x: 2150, y: 1050, angle: -Math.PI / 2 },
      { id: "bp3", x: 1000, y: 400, angle: Math.PI },
    ],
    obstacles: [
      { id: "ob1", x: 1100, y: 1410, radius: 24, type: "snowdrift" },
      { id: "ob2", x: 2150, y: 850, radius: 28, type: "icepatch" },
      { id: "ob3", x: 1600, y: 380, radius: 26, type: "pinetree" },
      { id: "ob4", x: 550, y: 720, radius: 26, type: "snowdrift" },
    ],
  },

  neon_circuit: {
    id: "neon_circuit",
    name: "Neon Circuit",
    icon: "🌃",
    theme: "neon",
    description: "Futuristic cyberpunk raceway with pulsating neon light strips, turbo speed pads, and cyber grids.",
    totalLaps: 3,
    canvasWidth: 2600,
    canvasHeight: 1800,
    themeColors: {
      ground: "#030712", // Deep cyber void
      road: "#090d16", // Holographic track plate
      curbPrimary: "#ec4899", // Neon pink
      curbSecondary: "#06b6d4", // Neon cyan
      barrier: "#1e1b4b", // Laser barrier
      line: "#a855f7", // Glowing purple stripe
      startLine: "#ffffff",
      accent: "#f43f5e",
      ambientParticles: "cyber_grid",
    },
    startFinish: {
      x: 650,
      y: 1450,
      angle: 0,
      width: 220,
      height: 30,
    },
    gridPositions: [
      { x: 590, y: 1410, angle: 0 },
      { x: 530, y: 1490, angle: 0 },
      { x: 470, y: 1410, angle: 0 },
      { x: 410, y: 1490, angle: 0 },
      { x: 350, y: 1410, angle: 0 },
      { x: 290, y: 1490, angle: 0 },
      { x: 230, y: 1410, angle: 0 },
      { x: 170, y: 1490, angle: 0 },
    ],
    checkpoints: [
      { id: 0, x: 650, y: 1450, radius: 150, name: "Start/Finish" },
      { id: 1, x: 1200, y: 1450, radius: 150, name: "Cyber Straight" },
      { id: 2, x: 1800, y: 1450, radius: 150, name: "Laser Turn In" },
      { id: 3, x: 2200, y: 1200, radius: 160, name: "Pink Apex" },
      { id: 4, x: 2200, y: 600, radius: 160, name: "Neon Corridor" },
      { id: 5, x: 1850, y: 350, radius: 150, name: "Matrix Loop" },
      { id: 6, x: 1300, y: 350, radius: 150, name: "Data Expressway" },
      { id: 7, x: 850, y: 600, radius: 150, name: "Quantum S-In" },
      { id: 8, x: 600, y: 350, radius: 150, name: "Quantum S-Out" },
      { id: 9, x: 350, y: 550, radius: 160, name: "Cyber Loop" },
      { id: 10, x: 350, y: 1050, radius: 160, name: "Grid Straight" },
      { id: 11, x: 350, y: 1350, radius: 160, name: "Hyper Gate" },
    ],
    waypoints: [
      { x: 350, y: 1450 },
      { x: 1900, y: 1450 },
      { x: 2200, y: 1150 },
      { x: 2200, y: 550 },
      { x: 1850, y: 350 },
      { x: 1250, y: 350 },
      { x: 900, y: 600 },
      { x: 600, y: 350 },
      { x: 350, y: 550 },
      { x: 350, y: 1450 },
    ],
    roadWidth: 230,
    coins: [
      { id: "c1", x: 900, y: 1450 },
      { id: "c2", x: 1100, y: 1450 },
      { id: "c3", x: 1500, y: 1450 },
      { id: "c4", x: 2050, y: 1350 },
      { id: "c5", x: 2200, y: 900 },
      { id: "c6", x: 2000, y: 450 },
      { id: "c7", x: 1550, y: 350 },
      { id: "c8", x: 1100, y: 480 },
      { id: "c9", x: 750, y: 500 },
      { id: "c10", x: 420, y: 420 },
      { id: "c11", x: 350, y: 800 },
      { id: "c12", x: 350, y: 1200 },
    ],
    powerUps: [
      { id: "pw1", x: 1350, y: 1450 },
      { id: "pw2", x: 2200, y: 750 },
      { id: "pw3", x: 1400, y: 350 },
      { id: "pw4", x: 700, y: 420 },
      { id: "pw5", x: 350, y: 950 },
    ],
    boostPads: [
      { id: "bp1", x: 1650, y: 1450, angle: 0 },
      { id: "bp2", x: 2200, y: 1000, angle: -Math.PI / 2 },
      { id: "bp3", x: 1150, y: 350, angle: Math.PI },
      { id: "bp4", x: 350, y: 1150, angle: Math.PI / 2 },
    ],
    obstacles: [
      { id: "ob1", x: 1000, y: 1410, radius: 24, type: "cyberbarrier" },
      { id: "ob2", x: 2200, y: 650, radius: 26, type: "laserfield" },
      { id: "ob3", x: 1650, y: 330, radius: 26, type: "cyberbarrier" },
      { id: "ob4", x: 350, y: 720, radius: 26, type: "laserfield" },
    ],
  },
};

export const TRACK_LIST = Object.values(TRACKS);
