// Mini Nitro Race V3 — High-Performance Phaser 2D Racing Scene
import Phaser from "phaser";
import { TRACKS } from "./nitroTracks.js";
import { CAR_ARCHETYPES, getCarEffectiveStats } from "./nitroCarConfigs.js";
import {
  playCoinSound,
  playNitroSound,
  playDriftSound,
  playBoostPadSound,
  playPowerUpSound,
  playCheckpointChime,
  playFinishFanfareSound,
} from "./soundEffects.js";

export default class NitroRaceScene extends Phaser.Scene {
  constructor() {
    super("NitroRaceScene");

    this.socket = null;
    this.roomId = null;
    this.localPlayerId = null;
    this.trackConfig = null;
    this.carConfig = null;
    this.customization = {};
    this.upgrades = {};
    this.isRanked = false;
    this.onHudUpdate = null; // Callback to React for HUD updates

    // Player Physics State
    this.playerCar = null;
    this.playerState = {
      x: 600,
      y: 1450,
      vx: 0,
      vy: 0,
      speed: 0,
      angle: 0, // radians
      driftAngle: 0,
      isDrifting: false,
      isNitro: false,
      nitro: 100,
      lap: 1,
      rank: 1,
      finished: false,
      coins: 0,
      activePowerUp: null,
      hasShield: false,
    };

    // Opponent Sprites: socketId -> { container, carGraphic, nameText, targetX, targetY, targetAngle, targetSpeed }
    this.opponentSprites = new Map();

    // Track Sprites & Objects
    this.coinSprites = new Map();
    this.powerUpSprites = new Map();
    this.boostPadSprites = [];
    this.obstacleSprites = [];
    this.skidMarkGraphics = null;

    // Controls
    this.keys = null;
    this.mobileControls = {
      steerLeft: false,
      steerRight: false,
      throttle: false,
      brake: false,
      drift: false,
      nitro: false,
    };

    // Timing & Audio Throttles
    this.lastInputSendTime = 0;
    this.lastDriftSoundTime = 0;
    this.lastSkidTime = 0;
    this.raceActive = false;
  }

  init(data = {}) {
    this.socket = data?.socket || null;
    this.roomId = data?.roomId || null;
    this.localPlayerId = data?.socket?.id || "local_player";
    this.trackConfig = (data?.trackId && TRACKS[data.trackId]) ? TRACKS[data.trackId] : TRACKS.city_rush;
    this.carConfig = (data?.selectedCar && CAR_ARCHETYPES[data.selectedCar]) ? CAR_ARCHETYPES[data.selectedCar] : CAR_ARCHETYPES.speedster;
    this.customization = data?.customization || {};
    this.upgrades = data?.upgrades || {};
    this.isRanked = Boolean(data?.isRanked);
    this.isSolo = Boolean(data?.isSolo);
    this.onHudUpdate = data?.onHudUpdate || (() => {});

    // Set player initial position to track startFinish or grid
    const track = this.trackConfig;
    if (track && track.startFinish) {
      this.playerState.x = track.startFinish.x;
      this.playerState.y = track.startFinish.y;
      this.playerState.angle = track.startFinish.angle || 0;
    }

    // Calculate effective stats
    this.effectiveStats = getCarEffectiveStats(this.carConfig.id, this.upgrades, this.isRanked);
  }

  create() {
    // 1. Prevent Phaser pause on tab switch
    if (this.game && this.game.events) {
      this.game.events.off("hidden");
      this.game.events.off("visible");
      this.game.events.off("blur");
      this.game.events.off("focus");
    }

    const track = this.trackConfig || TRACKS.city_rush;
    const width = track.canvasWidth || 2600;
    const height = track.canvasHeight || 1800;

    // Set world physics, background and camera bounds
    this.cameras.main.setBounds(0, 0, width, height);
    this.cameras.main.setBackgroundColor("#090d16");

    // 2. Render Track Background & Circuit
    this.renderTrack(track, width, height);

    // 3. Skid Marks Graphics Layer
    this.skidMarkGraphics = this.add.graphics();
    this.skidMarkGraphics.setDepth(2);

    // 4. Track Items (Coins, Power-ups, Boost Pads, Obstacles)
    this.createTrackItems(track);

    // 5. Create Local Player Car
    this.createLocalPlayerCar();

    // 6. Setup Controls
    this.setupKeyboardControls();

    // 7. Setup Camera Follow
    this.cameras.main.startFollow(this.playerCar, true, 0.1, 0.1);
    this.cameras.main.setZoom(1.0);

    // 8. Particle Emitters (Smoke, Nitro Flame, Sparks)
    this.createParticleEffects();

    // 9. Attach Socket Event Listeners
    this.setupSocketListeners();

    this.raceActive = true;
  }

  // ── Track Graphics Rendering ──
  renderTrack(track, width, height) {
    const bgGraphics = this.add.graphics();
    bgGraphics.setDepth(0);

    // Ground fill
    bgGraphics.fillStyle(Phaser.Display.Color.HexStringToColor(track.themeColors.ground).color, 1);
    bgGraphics.fillRect(0, 0, width, height);

    // Grid pattern / Theme textures
    if (track.theme === "neon") {
      bgGraphics.lineStyle(1, 0x1e1b4b, 0.4);
      for (let x = 0; x < width; x += 80) {
        bgGraphics.lineBetween(x, 0, x, height);
      }
      for (let y = 0; y < height; y += 80) {
        bgGraphics.lineBetween(0, y, width, y);
      }
    }

    // Road Ribbon
    const roadGraphics = this.add.graphics();
    roadGraphics.setDepth(1);

    const waypoints = track.waypoints;
    const roadWidth = track.roadWidth || 230;

    // Draw Curbs / Shoulder (Outer glow/border)
    roadGraphics.lineStyle(roadWidth + 36, Phaser.Display.Color.HexStringToColor(track.themeColors.curbPrimary).color, 1);
    this.drawSmoothPath(roadGraphics, waypoints);

    roadGraphics.lineStyle(roadWidth + 24, Phaser.Display.Color.HexStringToColor(track.themeColors.curbSecondary).color, 1);
    this.drawSmoothPath(roadGraphics, waypoints);

    // Road Surface
    roadGraphics.lineStyle(roadWidth, Phaser.Display.Color.HexStringToColor(track.themeColors.road).color, 1);
    this.drawSmoothPath(roadGraphics, waypoints);

    // Dashed Centerline
    roadGraphics.lineStyle(4, Phaser.Display.Color.HexStringToColor(track.themeColors.line).color, 0.7);
    this.drawSmoothPath(roadGraphics, waypoints);

    // Start / Finish Line Banner & Checkered Line
    const sf = track.startFinish;
    const sfGraphics = this.add.graphics();
    sfGraphics.setDepth(3);

    // Checkered pattern on finish line
    const boxSize = 14;
    const rows = 2;
    const cols = Math.floor(sf.width / boxSize);
    const startX = sf.x - (cols * boxSize) / 2;
    const startY = sf.y - (rows * boxSize) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isWhite = (r + c) % 2 === 0;
        sfGraphics.fillStyle(isWhite ? 0xffffff : 0x111827, 0.95);
        sfGraphics.fillRect(startX + c * boxSize, startY + r * boxSize, boxSize, boxSize);
      }
    }

    // Overhead Banner Gantry
    sfGraphics.fillStyle(0x0284c7, 1);
    sfGraphics.fillRect(startX - 20, startY - 8, 16, 46);
    sfGraphics.fillRect(startX + cols * boxSize + 4, startY - 8, 16, 46);
  }

  drawSmoothPath(graphics, points) {
    if (!points || points.length < 2) return;
    graphics.beginPath();
    graphics.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      graphics.quadraticCurveTo(p0.x, p0.y, midX, midY);
    }
    // Close circuit to first point
    const last = points[points.length - 1];
    const first = points[0];
    graphics.quadraticCurveTo(last.x, last.y, first.x, first.y);
    graphics.strokePath();
  }

  // ── Track Items ──
  createTrackItems(track) {
    // 1. Coins
    if (track.coins) {
      track.coins.forEach((coin) => {
        const container = this.add.container(coin.x, coin.y);
        container.setDepth(4);

        const glow = this.add.circle(0, 0, 16, 0xfacc15, 0.35);
        const circle = this.add.circle(0, 0, 12, 0xf59e0b, 1);
        const inner = this.add.circle(0, 0, 9, 0xfef08a, 1);
        const star = this.add.text(0, 0, "★", {
          fontSize: "12px",
          color: "#b45309",
          fontStyle: "bold",
        }).setOrigin(0.5);

        container.add([glow, circle, inner, star]);

        // Floating & pulsing animation
        this.tweens.add({
          targets: container,
          scaleX: 1.15,
          scaleY: 1.15,
          y: coin.y - 4,
          duration: 800,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });

        this.coinSprites.set(coin.id, container);
      });
    }

    // 2. Power-Up Mystery Boxes
    if (track.powerUps) {
      track.powerUps.forEach((pw) => {
        const container = this.add.container(pw.x, pw.y);
        container.setDepth(4);

        const aura = this.add.circle(0, 0, 24, 0x8b5cf6, 0.35);
        const box = this.add.rectangle(0, 0, 26, 26, 0x7c3aed, 1);
        box.setStrokeStyle(2, 0xc084fc, 1);

        const qmark = this.add.text(0, 0, "?", {
          fontSize: "16px",
          color: "#ffffff",
          fontStyle: "bold",
        }).setOrigin(0.5);

        container.add([aura, box, qmark]);

        this.tweens.add({
          targets: container,
          rotation: Math.PI * 2,
          duration: 3000,
          repeat: -1,
        });

        this.powerUpSprites.set(pw.id, container);
      });
    }

    // 3. Boost Pads
    if (track.boostPads) {
      track.boostPads.forEach((pad) => {
        const container = this.add.container(pad.x, pad.y);
        container.setDepth(2);
        container.rotation = pad.angle || 0;

        const base = this.add.rectangle(0, 0, 48, 28, 0x0284c7, 0.85);
        base.setStrokeStyle(2, 0x38bdf8, 1);

        const chevron = this.add.text(0, 0, ">>>", {
          fontSize: "14px",
          color: "#f0f9ff",
          fontStyle: "bold",
        }).setOrigin(0.5);

        container.add([base, chevron]);

        this.tweens.add({
          targets: chevron,
          alpha: 0.3,
          duration: 400,
          yoyo: true,
          repeat: -1,
        });

        this.boostPadSprites.push(container);
      });
    }
  }

  // ── Render Local Player Car ──
  createLocalPlayerCar() {
    this.playerCar = this.add.container(this.playerState.x, this.playerState.y);
    this.playerCar.setDepth(10);

    const carGraphic = this.drawCarGraphic(
      this.carConfig,
      this.customization.paint || this.carConfig.baseColor,
      this.customization.wheels || "sport",
      this.customization.decal || "stripes"
    );

    // Shield graphic (hidden initially)
    this.shieldGraphic = this.add.circle(0, 0, 36, 0x38bdf8, 0.3);
    this.shieldGraphic.setStrokeStyle(3, 0x0284c7, 0.9);
    this.shieldGraphic.setVisible(false);

    // Nitro Flame Graphic at exhaust
    this.nitroFlame = this.add.polygon(-28, 0, [
      { x: 0, y: -8 },
      { x: -24, y: 0 },
      { x: 0, y: 8 },
    ], 0x38bdf8, 0.9);
    this.nitroFlame.setVisible(false);

    // Name tag
    const nameLabel = this.add.text(0, -32, "YOU", {
      fontSize: "12px",
      fontFamily: "Arial, sans-serif",
      fontStyle: "bold",
      color: "#38bdf8",
      backgroundColor: "rgba(15, 23, 42, 0.85)",
      padding: { x: 6, y: 2 },
    }).setOrigin(0.5);

    this.playerCar.add([this.shieldGraphic, this.nitroFlame, carGraphic, nameLabel]);
  }

  // Draw procedural high-detail 2D Car Graphic
  drawCarGraphic(carConfig, paintColorHex, wheelStyle, decal) {
    const g = this.add.graphics();
    const primaryColor = Phaser.Display.Color.HexStringToColor(paintColorHex).color;
    const bodyColorDark = Phaser.Display.Color.HexStringToColor(paintColorHex).darken(25).color;

    // Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillRoundedRect(-22, -13, 46, 28, 8);

    // 4 Wheels
    const rimColor = wheelStyle === "gold" ? 0xfbbf24 : wheelStyle === "cyber" ? 0xec4899 : 0x94a3b8;
    const wheelPositions = [
      { x: -14, y: -14 },
      { x: 14, y: -14 },
      { x: -14, y: 14 },
      { x: 14, y: 14 },
    ];
    wheelPositions.forEach((w) => {
      g.fillStyle(0x18181b, 1);
      g.fillRoundedRect(w.x - 5, w.y - 3, 10, 6, 2);
      g.fillStyle(rimColor, 1);
      g.fillCircle(w.x, w.y, 2);
    });

    // Car Body Chassis
    g.fillStyle(primaryColor, 1);
    g.fillRoundedRect(-20, -11, 42, 22, 6);

    // Darker Aerodynamic Side Panels
    g.fillStyle(bodyColorDark, 1);
    g.fillRoundedRect(-16, -11, 32, 3, 1);
    g.fillRoundedRect(-16, 8, 32, 3, 1);

    // Cockpit / Windshield
    g.fillStyle(0x0f172a, 0.9);
    g.fillRoundedRect(-6, -7, 18, 14, 4);
    g.fillStyle(0x38bdf8, 0.6); // Windshield reflection
    g.fillRoundedRect(-2, -6, 10, 12, 3);

    // Decals
    if (decal === "stripes") {
      g.fillStyle(0xffffff, 0.85);
      g.fillRect(-18, -3, 38, 2);
      g.fillRect(-18, 1, 38, 2);
    } else if (decal === "flames") {
      g.fillStyle(0xf59e0b, 0.85);
      g.fillTriangle(-6, -6, 12, 0, -6, 6);
    }

    // Headlights (Front is right +X)
    g.fillStyle(0xfef08a, 1);
    g.fillCircle(20, -7, 2.5);
    g.fillCircle(20, 7, 2.5);

    // Taillights
    g.fillStyle(0xef4444, 1);
    g.fillRect(-20, -8, 2, 4);
    g.fillRect(-20, 4, 2, 4);

    // Dual Exhaust Tips
    g.fillStyle(0x71717a, 1);
    g.fillCircle(-21, -4, 2);
    g.fillCircle(-21, 4, 2);

    return g;
  }

  // ── Particle Effects ──
  createParticleEffects() {
    // Tire Smoke Particles
    if (!this.textures.exists("smoke_particle")) {
      const smokeCanvas = this.textures.createCanvas("smoke_particle", 12, 12);
      if (smokeCanvas) {
        const sctx = smokeCanvas.getContext();
        sctx.fillStyle = "rgba(200, 200, 210, 0.7)";
        sctx.beginPath();
        sctx.arc(6, 6, 6, 0, Math.PI * 2);
        sctx.fill();
        smokeCanvas.refresh();
      }
    }

    this.smokeEmitter = this.add.particles(0, 0, "smoke_particle", {
      lifespan: 350,
      speed: { min: 20, max: 60 },
      scale: { start: 0.8, end: 1.6 },
      alpha: { start: 0.6, end: 0 },
      blendMode: "NORMAL",
      emitting: false,
    });
    this.smokeEmitter.setDepth(3);
  }

  // ── Controls Setup ──
  setupKeyboardControls() {
    this.keys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      upArrow: Phaser.Input.Keyboard.KeyCodes.UP,
      downArrow: Phaser.Input.Keyboard.KeyCodes.DOWN,
      leftArrow: Phaser.Input.Keyboard.KeyCodes.LEFT,
      rightArrow: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
    });
  }

  // External Method for React Mobile Touch Buttons
  setMobileControl(action, isPressed) {
    if (this.mobileControls.hasOwnProperty(action)) {
      this.mobileControls[action] = Boolean(isPressed);
    }
  }

  // ── Socket IO Events Integration ──
  setupSocketListeners() {
    if (!this.socket) return;

    // Receive 20 TPS server snapshots
    this.socket.on("nitro_race_state", (state) => {
      if (!state || !state.players) return;

      state.players.forEach((p) => {
        if (p.id === this.localPlayerId) {
          // Reconcile non-physics metadata (lap, rank, nitro, coins, etc.)
          this.playerState.lap = p.lap;
          this.playerState.rank = p.rank;
          this.playerState.coins = p.coinsCollected || 0;
          this.playerState.activePowerUp = p.activePowerUp;
          this.playerState.finished = p.finished;
          if (typeof p.nitro === "number" && !this.playerState.isNitro) {
            this.playerState.nitro = p.nitro;
          }
        } else {
          // Update or create opponent sprite
          this.updateOpponentSprite(p);
        }
      });
    });

    // Coin collection broadcast
    this.socket.on("nitro_coin_collected", ({ coinId, playerId }) => {
      const coinSprite = this.coinSprites.get(coinId);
      if (coinSprite) {
        // Collect animation & destroy
        this.tweens.add({
          targets: coinSprite,
          scaleX: 1.8,
          scaleY: 1.8,
          alpha: 0,
          duration: 250,
          onComplete: () => {
            coinSprite.destroy();
            this.coinSprites.delete(coinId);
          },
        });
      }
      if (playerId === this.localPlayerId) {
        playCoinSound();
      }
    });

    // Power-up collected broadcast
    this.socket.on("nitro_powerup_collected", ({ pwId, playerId, powerUp }) => {
      const pwSprite = this.powerUpSprites.get(pwId);
      if (pwSprite) {
        this.tweens.add({
          targets: pwSprite,
          alpha: 0,
          duration: 300,
          onComplete: () => {
            pwSprite.setVisible(false);
          },
        });
      }
      if (playerId === this.localPlayerId) {
        playPowerUpSound();
      }
    });

    // Power-up respawned
    this.socket.on("nitro_powerup_respawned", ({ pwId }) => {
      const pwSprite = this.powerUpSprites.get(pwId);
      if (pwSprite) {
        pwSprite.setVisible(true);
        pwSprite.setAlpha(1);
      }
    });

    // Lap completed notification
    this.socket.on("nitro_lap_completed", ({ playerId, lap }) => {
      if (playerId === this.localPlayerId) {
        playCheckpointChime();
      }
    });

    // Player finished notification
    this.socket.on("nitro_player_finished", ({ playerId, rank }) => {
      if (playerId === this.localPlayerId) {
        playFinishFanfareSound();
      }
    });
  }

  // Update or Instantiate Opponent Interpolation Sprite
  updateOpponentSprite(p) {
    let opp = this.opponentSprites.get(p.id);
    if (!opp) {
      const container = this.add.container(p.x, p.y);
      container.setDepth(9);

      const oppCarConfig = CAR_ARCHETYPES[p.selectedCar] || CAR_ARCHETYPES.balanced;
      const oppPaint = p.customization?.paint || oppCarConfig.baseColor;
      const oppWheels = p.customization?.wheels || "sport";
      const oppDecal = p.customization?.decal || "none";

      const oppGraphic = this.drawCarGraphic(oppCarConfig, oppPaint, oppWheels, oppDecal);

      const nameLabel = this.add.text(0, -32, p.name || "Racer", {
        fontSize: "11px",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
        color: "#f8fafc",
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        padding: { x: 5, y: 2 },
      }).setOrigin(0.5);

      container.add([oppGraphic, nameLabel]);

      opp = {
        container,
        targetX: p.x,
        targetY: p.y,
        targetAngle: p.angle,
        currentAngle: p.angle,
      };
      this.opponentSprites.set(p.id, opp);
    }

    opp.targetX = p.x;
    opp.targetY = p.y;
    opp.targetAngle = p.angle;
  }

  // ── Main Frame Update Loop (60 FPS) ──
  update(time, delta) {
    if (!this.raceActive || !this.playerCar) return;
    const dt = delta / 1000;

    // 1. Gather Input
    const isThrottle =
      this.keys.up.isDown || this.keys.upArrow.isDown || this.mobileControls.throttle;
    const isBrake =
      this.keys.down.isDown || this.keys.downArrow.isDown || this.mobileControls.brake;
    const isLeft =
      this.keys.left.isDown || this.keys.leftArrow.isDown || this.mobileControls.steerLeft;
    const isRight =
      this.keys.right.isDown || this.keys.rightArrow.isDown || this.mobileControls.steerRight;
    const isDrifting =
      (this.keys.shift.isDown || this.mobileControls.drift) && Math.abs(this.playerState.speed) > 120;
    const isNitro =
      (this.keys.space.isDown || this.mobileControls.nitro) && this.playerState.nitro > 0 && isThrottle;

    this.playerState.isDrifting = isDrifting;
    this.playerState.isNitro = isNitro;

    // 2. Physics & Acceleration
    const stats = this.effectiveStats;
    let maxSpeed = stats.topSpeed;
    let accelRate = stats.accel;
    let handlingRate = stats.handling;

    // Nitro Boost calculation (+40% speed boost)
    if (isNitro) {
      maxSpeed *= stats.nitroBoost;
      accelRate *= 1.6;
      this.playerState.nitro = Math.max(0, this.playerState.nitro - stats.nitroDrainRate * dt);
      this.nitroFlame.setVisible(true);

      // Camera shake on nitro
      if (Math.random() < 0.25) {
        this.cameras.main.shake(80, 0.003);
      }
    } else {
      this.nitroFlame.setVisible(false);
      this.playerState.nitro = Math.min(100, this.playerState.nitro + 6 * dt);
    }

    // Drifting Mechanics
    if (isDrifting) {
      handlingRate *= 1.35; // Tighter steering radius
      maxSpeed *= 0.94; // Mild drift friction scrub
      this.playerState.nitro = Math.min(100, this.playerState.nitro + 12 * dt); // Drift recharges nitro!

      // Emit smoke & leave skid marks
      const rearX = this.playerState.x - Math.cos(this.playerState.angle) * 18;
      const rearY = this.playerState.y - Math.sin(this.playerState.angle) * 18;
      this.smokeEmitter.emitParticleAt(rearX, rearY, 2);

      // Stamp skid marks on track
      if (time - this.lastSkidTime > 45) {
        this.lastSkidTime = time;
        this.skidMarkGraphics.fillStyle(0x0a0a0a, 0.25);
        this.skidMarkGraphics.fillCircle(rearX + Math.sin(this.playerState.angle) * 8, rearY - Math.cos(this.playerState.angle) * 8, 3.5);
        this.skidMarkGraphics.fillCircle(rearX - Math.sin(this.playerState.angle) * 8, rearY + Math.cos(this.playerState.angle) * 8, 3.5);
      }

      // Drift sound effect
      if (time - this.lastDriftSoundTime > 280) {
        this.lastDriftSoundTime = time;
        playDriftSound();
      }
    }

    // Speed progression
    if (isThrottle) {
      this.playerState.speed = Math.min(maxSpeed, this.playerState.speed + accelRate * dt);
    } else if (isBrake) {
      this.playerState.speed = Math.max(-160, this.playerState.speed - stats.brake * dt);
    } else {
      // Natural rolling friction
      if (this.playerState.speed > 0) {
        this.playerState.speed = Math.max(0, this.playerState.speed - 220 * dt);
      } else if (this.playerState.speed < 0) {
        this.playerState.speed = Math.min(0, this.playerState.speed + 220 * dt);
      }
    }

    // Steering Angle
    if (Math.abs(this.playerState.speed) > 10) {
      const steerDir = isLeft ? -1 : isRight ? 1 : 0;
      const reverseFactor = this.playerState.speed < 0 ? -1 : 1;
      this.playerState.angle += steerDir * handlingRate * reverseFactor * dt;
    }

    // Update Velocity & Position
    this.playerState.vx = Math.cos(this.playerState.angle) * this.playerState.speed;
    this.playerState.vy = Math.sin(this.playerState.angle) * this.playerState.speed;

    this.playerState.x += this.playerState.vx * dt;
    this.playerState.y += this.playerState.vy * dt;

    // Bounds Clamping
    this.playerState.x = Phaser.Math.Clamp(this.playerState.x, 50, this.trackConfig.canvasWidth - 50);
    this.playerState.y = Phaser.Math.Clamp(this.playerState.y, 50, this.trackConfig.canvasHeight - 50);

    // Sync Local Car Container Position
    this.playerCar.x = this.playerState.x;
    this.playerCar.y = this.playerState.y;
    this.playerCar.rotation = this.playerState.angle;

    // Shield visibility
    if (this.playerState.hasShield) {
      this.shieldGraphic.setVisible(true);
    } else {
      this.shieldGraphic.setVisible(false);
    }

    // 3. Opponent Linear Interpolation (Smoothing)
    this.opponentSprites.forEach((opp) => {
      opp.container.x = Phaser.Math.Linear(opp.container.x, opp.targetX, 0.22);
      opp.container.y = Phaser.Math.Linear(opp.container.y, opp.targetY, 0.22);
      opp.container.rotation = Phaser.Math.Angle.RotateTo(opp.container.rotation, opp.targetAngle, 0.25);
    });

    // 4. Send Client Input to Server at 20 TPS
    if (time - this.lastInputSendTime > 50) {
      this.lastInputSendTime = time;
      if (this.socket && !this.playerState.finished) {
        this.socket.emit("nitro_player_input", {
          x: Math.round(this.playerState.x),
          y: Math.round(this.playerState.y),
          vx: Math.round(this.playerState.vx),
          vy: Math.round(this.playerState.vy),
          speed: Math.round(this.playerState.speed),
          angle: this.playerState.angle,
          isDrifting: this.playerState.isDrifting,
          isNitroActive: this.playerState.isNitro,
        });
      }
    }

    // 5. Notify React HUD Component
    this.onHudUpdate({
      speed: Math.round(this.playerState.speed),
      nitro: Math.round(this.playerState.nitro),
      lap: this.playerState.lap,
      totalLaps: this.trackConfig.totalLaps || 3,
      rank: this.playerState.rank,
      coins: this.playerState.coins,
      activePowerUp: this.playerState.activePowerUp,
      finished: this.playerState.finished,
      playerX: this.playerState.x,
      playerY: this.playerState.y,
      canvasWidth: this.trackConfig.canvasWidth,
      canvasHeight: this.trackConfig.canvasHeight,
    });
  }

  // Trigger Local Power-Up Activation
  usePowerUp() {
    if (this.playerState.activePowerUp && this.socket) {
      this.socket.emit("nitro_use_powerup");
      this.playerState.activePowerUp = null;
    }
  }

  destroyScene() {
    this.raceActive = false;
    if (this.socket) {
      this.socket.off("nitro_race_state");
      this.socket.off("nitro_coin_collected");
      this.socket.off("nitro_powerup_collected");
      this.socket.off("nitro_powerup_respawned");
      this.socket.off("nitro_lap_completed");
      this.socket.off("nitro_player_finished");
    }
  }
}
