// Mini Nitro Race Version 3 — Real-Time Multiplayer Racing Arcade
import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Phaser from "phaser";
import NitroRaceScene from "../game/NitroRaceScene.js";
import { TRACKS, TRACK_LIST } from "../game/nitroTracks.js";
import {
  CAR_ARCHETYPES,
  PAINT_COLORS,
  WHEEL_STYLES,
  DECALS,
  NITRO_EFFECTS,
  TRAILS,
  getLevelFromXP,
  getRankTierFromRating,
} from "../game/nitroCarConfigs.js";
import LeaderboardWidget from "../components/LeaderboardWidget.jsx";
import { toastMessage } from "../lib/toast.message.js";

import {
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Typography,
  TextField,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Grid,
  Tabs,
  Tab,
} from "@mui/material";

import SportsMotorsportsIcon from "@mui/icons-material/SportsMotorsports";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import GroupsIcon from "@mui/icons-material/Groups";
import TimerIcon from "@mui/icons-material/Timer";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SpeedIcon from "@mui/icons-material/Speed";
import LockIcon from "@mui/icons-material/Lock";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PaletteIcon from "@mui/icons-material/Palette";
import BuildIcon from "@mui/icons-material/Build";
import PersonIcon from "@mui/icons-material/Person";
import MilitaryTechIcon from "@mui/icons-material/MilitaryTech";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import ReplayIcon from "@mui/icons-material/Replay";

export default function NitroRacePage({ socketRef, socketId, status: socketStatus }) {
  const navigate = useNavigate();

  // Navigation Sub-tab: "PLAY", "GARAGE", "CUSTOMIZE", "LEADERBOARD", "PROFILE"
  const [activeTab, setActiveTab] = useState("PLAY");

  // Game Flow States: "LOBBY", "MATCHMAKING", "PRIVATE_ROOM", "COUNTDOWN", "RACING", "RESULTS"
  const [viewState, setViewState] = useState("LOBBY");

  // Player Profile State (XP, coins, rating, unlocks)
  const [playerProfile, setPlayerProfile] = useState(() => {
    return {
      xp: 450,
      level: 3,
      coins: 850,
      rating: 1280,
      rankTier: "Silver",
      unlockedCars: ["speedster", "balanced", "drift_king"],
      selectedCar: "speedster",
      customization: {
        paint: "#3b82f6",
        wheels: "sport",
        decal: "stripes",
        nitroEffect: "blue_flame",
        trail: "neon",
      },
      upgrades: {
        engine: 2,
        acceleration: 2,
        handling: 1,
        nitro: 2,
        drift: 1,
      },
      stats: {
        races: 14,
        wins: 5,
        podiums: 10,
        losses: 4,
        bestRaceTime: 68.4,
        coinsCollected: 320,
      },
    };
  });

  // Matchmaking & Room States
  const [roomState, setRoomState] = useState(null);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [queueCount, setQueueCount] = useState(1);
  const [countdownVal, setCountdownVal] = useState(null);
  const [selectedTrackId, setSelectedTrackId] = useState("city_rush");
  const [isRankedMode, setIsRankedMode] = useState(false);

  // Live HUD States
  const [hudData, setHudData] = useState({
    speed: 0,
    nitro: 100,
    lap: 1,
    totalLaps: 3,
    rank: 1,
    coins: 0,
    activePowerUp: null,
    finished: false,
    playerX: 0,
    playerY: 0,
  });

  // End Race Results
  const [raceResults, setRaceResults] = useState(null);

  // Phaser References
  const gameContainerRef = useRef(null);
  const phaserGameRef = useRef(null);
  const sceneInstanceRef = useRef(null);
  const currentRoomIdRef = useRef("");
  const currentTrackIdRef = useRef("city_rush");

  // Profile Username
  const myName =
    localStorage.getItem("funchat_saved_username") ||
    localStorage.getItem("funchat_profile_name") ||
    "NitroRacer";

  // Prevent browser scrolling and gestures while playing
  useEffect(() => {
    if (viewState === "RACING" || viewState === "COUNTDOWN" || viewState === "SOLO") {
      document.body.classList.add("nitro-race-active");
      const preventTouchMove = (e) => {
        if (e.touches && e.touches.length > 1) e.preventDefault();
      };
      window.addEventListener("touchmove", preventTouchMove, { passive: false });
      return () => {
        document.body.classList.remove("nitro-race-active");
        window.removeEventListener("touchmove", preventTouchMove);
      };
    }
  }, [viewState]);

  // ── Clean up Phaser game ──
  const destroyPhaserGame = useCallback(() => {
    if (phaserGameRef.current) {
      if (sceneInstanceRef.current) {
        sceneInstanceRef.current.destroyScene();
        sceneInstanceRef.current = null;
      }
      phaserGameRef.current.destroy(true);
      phaserGameRef.current = null;
    }
  }, []);

  // ── Initialize Phaser Game ──
  const startPhaserGame = useCallback(
    (targetRoomId, trackId) => {
      destroyPhaserGame();
      const container = gameContainerRef.current;
      if (!container) return;

      const containerWidth = container.clientWidth || window.innerWidth || 1200;
      const containerHeight = container.clientHeight || 700;

      const config = {
        type: Phaser.AUTO,
        parent: container,
        width: containerWidth,
        height: containerHeight,
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        backgroundColor: "#090d16",
        physics: {
          default: "arcade",
          arcade: { gravity: { y: 0 }, debug: false },
        },
        scene: [NitroRaceScene],
      };

      const game = new Phaser.Game(config);
      phaserGameRef.current = game;

      const resolvedTrack = trackId || currentTrackIdRef.current || selectedTrackId;
      const isSoloGame = targetRoomId === "solo_practice" || viewState === "SOLO";

      game.scene.start("NitroRaceScene", {
        socket: socketRef?.current,
        roomId: targetRoomId,
        trackId: resolvedTrack,
        selectedCar: playerProfile.selectedCar,
        customization: playerProfile.customization,
        upgrades: playerProfile.upgrades,
        isRanked: isRankedMode,
        isSolo: isSoloGame,
        onHudUpdate: (data) => {
          setHudData((prev) => ({ ...prev, ...data }));
        },
      });

      // Save scene instance ref
      setTimeout(() => {
        if (game?.scene) {
          sceneInstanceRef.current = game.scene.getScene("NitroRaceScene");
        }
      }, 50);
    },
    [destroyPhaserGame, socketRef, selectedTrackId, playerProfile, isRankedMode, viewState]
  );

  // ── Mount Phaser canvas whenever entering COUNTDOWN, RACING, or SOLO ──
  useEffect(() => {
    if (viewState === "COUNTDOWN" || viewState === "RACING" || viewState === "SOLO") {
      if (!phaserGameRef.current) {
        const timer = setTimeout(() => {
          if (!phaserGameRef.current && gameContainerRef.current) {
            startPhaserGame(
              currentRoomIdRef.current || "solo_practice",
              currentTrackIdRef.current || selectedTrackId
            );
          }
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [viewState, startPhaserGame, selectedTrackId]);

  // ── Sockets Listeners ──
  useEffect(() => {
    const socket = socketRef?.current;
    if (!socket) return;

    const onRoomState = (state) => {
      setRoomState(state);
      if (state.roomId) currentRoomIdRef.current = state.roomId;
      if (state.trackId) {
        setSelectedTrackId(state.trackId);
        currentTrackIdRef.current = state.trackId;
      }
      if (state.status === "LOBBY") {
        setViewState("PRIVATE_ROOM");
      }
    };

    const onMatchmakingStatus = ({ inQueue, queueCount: count }) => {
      if (inQueue) {
        setViewState("MATCHMAKING");
        setQueueCount(count || 1);
      } else {
        setViewState("LOBBY");
      }
    };

    const onMatchmakingUpdate = ({ queueCount: count }) => {
      setQueueCount(count);
    };

    const onMatchFound = ({ roomId, trackId }) => {
      toastMessage("Match Found! Starting engines...", "success");
      currentRoomIdRef.current = roomId;
      currentTrackIdRef.current = trackId;
      setViewState("COUNTDOWN");
    };

    const onCountdown = ({ countdown }) => {
      setCountdownVal(countdown);
      if (countdown === 0) {
        setViewState("RACING");
      }
    };

    const onRaceStarted = (data) => {
      if (data?.trackId) currentTrackIdRef.current = data.trackId;
      setViewState("RACING");
      setCountdownVal(null);
    };

    const onRaceFinished = (data) => {
      setViewState("RESULTS");
      setRaceResults(data);
      // Update local profile stats
      const myResult = data.results?.find((r) => r.id === socket.id);
      if (myResult) {
        setPlayerProfile((prev) => {
          const newXP = prev.xp + (myResult.xpEarned || 0);
          const newCoins = prev.coins + (myResult.coinsEarned || 0);
          const lvlInfo = getLevelFromXP(newXP);
          return {
            ...prev,
            xp: newXP,
            coins: newCoins,
            level: lvlInfo.level,
            rating: myResult.newRating || prev.rating,
            stats: {
              ...prev.stats,
              races: prev.stats.races + 1,
              wins: myResult.rank === 1 ? prev.stats.wins + 1 : prev.stats.wins,
              podiums: myResult.rank <= 3 ? prev.stats.podiums + 1 : prev.stats.podiums,
              coinsCollected: prev.stats.coinsCollected + (myResult.coinsCollected || 0),
            },
          };
        });
      }
    };

    const onError = ({ message }) => {
      toastMessage(message, "error");
    };

    socket.on("nitro_room_state", onRoomState);
    socket.on("nitro_matchmaking_status", onMatchmakingStatus);
    socket.on("nitro_matchmaking_update", onMatchmakingUpdate);
    socket.on("nitro_match_found", onMatchFound);
    socket.on("nitro_countdown", onCountdown);
    socket.on("nitro_race_started", onRaceStarted);
    socket.on("nitro_race_finished", onRaceFinished);
    socket.on("nitro_error", onError);

    return () => {
      socket.off("nitro_room_state", onRoomState);
      socket.off("nitro_matchmaking_status", onMatchmakingStatus);
      socket.off("nitro_matchmaking_update", onMatchmakingUpdate);
      socket.off("nitro_match_found", onMatchFound);
      socket.off("nitro_countdown", onCountdown);
      socket.off("nitro_race_started", onRaceStarted);
      socket.off("nitro_race_finished", onRaceFinished);
      socket.off("nitro_error", onError);
    };
  }, [socketRef, startPhaserGame]);

  // Teardown on unmount
  useEffect(() => {
    return () => {
      destroyPhaserGame();
      const socket = socketRef?.current;
      if (socket) {
        socket.emit("nitro_leave_race");
        socket.emit("nitro_leave_matchmaking");
      }
    };
  }, [destroyPhaserGame, socketRef]);

  // ── Handlers ──
  const handleStartQuickRace = (ranked = false) => {
    const socket = socketRef?.current;
    if (!socket) {
      toastMessage("Connecting to multiplayer server...", "warning");
      return;
    }
    setIsRankedMode(ranked);
    socket.emit("nitro_join_matchmaking", {
      name: myName,
      selectedCar: playerProfile.selectedCar,
      customization: playerProfile.customization,
      isRanked: ranked,
    });
  };

  const handleCancelMatchmaking = () => {
    const socket = socketRef?.current;
    if (socket) socket.emit("nitro_leave_matchmaking");
    setViewState("LOBBY");
  };

  const handleCreatePrivateRace = () => {
    const socket = socketRef?.current;
    if (!socket) return;
    socket.emit("nitro_create_race", {
      name: myName,
      trackId: selectedTrackId,
      selectedCar: playerProfile.selectedCar,
      customization: playerProfile.customization,
      isRanked: isRankedMode,
    });
  };

  const handleJoinPrivateRace = () => {
    const socket = socketRef?.current;
    if (!socket || !roomCodeInput.trim()) return;
    socket.emit("nitro_join_race", {
      code: roomCodeInput.trim().toUpperCase(),
      name: myName,
      selectedCar: playerProfile.selectedCar,
      customization: playerProfile.customization,
    });
    setJoinModalOpen(false);
  };

  const handleToggleReady = () => {
    const socket = socketRef?.current;
    if (socket) socket.emit("nitro_toggle_ready");
  };

  const handleHostStartRace = () => {
    const socket = socketRef?.current;
    if (socket) socket.emit("nitro_start_race");
  };

  const handleLeaveRoom = () => {
    const socket = socketRef?.current;
    if (socket) socket.emit("nitro_leave_race");
    destroyPhaserGame();
    setViewState("LOBBY");
    setRoomState(null);
  };

  const handleCopyCode = () => {
    if (roomState?.shortCode) {
      navigator.clipboard.writeText(roomState.shortCode);
      setCopiedCode(true);
      toastMessage("Room code copied to clipboard!", "success");
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleStartSoloPractice = () => {
    currentRoomIdRef.current = "solo_practice";
    currentTrackIdRef.current = selectedTrackId;
    setViewState("SOLO");
    setCountdownVal(null);
  };

  // Mobile Controls forwarders
  const handleMobileTouch = (action, isPressed) => {
    if (sceneInstanceRef.current) {
      sceneInstanceRef.current.setMobileControl(action, isPressed);
    }
  };

  const handleUsePowerUp = () => {
    if (sceneInstanceRef.current) {
      sceneInstanceRef.current.usePowerUp();
    }
  };

  const currentLevelInfo = getLevelFromXP(playerProfile.xp);
  const currentRankTier = getRankTierFromRating(playerProfile.rating);
  const activeCar = CAR_ARCHETYPES[playerProfile.selectedCar] || CAR_ARCHETYPES.speedster;

  return (
    <Container maxWidth="xl" sx={{ pt: 1, pb: 6, userSelect: "none" }}>
      {/* ═══════════════════════════════════════════════════════════════
          HEADER: RACER PROFILE STATS BAR
      ═══════════════════════════════════════════════════════════════ */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: "24px",
          background: "linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95))",
          border: "1px solid rgba(56, 189, 248, 0.3)",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5), 0 0 25px rgba(56, 189, 248, 0.15)",
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: "16px",
                  background: "linear-gradient(135deg, #0284c7, #38bdf8)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "28px",
                  boxShadow: "0 4px 15px rgba(56, 189, 248, 0.4)",
                }}
              >
                {activeCar.icon}
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 900, color: "#fff", lineHeight: 1.2 }}>
                  {myName}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                  <Chip
                    size="small"
                    label={`LVL ${currentLevelInfo.level}`}
                    sx={{
                      background: "rgba(56, 189, 248, 0.2)",
                      color: "#38bdf8",
                      fontWeight: 800,
                      fontSize: "11px",
                      border: "1px solid rgba(56, 189, 248, 0.4)",
                    }}
                  />
                  <Chip
                    size="small"
                    label={`${currentRankTier.badge} ${currentRankTier.tier}`}
                    sx={{
                      background: "rgba(245, 158, 11, 0.2)",
                      color: currentRankTier.color,
                      fontWeight: 800,
                      fontSize: "11px",
                      border: `1px solid ${currentRankTier.color}40`,
                    }}
                  />
                </Stack>
              </Box>
            </Stack>
          </Grid>

          <Grid item xs={12} md={4}>
            <Box sx={{ px: { md: 2 } }}>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.7)", fontWeight: 700 }}>
                  XP Progress
                </Typography>
                <Typography variant="caption" sx={{ color: "#38bdf8", fontWeight: 800 }}>
                  {currentLevelInfo.currentXP} / {currentLevelInfo.neededXP} XP
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={currentLevelInfo.progressPercent}
                sx={{
                  height: 8,
                  borderRadius: 4,
                  background: "rgba(255,255,255,0.1)",
                  "& .MuiLinearProgress-bar": {
                    background: "linear-gradient(90deg, #0284c7, #38bdf8)",
                  },
                }}
              />
            </Box>
          </Grid>

          <Grid item xs={12} md={4}>
            <Stack direction="row" spacing={2} justifyContent={{ xs: "flex-start", md: "flex-end" }} alignItems="center">
              <Paper
                elevation={0}
                sx={{
                  px: 2,
                  py: 0.8,
                  borderRadius: "14px",
                  background: "rgba(250, 204, 21, 0.12)",
                  border: "1px solid rgba(250, 204, 21, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Typography sx={{ fontSize: "18px" }}>🪙</Typography>
                <Typography sx={{ fontWeight: 800, color: "#facc15", fontSize: "15px" }}>
                  {playerProfile.coins} Coins
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  px: 2,
                  py: 0.8,
                  borderRadius: "14px",
                  background: "rgba(56, 189, 248, 0.12)",
                  border: "1px solid rgba(56, 189, 248, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <MilitaryTechIcon sx={{ color: "#38bdf8", fontSize: 20 }} />
                <Typography sx={{ fontWeight: 800, color: "#38bdf8", fontSize: "15px" }}>
                  {playerProfile.rating} Elo
                </Typography>
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* ═══════════════════════════════════════════════════════════════
          MAIN CONTENT AREA (BY VIEW STATE)
      ═══════════════════════════════════════════════════════════════ */}

      {viewState === "LOBBY" && (
        <Box>
          {/* Navigation Sub-Tabs */}
          <Paper
            elevation={0}
            sx={{
              mb: 3,
              borderRadius: "18px",
              background: "rgba(15, 23, 42, 0.8)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <Tabs
              value={activeTab}
              onChange={(e, val) => setActiveTab(val)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                "& .MuiTab-root": {
                  color: "rgba(255,255,255,0.6)",
                  fontWeight: 800,
                  fontSize: "14px",
                  textTransform: "none",
                  py: 2,
                  "&.Mui-selected": { color: "#38bdf8" },
                },
                "& .MuiTabs-indicator": { background: "#38bdf8", height: 3, borderRadius: 2 },
              }}
            >
              <Tab icon={<PlayArrowIcon />} iconPosition="start" label="Race Arena" value="PLAY" />
              <Tab icon={<SportsMotorsportsIcon />} iconPosition="start" label="Garage" value="GARAGE" />
              <Tab icon={<PaletteIcon />} iconPosition="start" label="Customization" value="CUSTOMIZE" />
              <Tab icon={<EmojiEventsIcon />} iconPosition="start" label="Leaderboard" value="LEADERBOARD" />
              <Tab icon={<PersonIcon />} iconPosition="start" label="Profile" value="PROFILE" />
            </Tabs>
          </Paper>

          {/* TAB 1: PLAY / MATCHMAKING & PRIVATE RACE */}
          {activeTab === "PLAY" && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={7}>
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 3, sm: 4 },
                    borderRadius: "28px",
                    background: "linear-gradient(145deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95))",
                    border: "1px solid rgba(56, 189, 248, 0.3)",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
                  }}
                >
                  <Typography variant="h5" sx={{ fontWeight: 900, color: "#fff", mb: 1 }}>
                    🏁 Enter Multiplayer Race
                  </Typography>
                  <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 4 }}>
                    Compete in real-time circuits with 2–8 racers. Unleash nitro boosts, drift hairpin turns, and grab power-ups!
                  </Typography>

                  <Grid container spacing={2.5}>
                    {/* Quick Race Casual */}
                    <Grid item xs={12} sm={6}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 3,
                          borderRadius: "20px",
                          background: "linear-gradient(135deg, rgba(2, 132, 199, 0.2), rgba(56, 189, 248, 0.08))",
                          border: "1px solid rgba(56, 189, 248, 0.4)",
                          display: "flex",
                          flexDirection: "column",
                          height: "100%",
                          justifyContent: "space-between",
                        }}
                      >
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                            <Box sx={{ fontSize: "24px" }}>🎲</Box>
                            <Typography variant="h6" sx={{ fontWeight: 900, color: "#fff" }}>
                              Quick Match
                            </Typography>
                          </Stack>
                          <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 2 }}>
                            Instant casual matchmaking. Fast random circuits with full car upgrades enabled.
                          </Typography>
                          <Chip size="small" label="2–8 Players • 3 Laps" sx={{ background: "rgba(255,255,255,0.1)", color: "#fff", mb: 3 }} />
                        </Box>
                        <Button
                          variant="contained"
                          fullWidth
                          startIcon={<PlayArrowIcon />}
                          onClick={() => handleStartQuickRace(false)}
                          sx={{
                            borderRadius: "14px",
                            py: 1.4,
                            fontWeight: 900,
                            textTransform: "none",
                            background: "linear-gradient(135deg, #0284c7, #38bdf8)",
                            boxShadow: "0 8px 25px rgba(2, 132, 199, 0.4)",
                          }}
                        >
                          Find Quick Match
                        </Button>
                      </Paper>
                    </Grid>

                    {/* Ranked Competitive Mode */}
                    <Grid item xs={12} sm={6}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 3,
                          borderRadius: "20px",
                          background: "linear-gradient(135deg, rgba(236, 72, 153, 0.15), rgba(168, 85, 247, 0.08))",
                          border: "1px solid rgba(236, 72, 153, 0.4)",
                          display: "flex",
                          flexDirection: "column",
                          height: "100%",
                          justifyContent: "space-between",
                        }}
                      >
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                            <Box sx={{ fontSize: "24px" }}>🏆</Box>
                            <Typography variant="h6" sx={{ fontWeight: 900, color: "#fff" }}>
                              Ranked Race
                            </Typography>
                          </Stack>
                          <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 2 }}>
                            Competitive Elo matchmaking. Normalized car performance ensures 100% fair skill competition.
                          </Typography>
                          <Chip size="small" label="Ranked Elo • Normalized Stats" sx={{ background: "rgba(236, 72, 153, 0.2)", color: "#f472b6", mb: 3 }} />
                        </Box>
                        <Button
                          variant="contained"
                          fullWidth
                          startIcon={<FlashOnIcon />}
                          onClick={() => handleStartQuickRace(true)}
                          sx={{
                            borderRadius: "14px",
                            py: 1.4,
                            fontWeight: 900,
                            textTransform: "none",
                            background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                            boxShadow: "0 8px 25px rgba(236, 72, 153, 0.4)",
                          }}
                        >
                          Ranked Match
                        </Button>
                      </Paper>
                    </Grid>
                  </Grid>

                  {/* Private Rooms */}
                  <Paper
                    elevation={0}
                    sx={{
                      mt: 3,
                      p: 3,
                      borderRadius: "20px",
                      background: "rgba(15, 23, 42, 0.7)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#fff", mb: 1 }}>
                      🔑 Private Circuit with Friends
                    </Typography>
                    <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.6)", mb: 2 }}>
                      Create an invite-only room code or enter an existing 6-character room code.
                    </Typography>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                      <Button
                        variant="contained"
                        onClick={handleCreatePrivateRace}
                        sx={{
                          flex: 1,
                          borderRadius: "14px",
                          py: 1.2,
                          fontWeight: 800,
                          textTransform: "none",
                          background: "linear-gradient(135deg, #10b981, #059669)",
                        }}
                      >
                        Create Private Race
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={() => setJoinModalOpen(true)}
                        sx={{
                          flex: 1,
                          borderRadius: "14px",
                          py: 1.2,
                          fontWeight: 800,
                          textTransform: "none",
                          color: "#38bdf8",
                          borderColor: "rgba(56, 189, 248, 0.4)",
                        }}
                      >
                        Join with Code
                      </Button>
                    </Stack>

                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<SpeedIcon />}
                      onClick={handleStartSoloPractice}
                      sx={{
                        mt: 2,
                        borderRadius: "14px",
                        py: 1.3,
                        fontWeight: 800,
                        textTransform: "none",
                        color: "#facc15",
                        borderColor: "rgba(250, 204, 21, 0.5)",
                        background: "rgba(250, 204, 21, 0.05)",
                        "&:hover": {
                          borderColor: "#facc15",
                          background: "rgba(250, 204, 21, 0.12)",
                        },
                      }}
                    >
                      🏎️ Solo Practice Drive (Instant Test Any Track)
                    </Button>
                  </Paper>
                </Paper>
              </Grid>

              {/* Active Car Showcase & Track Selection */}
              <Grid item xs={12} md={5}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    borderRadius: "28px",
                    background: "rgba(15, 23, 42, 0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 900, color: "#fff", mb: 2 }}>
                    🚗 Active Vehicle
                  </Typography>
                  <Box
                    sx={{
                      p: 3,
                      borderRadius: "20px",
                      background: "radial-gradient(circle at center, rgba(56, 189, 248, 0.2), rgba(15, 23, 42, 0.8))",
                      border: "1px solid rgba(56, 189, 248, 0.3)",
                      textAlign: "center",
                      mb: 3,
                    }}
                  >
                    <Box sx={{ fontSize: "64px", mb: 1 }}>{activeCar.icon}</Box>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: "#fff" }}>
                      {activeCar.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "#38bdf8", fontWeight: 700 }}>
                      {activeCar.tagline}
                    </Typography>

                    {/* Stat Bars */}
                    <Box sx={{ mt: 2, textAlign: "left" }}>
                      {Object.entries(activeCar.statBars).map(([stat, val]) => (
                        <Box key={stat} sx={{ mb: 1 }}>
                          <Stack direction="row" justifyContent="space-between">
                            <Typography variant="caption" sx={{ textTransform: "capitalize", color: "rgba(255,255,255,0.7)" }}>
                              {stat}
                            </Typography>
                            <Typography variant="caption" sx={{ color: "#fff", fontWeight: 800 }}>
                              {val} / 10
                            </Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={val * 10}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              background: "rgba(255,255,255,0.08)",
                              "& .MuiLinearProgress-bar": {
                                background: "linear-gradient(90deg, #0284c7, #38bdf8)",
                              },
                            }}
                          />
                        </Box>
                      ))}
                    </Box>
                  </Box>

                  {/* Circuit Previews */}
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#fff", mb: 1 }}>
                    🗺️ Available Circuits
                  </Typography>
                  <Grid container spacing={1.5}>
                    {TRACK_LIST.map((t) => (
                      <Grid item xs={6} key={t.id}>
                        <Paper
                          elevation={0}
                          onClick={() => setSelectedTrackId(t.id)}
                          sx={{
                            p: 1.5,
                            borderRadius: "14px",
                            cursor: "pointer",
                            background: selectedTrackId === t.id ? "rgba(56, 189, 248, 0.2)" : "rgba(30, 41, 59, 0.6)",
                            border: `1px solid ${selectedTrackId === t.id ? "#38bdf8" : "rgba(255,255,255,0.08)"}`,
                          }}
                        >
                          <Typography sx={{ fontWeight: 800, color: "#fff", fontSize: "13px" }}>
                            {t.icon} {t.name}
                          </Typography>
                          <Typography sx={{ fontSize: "10px", color: "rgba(255,255,255,0.6)" }}>
                            {t.theme} • 3 Laps
                          </Typography>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* TAB 2: GARAGE & VEHICLE UNLOCKS */}
          {activeTab === "GARAGE" && (
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 900, color: "#fff", mb: 1 }}>
                🛠️ Vehicle Garage
              </Typography>
              <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 3 }}>
                Unlock high-performance racing cars as you level up. Upgrade engines, handling, and nitro tanks.
              </Typography>

              <Grid container spacing={3}>
                {Object.values(CAR_ARCHETYPES).map((car) => {
                  const isUnlocked = playerProfile.unlockedCars.includes(car.id);
                  const isSelected = playerProfile.selectedCar === car.id;

                  return (
                    <Grid item xs={12} sm={6} md={4} key={car.id}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 3,
                          borderRadius: "24px",
                          background: isSelected
                            ? "linear-gradient(145deg, rgba(2, 132, 199, 0.25), rgba(15, 23, 42, 0.95))"
                            : "rgba(15, 23, 42, 0.9)",
                          border: `1px solid ${isSelected ? "#38bdf8" : "rgba(255,255,255,0.1)"}`,
                          position: "relative",
                          overflow: "hidden",
                        }}
                      >
                        {!isUnlocked && (
                          <Box
                            sx={{
                              position: "absolute",
                              top: 12,
                              right: 12,
                              display: "flex",
                              alignItems: "center",
                              gap: 0.5,
                              color: "#f59e0b",
                              fontWeight: 800,
                              fontSize: "12px",
                            }}
                          >
                            <LockIcon sx={{ fontSize: 16 }} /> Unlock Lvl {car.unlockLevel}
                          </Box>
                        )}

                        <Box sx={{ fontSize: "48px", mb: 1, textAlign: "center" }}>{car.icon}</Box>
                        <Typography variant="h6" sx={{ fontWeight: 900, color: "#fff", textAlign: "center" }}>
                          {car.name}
                        </Typography>
                        <Typography variant="caption" sx={{ display: "block", textAlign: "center", color: "rgba(255,255,255,0.6)", mb: 2 }}>
                          {car.tagline}
                        </Typography>

                        {/* Stat Meters */}
                        <Box sx={{ mb: 3 }}>
                          {Object.entries(car.statBars).map(([stat, val]) => (
                            <Box key={stat} sx={{ mb: 0.8 }}>
                              <Stack direction="row" justifyContent="space-between">
                                <Typography variant="caption" sx={{ textTransform: "capitalize", color: "rgba(255,255,255,0.6)" }}>
                                  {stat}
                                </Typography>
                                <Typography variant="caption" sx={{ color: "#fff", fontWeight: 700 }}>
                                  {val}
                                </Typography>
                              </Stack>
                              <LinearProgress
                                variant="determinate"
                                value={val * 10}
                                sx={{
                                  height: 5,
                                  borderRadius: 2,
                                  background: "rgba(255,255,255,0.08)",
                                  "& .MuiLinearProgress-bar": {
                                    background: isSelected ? "#38bdf8" : "#94a3b8",
                                  },
                                }}
                              />
                            </Box>
                          ))}
                        </Box>

                        {isUnlocked ? (
                          <Button
                            variant={isSelected ? "contained" : "outlined"}
                            fullWidth
                            disabled={isSelected}
                            onClick={() => {
                              setPlayerProfile((prev) => ({ ...prev, selectedCar: car.id }));
                              toastMessage(`Selected ${car.name}`, "success");
                            }}
                            sx={{
                              borderRadius: "14px",
                              py: 1,
                              fontWeight: 800,
                              textTransform: "none",
                              background: isSelected ? "linear-gradient(135deg, #0284c7, #38bdf8)" : "transparent",
                            }}
                          >
                            {isSelected ? "Selected" : "Select Vehicle"}
                          </Button>
                        ) : (
                          <Button
                            variant="outlined"
                            fullWidth
                            disabled
                            sx={{ borderRadius: "14px", py: 1, color: "rgba(255,255,255,0.4)" }}
                          >
                            Locked (Requires Level {car.unlockLevel})
                          </Button>
                        )}
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>
          )}

          {/* TAB 3: CUSTOMIZATION */}
          {activeTab === "CUSTOMIZE" && (
            <Paper
              elevation={0}
              sx={{
                p: 4,
                borderRadius: "28px",
                background: "rgba(15, 23, 42, 0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 900, color: "#fff", mb: 1 }}>
                🎨 Vehicle Customization
              </Typography>
              <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 4 }}>
                Customize your racer with vibrant paints, lightweight alloys, racing decals, and colored nitro exhaust flames.
              </Typography>

              {/* Paint Colors */}
              <Box sx={{ mb: 4 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#fff", mb: 2 }}>
                  Body Paint Color
                </Typography>
                <Grid container spacing={2}>
                  {PAINT_COLORS.map((paint) => {
                    const isSelected = playerProfile.customization.paint === paint.hex;
                    return (
                      <Grid item xs={6} sm={3} key={paint.id}>
                        <Paper
                          elevation={0}
                          onClick={() => {
                            setPlayerProfile((prev) => ({
                              ...prev,
                              customization: { ...prev.customization, paint: paint.hex },
                            }));
                            toastMessage(`Applied ${paint.name}`, "info");
                          }}
                          sx={{
                            p: 2,
                            borderRadius: "16px",
                            cursor: "pointer",
                            background: "rgba(30, 41, 59, 0.6)",
                            border: `2px solid ${isSelected ? "#38bdf8" : "transparent"}`,
                            display: "flex",
                            alignItems: "center",
                            gap: 1.5,
                          }}
                        >
                          <Box sx={{ width: 24, height: 24, borderRadius: "50%", background: paint.hex }} />
                          <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: "13px" }}>
                            {paint.name}
                          </Typography>
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>

              {/* Wheel Styles */}
              <Box sx={{ mb: 4 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#fff", mb: 2 }}>
                  Wheel Rims
                </Typography>
                <Grid container spacing={2}>
                  {WHEEL_STYLES.map((wheel) => {
                    const isSelected = playerProfile.customization.wheels === wheel.id;
                    return (
                      <Grid item xs={6} sm={3} key={wheel.id}>
                        <Paper
                          elevation={0}
                          onClick={() => {
                            setPlayerProfile((prev) => ({
                              ...prev,
                              customization: { ...prev.customization, wheels: wheel.id },
                            }));
                            toastMessage(`Equipped ${wheel.name}`, "info");
                          }}
                          sx={{
                            p: 2,
                            borderRadius: "16px",
                            cursor: "pointer",
                            background: "rgba(30, 41, 59, 0.6)",
                            border: `2px solid ${isSelected ? "#38bdf8" : "transparent"}`,
                          }}
                        >
                          <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: "13px" }}>
                            {wheel.name}
                          </Typography>
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>

              {/* Decals */}
              <Box sx={{ mb: 4 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#fff", mb: 2 }}>
                  Decals & Liveries
                </Typography>
                <Grid container spacing={2}>
                  {DECALS.map((decal) => {
                    const isSelected = playerProfile.customization.decal === decal.id;
                    return (
                      <Grid item xs={6} sm={3} key={decal.id}>
                        <Paper
                          elevation={0}
                          onClick={() => {
                            setPlayerProfile((prev) => ({
                              ...prev,
                              customization: { ...prev.customization, decal: decal.id },
                            }));
                            toastMessage(`Applied ${decal.name}`, "info");
                          }}
                          sx={{
                            p: 2,
                            borderRadius: "16px",
                            cursor: "pointer",
                            background: "rgba(30, 41, 59, 0.6)",
                            border: `2px solid ${isSelected ? "#38bdf8" : "transparent"}`,
                          }}
                        >
                          <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: "13px" }}>
                            {decal.name}
                          </Typography>
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>

              {/* Nitro Exhaust Flames */}
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#fff", mb: 2 }}>
                  Nitro Flame Color
                </Typography>
                <Grid container spacing={2}>
                  {NITRO_EFFECTS.map((fx) => {
                    const isSelected = playerProfile.customization.nitroEffect === fx.id;
                    return (
                      <Grid item xs={6} sm={3} key={fx.id}>
                        <Paper
                          elevation={0}
                          onClick={() => {
                            setPlayerProfile((prev) => ({
                              ...prev,
                              customization: { ...prev.customization, nitroEffect: fx.id },
                            }));
                            toastMessage(`Selected ${fx.name} flame`, "info");
                          }}
                          sx={{
                            p: 2,
                            borderRadius: "16px",
                            cursor: "pointer",
                            background: "rgba(30, 41, 59, 0.6)",
                            border: `2px solid ${isSelected ? "#38bdf8" : "transparent"}`,
                            display: "flex",
                            alignItems: "center",
                            gap: 1.5,
                          }}
                        >
                          <Box sx={{ width: 18, height: 18, borderRadius: "50%", background: fx.color }} />
                          <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: "13px" }}>
                            {fx.name}
                          </Typography>
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            </Paper>
          )}

          {/* TAB 4: LEADERBOARD */}
          {activeTab === "LEADERBOARD" && (
            <LeaderboardWidget defaultSlug="mini-nitro-race" />
          )}

          {/* TAB 5: PROFILE */}
          {activeTab === "PROFILE" && (
            <Paper
              elevation={0}
              sx={{
                p: 4,
                borderRadius: "28px",
                background: "rgba(15, 23, 42, 0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 900, color: "#fff", mb: 3 }}>
                📊 Racer Statistics
              </Typography>
              <Grid container spacing={2.5}>
                <Grid item xs={6} sm={3}>
                  <Paper elevation={0} sx={{ p: 2.5, borderRadius: "18px", background: "rgba(30, 41, 59, 0.6)", textAlign: "center" }}>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: "#38bdf8" }}>
                      {playerProfile.stats.races}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                      Total Races
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper elevation={0} sx={{ p: 2.5, borderRadius: "18px", background: "rgba(30, 41, 59, 0.6)", textAlign: "center" }}>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: "#facc15" }}>
                      {playerProfile.stats.wins}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                      1st Place Wins
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper elevation={0} sx={{ p: 2.5, borderRadius: "18px", background: "rgba(30, 41, 59, 0.6)", textAlign: "center" }}>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: "#10b981" }}>
                      {playerProfile.stats.podiums}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                      Podium Finishes
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper elevation={0} sx={{ p: 2.5, borderRadius: "18px", background: "rgba(30, 41, 59, 0.6)", textAlign: "center" }}>
                    <Typography variant="h4" sx={{ fontWeight: 900, color: "#ec4899" }}>
                      {playerProfile.stats.coinsCollected}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                      Coins Collected
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </Paper>
          )}
        </Box>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          MATCHMAKING QUEUE SEARCHING VIEW
      ═══════════════════════════════════════════════════════════════ */}
      {viewState === "MATCHMAKING" && (
        <Paper
          elevation={0}
          sx={{
            maxWidth: 600,
            mx: "auto",
            my: 6,
            p: 5,
            borderRadius: "32px",
            background: "linear-gradient(145deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.98))",
            border: "1px solid rgba(56, 189, 248, 0.4)",
            textAlign: "center",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.6), 0 0 40px rgba(56, 189, 248, 0.2)",
          }}
        >
          <Box sx={{ position: "relative", width: 100, height: 100, mx: "auto", mb: 3 }}>
            <CircularProgress size={100} thickness={3} sx={{ color: "#38bdf8" }} />
            <Box
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                bottom: 0,
                right: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "36px",
              }}
            >
              🏎️
            </Box>
          </Box>

          <Typography variant="h5" sx={{ fontWeight: 900, color: "#fff", mb: 1 }}>
            Searching for Opponents...
          </Typography>
          <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 3 }}>
            Matching with active racers ({isRankedMode ? "Ranked Elo" : "Casual"}).
          </Typography>

          <Chip
            size="medium"
            label={`Racers Found: ${queueCount} / 8`}
            sx={{
              background: "rgba(56, 189, 248, 0.15)",
              color: "#38bdf8",
              fontWeight: 800,
              fontSize: "14px",
              py: 2,
              px: 1,
              mb: 4,
            }}
          />

          <Button
            variant="outlined"
            onClick={handleCancelMatchmaking}
            sx={{
              borderRadius: "16px",
              fontWeight: 800,
              px: 4,
              py: 1.2,
              color: "rgba(255,255,255,0.7)",
              borderColor: "rgba(255,255,255,0.2)",
            }}
          >
            Cancel Matchmaking
          </Button>
        </Paper>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          PRIVATE ROOM LOBBY VIEW
      ═══════════════════════════════════════════════════════════════ */}
      {viewState === "PRIVATE_ROOM" && roomState && (
        <Paper
          elevation={0}
          sx={{
            maxWidth: 800,
            mx: "auto",
            p: 4,
            borderRadius: "32px",
            background: "rgba(15, 23, 42, 0.95)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
          }}
        >
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 900, color: "#fff" }}>
                🏁 Race Lobby ({roomState.players?.length || 1} / 8)
              </Typography>
              <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                Circuit: {TRACKS[roomState.trackId]?.name || "City Rush"} • 3 Laps
              </Typography>
            </Box>

            {/* Room Code Badge with Copy */}
            <Stack direction="row" spacing={1} alignItems="center">
              <Paper
                elevation={0}
                sx={{
                  px: 2.5,
                  py: 1,
                  borderRadius: "16px",
                  background: "rgba(56, 189, 248, 0.15)",
                  border: "1px solid rgba(56, 189, 248, 0.4)",
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)", fontWeight: 700 }}>
                  CODE:
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: 2, color: "#38bdf8" }}>
                  {roomState.shortCode}
                </Typography>
                <IconButton size="small" onClick={handleCopyCode} sx={{ color: "#38bdf8" }}>
                  <ContentCopyIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Paper>
            </Stack>
          </Stack>

          {/* Players Grid in Lobby */}
          <Grid container spacing={2} sx={{ mb: 4 }}>
            {roomState.players?.map((p, idx) => (
              <Grid item xs={12} sm={6} key={p.id}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: "16px",
                    background: p.id === socketId ? "rgba(56, 189, 248, 0.15)" : "rgba(30, 41, 59, 0.7)",
                    border: `1px solid ${p.id === socketId ? "#38bdf8" : "rgba(255,255,255,0.08)"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box sx={{ fontSize: "24px" }}>
                      {CAR_ARCHETYPES[p.selectedCar]?.icon || "🏎️"}
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 800, color: "#fff", fontSize: "14px" }}>
                        {p.name} {p.id === socketId && "(You)"}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                        {p.isHost ? "👑 Host" : `Slot #${idx + 1}`}
                      </Typography>
                    </Box>
                  </Stack>
                  <Chip
                    size="small"
                    label={p.ready ? "READY" : "NOT READY"}
                    sx={{
                      background: p.ready ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.2)",
                      color: p.ready ? "#10b981" : "#ef4444",
                      fontWeight: 800,
                      fontSize: "11px",
                    }}
                  />
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Action Buttons */}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <Button
              variant="outlined"
              onClick={handleLeaveRoom}
              sx={{ borderRadius: "14px", py: 1.2, fontWeight: 800, color: "#ef4444", borderColor: "rgba(239, 68, 68, 0.4)" }}
            >
              Leave Room
            </Button>
            <Button
              variant="contained"
              onClick={handleToggleReady}
              sx={{
                flex: 1,
                borderRadius: "14px",
                py: 1.2,
                fontWeight: 900,
                background: "linear-gradient(135deg, #0284c7, #38bdf8)",
              }}
            >
              Toggle Ready
            </Button>
            {roomState.hostId === socketId && (
              <Button
                variant="contained"
                disabled={roomState.players?.length < 2}
                onClick={handleHostStartRace}
                sx={{
                  flex: 1,
                  borderRadius: "14px",
                  py: 1.2,
                  fontWeight: 900,
                  background: "linear-gradient(135deg, #10b981, #059669)",
                }}
              >
                Start Race ({roomState.players?.length || 1} / 8)
              </Button>
            )}
          </Stack>
        </Paper>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          ACTIVE RACE VIEW WITH PHASER CANVAS & IN-GAME HUD
      ═══════════════════════════════════════════════════════════════ */}
      {(viewState === "RACING" || viewState === "COUNTDOWN" || viewState === "SOLO") && (
        <Box
          sx={{
            position: "relative",
            width: "100%",
            height: { xs: "75vh", sm: "82vh" },
            borderRadius: "24px",
            overflow: "hidden",
            background: "#090d16",
            border: "1px solid rgba(56, 189, 248, 0.4)",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.8), 0 0 30px rgba(56, 189, 248, 0.2)",
          }}
        >
          {/* Phaser Canvas Mount */}
          <Box
            ref={gameContainerRef}
            sx={{
              width: "100%",
              height: "100%",
              background: "#090d16",
              "& canvas": {
                width: "100% !important",
                height: "100% !important",
                display: "block",
              },
            }}
          />

          {/* 3..2..1 Countdown Overlay */}
          {countdownVal !== null && (
            <Box
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "rgba(0, 0, 0, 0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 20,
              }}
            >
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: "90px", sm: "140px" },
                  fontWeight: 900,
                  color: countdownVal === 0 ? "#10b981" : "#facc15",
                  textShadow: "0 0 40px rgba(0,0,0,0.8), 0 0 30px currentColor",
                }}
              >
                {countdownVal === 0 ? "GO!" : countdownVal}
              </Typography>
            </Box>
          )}

          {/* IN-GAME TOP HUD BAR */}
          <Box
            sx={{
              position: "absolute",
              top: 14,
              left: 14,
              right: 14,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              zIndex: 10,
              pointerEvents: "none",
            }}
          >
            {/* Left side: Position Rank & Exit Button */}
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Paper
                elevation={0}
                sx={{
                  px: 2,
                  py: 0.8,
                  borderRadius: "14px",
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid rgba(56, 189, 248, 0.4)",
                  backdropFilter: "blur(10px)",
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Typography sx={{ fontSize: "18px" }}>
                  {hudData.rank === 1 ? "🥇" : hudData.rank === 2 ? "🥈" : hudData.rank === 3 ? "🥉" : "🏎️"}
                </Typography>
                <Typography sx={{ fontWeight: 900, color: "#fff", fontSize: "16px" }}>
                  {viewState === "SOLO" ? "TEST DRIVE" : `POS ${hudData.rank}`}
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                onClick={handleLeaveRoom}
                sx={{
                  px: 1.5,
                  py: 0.8,
                  borderRadius: "14px",
                  background: "rgba(239, 68, 68, 0.8)",
                  border: "1px solid rgba(239, 68, 68, 0.4)",
                  backdropFilter: "blur(10px)",
                  cursor: "pointer",
                  pointerEvents: "auto",
                  "&:hover": { background: "rgba(239, 68, 68, 1)" },
                }}
              >
                <Typography sx={{ fontWeight: 800, color: "#fff", fontSize: "12px" }}>
                  ✕ Exit
                </Typography>
              </Paper>
            </Stack>

            {/* Lap Counter */}
            <Paper
              elevation={0}
              sx={{
                px: 2.5,
                py: 0.8,
                borderRadius: "14px",
                background: "rgba(15, 23, 42, 0.85)",
                border: "1px solid rgba(250, 204, 21, 0.4)",
                backdropFilter: "blur(10px)",
              }}
            >
              <Typography sx={{ fontWeight: 900, color: "#facc15", fontSize: "16px", letterSpacing: 1 }}>
                LAP {Math.min(hudData.totalLaps, hudData.lap)} / {hudData.totalLaps}
              </Typography>
            </Paper>

            {/* Coins */}
            <Paper
              elevation={0}
              sx={{
                px: 2,
                py: 0.8,
                borderRadius: "14px",
                background: "rgba(15, 23, 42, 0.85)",
                border: "1px solid rgba(250, 204, 21, 0.4)",
                backdropFilter: "blur(10px)",
              }}
            >
              <Typography sx={{ fontWeight: 900, color: "#facc15", fontSize: "15px" }}>
                🪙 +{hudData.coins * 10}
              </Typography>
            </Paper>
          </Box>

          {/* BOTTOM LEFT: SPEEDOMETER & NITRO GAUGE */}
          <Box
            sx={{
              position: "absolute",
              bottom: 16,
              left: 16,
              zIndex: 10,
              pointerEvents: "none",
            }}
          >
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: "20px",
                background: "rgba(15, 23, 42, 0.85)",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                backdropFilter: "blur(10px)",
                minWidth: 160,
              }}
            >
              <Stack direction="row" alignItems="baseline" spacing={0.5}>
                <Typography variant="h4" sx={{ fontWeight: 900, color: "#fff", lineHeight: 1 }}>
                  {Math.abs(hudData.speed)}
                </Typography>
                <Typography variant="caption" sx={{ color: "#38bdf8", fontWeight: 800 }}>
                  KM/H
                </Typography>
              </Stack>

              {/* Nitro Bar */}
              <Typography variant="caption" sx={{ display: "block", color: "rgba(255,255,255,0.7)", fontWeight: 700, mt: 1 }}>
                NITRO [SPACE]
              </Typography>
              <LinearProgress
                variant="determinate"
                value={hudData.nitro}
                sx={{
                  height: 10,
                  borderRadius: 5,
                  mt: 0.5,
                  background: "rgba(255,255,255,0.1)",
                  "& .MuiLinearProgress-bar": {
                    background: "linear-gradient(90deg, #0284c7, #38bdf8, #f43f5e)",
                  },
                }}
              />
            </Paper>
          </Box>

          {/* ACTIVE POWER-UP SLOT */}
          {hudData.activePowerUp && (
            <Box
              sx={{
                position: "absolute",
                top: 70,
                right: 16,
                zIndex: 12,
              }}
            >
              <Button
                variant="contained"
                onClick={handleUsePowerUp}
                sx={{
                  borderRadius: "18px",
                  p: 2,
                  minWidth: 80,
                  background: "linear-gradient(135deg, #7c3aed, #a855f7)",
                  boxShadow: "0 0 25px rgba(168, 85, 247, 0.6)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <Typography sx={{ fontSize: "28px" }}>
                  {hudData.activePowerUp === "turbo"
                    ? "⚡"
                    : hudData.activePowerUp === "shield"
                    ? "🛡️"
                    : hudData.activePowerUp === "magnet"
                    ? "🧲"
                    : "🚀"}
                </Typography>
                <Typography sx={{ fontWeight: 900, fontSize: "11px", color: "#fff" }}>
                  TAP TO USE
                </Typography>
              </Button>
            </Box>
          )}

          {/* MOBILE ON-SCREEN CONTROLS */}
          <Box
            sx={{
              display: { xs: "flex", md: "none" },
              position: "absolute",
              bottom: 16,
              left: 16,
              right: 16,
              justifyContent: "space-between",
              alignItems: "flex-end",
              zIndex: 15,
              pointerEvents: "none",
            }}
          >
            {/* Steering Left & Right */}
            <Stack direction="row" spacing={1.5} sx={{ pointerEvents: "auto" }}>
              <Button
                variant="contained"
                onTouchStart={() => handleMobileTouch("steerLeft", true)}
                onTouchEnd={() => handleMobileTouch("steerLeft", false)}
                onMouseDown={() => handleMobileTouch("steerLeft", true)}
                onMouseUp={() => handleMobileTouch("steerLeft", false)}
                sx={{
                  width: 64,
                  height: 64,
                  minWidth: 0,
                  borderRadius: "20px",
                  background: "rgba(30, 41, 59, 0.85)",
                  border: "2px solid rgba(56, 189, 248, 0.5)",
                  fontSize: "24px",
                }}
              >
                ◀
              </Button>
              <Button
                variant="contained"
                onTouchStart={() => handleMobileTouch("steerRight", true)}
                onTouchEnd={() => handleMobileTouch("steerRight", false)}
                onMouseDown={() => handleMobileTouch("steerRight", true)}
                onMouseUp={() => handleMobileTouch("steerRight", false)}
                sx={{
                  width: 64,
                  height: 64,
                  minWidth: 0,
                  borderRadius: "20px",
                  background: "rgba(30, 41, 59, 0.85)",
                  border: "2px solid rgba(56, 189, 248, 0.5)",
                  fontSize: "24px",
                }}
              >
                ▶
              </Button>
            </Stack>

            {/* Drift & Nitro Actions */}
            <Stack direction="row" spacing={1.5} sx={{ pointerEvents: "auto" }}>
              <Button
                variant="contained"
                onTouchStart={() => handleMobileTouch("drift", true)}
                onTouchEnd={() => handleMobileTouch("drift", false)}
                onMouseDown={() => handleMobileTouch("drift", true)}
                onMouseUp={() => handleMobileTouch("drift", false)}
                sx={{
                  width: 64,
                  height: 64,
                  minWidth: 0,
                  borderRadius: "20px",
                  background: "linear-gradient(135deg, #f59e0b, #d97706)",
                  fontWeight: 900,
                  fontSize: "12px",
                }}
              >
                DRIFT
              </Button>
              <Button
                variant="contained"
                onTouchStart={() => handleMobileTouch("nitro", true)}
                onTouchEnd={() => handleMobileTouch("nitro", false)}
                onMouseDown={() => handleMobileTouch("nitro", true)}
                onMouseUp={() => handleMobileTouch("nitro", false)}
                sx={{
                  width: 68,
                  height: 68,
                  minWidth: 0,
                  borderRadius: "22px",
                  background: "linear-gradient(135deg, #0284c7, #38bdf8)",
                  fontWeight: 900,
                  fontSize: "13px",
                  boxShadow: "0 0 20px rgba(56, 189, 248, 0.6)",
                }}
              >
                NITRO
              </Button>
            </Stack>
          </Box>
        </Box>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          POST-RACE RESULTS SCREEN
      ═══════════════════════════════════════════════════════════════ */}
      {viewState === "RESULTS" && raceResults && (
        <Paper
          elevation={0}
          sx={{
            maxWidth: 720,
            mx: "auto",
            p: 4,
            borderRadius: "32px",
            background: "linear-gradient(145deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.98))",
            border: "1px solid rgba(56, 189, 248, 0.4)",
            textAlign: "center",
          }}
        >
          <Typography variant="h4" sx={{ fontWeight: 900, color: "#fff", mb: 1 }}>
            🏁 Race Complete!
          </Typography>
          <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 4 }}>
            Official circuit finish standings and reward distribution
          </Typography>

          {/* Results Table */}
          <Stack spacing={1.5} sx={{ mb: 4 }}>
            {raceResults.results?.map((res) => (
              <Paper
                key={res.id}
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: "16px",
                  background: res.id === socketId ? "rgba(56, 189, 248, 0.2)" : "rgba(30, 41, 59, 0.6)",
                  border: `1px solid ${res.id === socketId ? "#38bdf8" : "rgba(255,255,255,0.08)"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Stack direction="row" spacing={2} alignItems="center">
                  <Typography sx={{ fontWeight: 900, fontSize: "18px", width: 28 }}>
                    {res.rank === 1 ? "🥇" : res.rank === 2 ? "🥈" : res.rank === 3 ? "🥉" : `#${res.rank}`}
                  </Typography>
                  <Typography sx={{ fontWeight: 800, color: "#fff", fontSize: "15px" }}>
                    {res.name} {res.id === socketId && "(You)"}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={2} alignItems="center">
                  <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                    {res.finishTime !== "DNF" ? `${res.finishTime}s` : "DNF"}
                  </Typography>
                  <Chip
                    size="small"
                    label={`+${res.xpEarned} XP`}
                    sx={{ background: "rgba(56, 189, 248, 0.2)", color: "#38bdf8", fontWeight: 800 }}
                  />
                  <Chip
                    size="small"
                    label={`+${res.coinsEarned} 🪙`}
                    sx={{ background: "rgba(250, 204, 21, 0.2)", color: "#facc15", fontWeight: 800 }}
                  />
                  <Typography
                    sx={{
                      fontWeight: 800,
                      color: res.ratingChange >= 0 ? "#10b981" : "#ef4444",
                      fontSize: "13px",
                      width: 50,
                      textAlign: "right",
                    }}
                  >
                    {res.ratingChange >= 0 ? `+${res.ratingChange}` : res.ratingChange}
                  </Typography>
                </Stack>
              </Paper>
            ))}
          </Stack>

          {/* Action Buttons */}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="center">
            <Button
              variant="contained"
              startIcon={<ReplayIcon />}
              onClick={() => {
                destroyPhaserGame();
                handleStartQuickRace(isRankedMode);
              }}
              sx={{
                borderRadius: "16px",
                fontWeight: 900,
                px: 4,
                py: 1.3,
                background: "linear-gradient(135deg, #0284c7, #38bdf8)",
              }}
            >
              Play Again
            </Button>
            <Button
              variant="outlined"
              onClick={() => {
                destroyPhaserGame();
                setViewState("LOBBY");
                setActiveTab("GARAGE");
              }}
              sx={{
                borderRadius: "16px",
                fontWeight: 800,
                px: 4,
                py: 1.3,
                color: "#38bdf8",
                borderColor: "rgba(56, 189, 248, 0.4)",
              }}
            >
              Go to Garage
            </Button>
            <Button
              variant="text"
              onClick={() => {
                destroyPhaserGame();
                navigate("/game");
              }}
              sx={{ borderRadius: "16px", fontWeight: 700, px: 3, color: "rgba(255,255,255,0.7)" }}
            >
              Back to Arcade Hub
            </Button>
          </Stack>
        </Paper>
      )}

      {/* ── Dialog: Join with Code ── */}
      <Dialog
        open={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
        PaperProps={{
          sx: {
            borderRadius: "24px",
            background: "#0f172a",
            border: "1px solid rgba(56, 189, 248, 0.4)",
            p: 2,
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 900, color: "#fff" }}>
          🔑 Join Private Race Room
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 2 }}>
            Enter the 6-character room code shared by the host:
          </Typography>
          <TextField
            fullWidth
            autoFocus
            placeholder="e.g. ABC123"
            value={roomCodeInput}
            onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
            sx={{
              "& .MuiOutlinedInput-root": {
                color: "#fff",
                borderRadius: "14px",
                background: "rgba(30, 41, 59, 0.8)",
                "& fieldset": { borderColor: "rgba(56, 189, 248, 0.4)" },
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setJoinModalOpen(false)} sx={{ color: "rgba(255,255,255,0.6)" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleJoinPrivateRace}
            disabled={!roomCodeInput.trim()}
            sx={{
              borderRadius: "12px",
              fontWeight: 800,
              background: "linear-gradient(135deg, #0284c7, #38bdf8)",
            }}
          >
            Join Race
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
