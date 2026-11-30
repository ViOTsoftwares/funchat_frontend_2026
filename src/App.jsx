import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  useLocation,
  useNavigate,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import {
  Box,
  Button,
  CircularProgress,
  Container,
  CssBaseline,
  IconButton,
  Paper,
  Stack,
  Typography,
  ThemeProvider,
} from "@mui/material";
import { theme } from "./theme.js";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import SEO from "./components/SEO.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import VideoPage from "./pages/VideoPage.jsx";
import CommunityPage from "./pages/CommunityPage.jsx";
import CoinRushPage from "./pages/CoinRushPage.jsx";
import GamePage from "./pages/GamePage.jsx";
import CMSPage from "./pages/CMSPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import ComingSoonPage from "./pages/ComingSoonPage.jsx";
import MaintenancePage from "./pages/MaintenancePage.jsx";
import LoginModal from "./components/Auth/LoginModal.jsx";
import ProtectedRoute from "./components/Auth/ProtectedRoute.jsx";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { toastMessage } from "./lib/toast.message.js";

import { useSocket } from "./hooks/useSocket.js";
import { useWebRTC } from "./hooks/useWebRTC.js";
import { useFeatureControl } from "./hooks/useFeatureControl.js";
import {
  addMessage,
  clearConversationId,
  resetMessages,
  setConversationId,
  setIsSearching,
  setMessages,
  setMode,
  setPartnerId,
  setPartnerName,
  updateMessage,
} from "./store/chatSlice.js";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { ENV } from "./config/env.js";
import "./styles/app.css";

export default function App() {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingSentRef = useRef(false);
  const dispatch = useDispatch();
  const mode = useSelector((state) => state.chat.mode);
  const partnerId = useSelector((state) => state.chat.partnerId);
  const messages = useSelector((state) => state.chat.messages);
  const isSearching = useSelector((state) => state.chat.isSearching);
  const conversationId = useSelector((state) => state.chat.conversationId);
  const partnerName = useSelector((state) => state.chat.partnerName);

  const { socketRef, status, socketId } = useSocket();
  const { featureControl } = useFeatureControl(socketRef);
  const {
    pcRef,
    ensureLocalStream,
    ensurePeerConnection,
    handleOffer,
    handleAnswer,
    addOrQueueIceCandidate,
    cleanupPeer,
    stopLocalVideo,
    isMuted,
    isVideoOff,
    toggleMute,
    toggleVideo,
    localStream,
    remoteStream,
  } = useWebRTC(socketRef);

  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isChatOrVideoOrCommunity =
    location.pathname === "/chat" ||
    location.pathname === "/video" ||
    location.pathname.startsWith("/community");

  const isCurrentFeatureLive = (() => {
    if (location.pathname === "/chat") return (featureControl.chat ?? "live") === "live";
    if (location.pathname === "/video") return (featureControl.video ?? "live") === "live";
    if (location.pathname.startsWith("/community")) return (featureControl.community ?? "live") === "live";
    return false;
  })();

  const isFullscreenChat = isChatOrVideoOrCommunity && isCurrentFeatureLive;
  const isFullscreenChatRef = useRef(isFullscreenChat);

  useEffect(() => {
    isFullscreenChatRef.current = isFullscreenChat;
  }, [isFullscreenChat]);

  useEffect(() => {
    // ── Visual Viewport / Keyboard tracking ──────────────────────────────────
    // On Android Chrome & iOS Safari the keyboard OVERLAPS the page when the
    // layout is position:fixed. We measure the real visible height every time
    // the visual viewport changes (keyboard open/close) and expose two CSS vars:
    //   --visual-vh        → the visible height in px
    //   --keyboard-offset  → how many px the keyboard is covering from the bottom
    // The fixed app shell reads both to stay exactly above the keyboard.
    const update = () => {
      const vv = window.visualViewport;
      if (!vv) return;

      const vh = vv.height;
      const offsetTop = vv.offsetTop;
      // Keyboard height = total screen height minus visible area minus any top offset
      const keyboardHeight = Math.max(0, window.innerHeight - vh - offsetTop);

      document.documentElement.style.setProperty("--visual-vh", `${vh}px`);
      document.documentElement.style.setProperty("--keyboard-offset", `${keyboardHeight}px`);
      document.documentElement.style.setProperty("--visual-viewport-offset-y", `${offsetTop}px`);

      // Only reset scroll on fixed fullscreen chat/video shells to keep fixed layout anchored above keyboard
      if (isFullscreenChatRef.current) {
        window.scrollTo(0, 0);
        document.body.scrollTop = 0;
        document.documentElement.scrollTop = 0;
      }
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", update);
      window.visualViewport.addEventListener("scroll", update);
      update();
      return () => {
        window.visualViewport.removeEventListener("resize", update);
        window.visualViewport.removeEventListener("scroll", update);
      };
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (isFullscreenChat) {
        if (window.scrollY !== 0 || window.scrollX !== 0) {
          window.scrollTo(0, 0);
        }
      }
    };

    const handleFocusIn = (e) => {
      if (!isFullscreenChat) return;
      const tag = e.target?.tagName;
      const isEditable = e.target?.getAttribute("contenteditable") === "true";
      if (tag === "INPUT" || tag === "TEXTAREA" || isEditable) {
        requestAnimationFrame(() => {
          window.scrollTo(0, 0);
          document.body.scrollTop = 0;
          document.documentElement.scrollTop = 0;
        });
      }
    };

    if (isFullscreenChat) {
      document.documentElement.classList.add("fullscreen-lock");
      document.body.classList.add("fullscreen-lock");
      window.addEventListener("scroll", handleScroll, { passive: true });
      document.addEventListener("focusin", handleFocusIn, { passive: true });
    } else {
      document.documentElement.classList.remove("fullscreen-lock");
      document.body.classList.remove("fullscreen-lock");
    }
    return () => {
      document.documentElement.classList.remove("fullscreen-lock");
      document.body.classList.remove("fullscreen-lock");
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [isFullscreenChat]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    // ── Restore session state after a page refresh ONLY if on /chat or /video ──
    const isChatRoute = location.pathname === "/chat" || location.pathname === "/video";
    const storedConversationId = localStorage.getItem("funchat_conversation");
    const storedPartnerId      = localStorage.getItem("funchat_partner_id");
    const storedPartnerName    = localStorage.getItem("funchat_partner_name");
    const storedMode           = localStorage.getItem("funchat_mode");

    if (isChatRoute) {
      if (storedConversationId && !conversationId) {
        dispatch(setConversationId(storedConversationId));
      }
      if (storedPartnerId && !partnerId) {
        dispatch(setPartnerId(storedPartnerId));
        dispatch(setIsSearching(false));
      }
      if (storedPartnerName && !partnerName) {
        dispatch(setPartnerName(storedPartnerName));
      }
      if (storedMode && storedMode !== mode) {
        dispatch(setMode(storedMode));
      }
    }

    const onConnect = () => {
      const cid = localStorage.getItem("funchat_conversation");
      if (cid) {
        const myName = localStorage.getItem("funchat_profile_name") || "Stranger";
        socket.emit("resume", { conversationId: cid, name: myName });
      }
    };

    const onMatched = async ({ partnerId: pid, mode: matchedMode, conversationId: cid, partnerName: pName }) => {
      dispatch(setPartnerId(pid));
      dispatch(setIsSearching(false));
      const resolvedPartnerName = pName || "Partner";
      dispatch(setPartnerName(resolvedPartnerName));
      localStorage.setItem("funchat_partner_name", resolvedPartnerName);

      if (cid) {
        dispatch(setConversationId(cid));
        localStorage.setItem("funchat_conversation", cid);
      }
      // Persist so we can restore after refresh
      if (pid) localStorage.setItem("funchat_partner_id", pid);
      if (matchedMode) localStorage.setItem("funchat_mode", matchedMode);
      if (matchedMode === "video") {
        await ensureLocalStream(localVideoRef);
        await ensurePeerConnection(localVideoRef, remoteVideoRef);
        const isOfferer = socket.id < pid;
        if (isOfferer) {
          const offer = await pcRef.current.createOffer();
          await pcRef.current.setLocalDescription(offer);
          socket.emit("offer", { sdp: offer });
        }
      }
    };

    const onMessage = ({ id, text, emojiUrl, parts, from, senderName, replyTo, isEdited, createdAt }) => {
      let normalizedParts = parts;
      if (!Array.isArray(parts) || parts.length === 0) {
        if (emojiUrl) {
          normalizedParts = [{ type: "emoji", url: emojiUrl }];
        } else {
          normalizedParts = [{ type: "text", text: text || "" }];
        }
      }
      // Treat any server-generated "from" that isn't the local user as a partner message
      const localUserId = localStorage.getItem("funchat_user_id");
      const resolvedFrom =
        !from || from === localUserId
          ? "me"
          : from === "system"
          ? "partner"   // backend auto-message → show on left
          : "partner";
      dispatch(
        addMessage({
          id: id || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          from: resolvedFrom,
          senderName: senderName || "",
          text: text || "",
          parts: normalizedParts,
          replyTo: replyTo || null,
          isEdited: Boolean(isEdited),
          createdAt: createdAt || new Date().toISOString(),
        })
      );
      if (from && from !== socket.id && from !== localUserId) {
        setIsPartnerTyping(false);
      }
    };

    const onHistory = ({ messages: history = [] }) => {
      const localUserId = localStorage.getItem("funchat_user_id");
      const mapped = history.map((m, idx) => {
        // Determine if the stored message belongs to the current user
        const rawFrom = m.userId || m.from;
        let resolvedFrom;
        if (!rawFrom || rawFrom === "system") {
          // Unknown sender → show as partner message (left side)
          resolvedFrom = "partner";
        } else if (rawFrom === localUserId) {
          resolvedFrom = "me";
        } else {
          resolvedFrom = "partner"; // partner's ID/socket id → left side
        }
        return {
          id: m.id || `hist_${idx}`,
          from: resolvedFrom,
          senderName: m.senderName || "",
          text: m.text || "",
          parts:
            Array.isArray(m.parts) && m.parts.length > 0
              ? m.parts
              : m.emojiUrl
                ? [{ type: "emoji", url: m.emojiUrl }]
                : [{ type: "text", text: m.text || "" }],
          replyTo: m.replyTo || null,
          isEdited: Boolean(m.isEdited),
          editedAt: m.editedAt || null,
          createdAt: m.createdAt || null,
        };
      });
      dispatch(setMessages(mapped));
    };

    const onMessageEdited = ({ messageId, text, parts, isEdited, editedAt }) => {
      if (!messageId) return;
      dispatch(updateMessage({ messageId, text, parts, isEdited, editedAt }));
    };

    const onPartnerLeft = () => {
      dispatch(setPartnerId(""));
      dispatch(setPartnerName(""));
      dispatch(setIsSearching(false));
      setIsPartnerTyping(false);
      setReplyingTo(null);
      setEditingMessage(null);
      cleanupPeer(remoteVideoRef);
      // Partner disconnected — clear persisted session
      localStorage.removeItem("funchat_partner_id");
      localStorage.removeItem("funchat_partner_name");
      localStorage.removeItem("funchat_mode");
      localStorage.removeItem("funchat_conversation");
    };

    const onConversationCleared = () => {
      dispatch(resetMessages());
      dispatch(setPartnerId(""));
      dispatch(setPartnerName(""));
      dispatch(setIsSearching(false));
      setIsPartnerTyping(false);
      setReplyingTo(null);
      setEditingMessage(null);
      dispatch(clearConversationId());
      localStorage.removeItem("funchat_conversation");
      localStorage.removeItem("funchat_partner_name");
      localStorage.removeItem("funchat_partner_id");
      localStorage.removeItem("funchat_mode");
      cleanupPeer(remoteVideoRef);
    };

    const onOffer = async ({ sdp }) => {
      const answer = await handleOffer(sdp, localVideoRef, remoteVideoRef);
      socket.emit("answer", { sdp: answer });
    };

    const onAnswer = async ({ sdp }) => {
      await handleAnswer(sdp);
    };

    const onIce = async ({ candidate }) => {
      await addOrQueueIceCandidate(candidate);
    };

    const onPartnerNameChanged = ({ name }) => {
      const resolvedName = name || "Partner";
      dispatch(setPartnerName(resolvedName));
      localStorage.setItem("funchat_partner_name", resolvedName);
    };

    socket.on("connect", onConnect);
    socket.on("matched", onMatched);
    socket.on("message", onMessage);
    socket.on("message_edited", onMessageEdited);
    socket.on("history", onHistory);
    socket.on("partner_left", onPartnerLeft);
    socket.on("conversation_cleared", onConversationCleared);
    socket.on("offer", onOffer);
    socket.on("answer", onAnswer);
    socket.on("ice-candidate", onIce);
    socket.on("partner_name_changed", onPartnerNameChanged);
    socket.on("typing", ({ isTyping }) => {
      setIsPartnerTyping(Boolean(isTyping));
    });

    return () => {
      socket.off("connect", onConnect);
      socket.off("matched", onMatched);
      socket.off("message", onMessage);
      socket.off("message_edited", onMessageEdited);
      socket.off("history", onHistory);
      socket.off("partner_left", onPartnerLeft);
      socket.off("conversation_cleared", onConversationCleared);
      socket.off("offer", onOffer);
      socket.off("answer", onAnswer);
      socket.off("ice-candidate", onIce);
      socket.off("partner_name_changed", onPartnerNameChanged);
      socket.off("typing");
    };
  }, [socketRef, ensureLocalStream, ensurePeerConnection, handleOffer, handleAnswer, addOrQueueIceCandidate, cleanupPeer, pcRef]);

  useEffect(() => {
    const handleNameChange = () => {
      const newName = localStorage.getItem("funchat_profile_name") || "Stranger";
      if (socketRef.current) {
        socketRef.current.emit("update_name", { name: newName });
      }
    };
    window.addEventListener("profileNameChanged", handleNameChange);
    return () => window.removeEventListener("profileNameChanged", handleNameChange);
  }, [socketRef]);

  function getRouteMode() {
    return location.pathname === "/video" ? "video" : "chat";
  }

  function normalizeMode(arg) {
    return typeof arg === "string" ? arg : getRouteMode();
  }

  function handleJoin(nextMode = mode) {
    if (!socketRef.current) return;
    const resolvedMode = normalizeMode(nextMode);

    // Check if user has created/saved a username handle
    const mySavedName =
      localStorage.getItem("funchat_saved_username") ||
      localStorage.getItem("funchat_profile_name");
    if (!mySavedName || mySavedName === "Stranger") {
      toastMessage("Please choose a handle first to start chatting!", "warning");
      localStorage.removeItem("funchat_profile_popup_seen");
      window.dispatchEvent(new Event("openProfileWelcomeModal"));
      navigate("/");
      return;
    }
    
    // If the feature is not live (coming_soon or maintenance), do not attempt matchmaking
    if (featureControl[resolvedMode] && featureControl[resolvedMode] !== "live") {
      return;
    }

    if (resolvedMode !== mode) {
      dispatch(setMode(resolvedMode));
    }
    dispatch(resetMessages());
    dispatch(setPartnerId(""));
    dispatch(setPartnerName(""));
    dispatch(setIsSearching(true));
    dispatch(clearConversationId());
    // Starting a fresh session — clear all persisted session data
    localStorage.removeItem("funchat_conversation");
    localStorage.removeItem("funchat_partner_id");
    localStorage.removeItem("funchat_partner_name");
    localStorage.removeItem("funchat_mode");
    if (resolvedMode === "video") {
      ensureLocalStream(localVideoRef).catch((err) =>
        console.error("Error ensuring local stream:", err)
      );
    }
    const myName = mySavedName || "Stranger";
    
    const emitJoin = () => {
      if (socketRef.current) {
        socketRef.current.emit("join", { mode: resolvedMode, name: myName }, (ack) => {
          console.log("[join ack]", ack);
        });
      }
    };

    if (socketRef.current.connected) {
      emitJoin();
    } else {
      socketRef.current.connect();
      socketRef.current.once("connect", emitJoin);
    }
  }

  function handleLandingStart(selectedMode) {
    const mySavedName =
      localStorage.getItem("funchat_saved_username") ||
      localStorage.getItem("funchat_profile_name");
    if (!mySavedName || mySavedName === "Stranger") {
      toastMessage("Please choose a handle first to start chatting!", "warning");
      localStorage.removeItem("funchat_profile_popup_seen");
      window.dispatchEvent(new Event("openProfileWelcomeModal"));
      return;
    }
    dispatch(setMode(selectedMode));
    navigate(`/${selectedMode}`);
    if (featureControl[selectedMode] === "live") {
      handleJoin(selectedMode);
    }
  }

  function getComposerParts() {
    const container = inputRef.current;
    if (!container) return [];
    const parts = [];
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent) {
          parts.push({ type: "text", text: node.textContent });
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node;
      if (el.tagName === "IMG" && el.dataset.emojiUrl) {
        parts.push({ type: "emoji", url: el.dataset.emojiUrl });
        return;
      }
      if (el.tagName === "BR") {
        parts.push({ type: "text", text: "\n" });
        return;
      }
      const isBlock = ["DIV", "P"].includes(el.tagName);
      el.childNodes.forEach((child) => walk(child));
      if (isBlock) {
        parts.push({ type: "text", text: "\n" });
      }
    };

    container.childNodes.forEach((node) => walk(node));

    const merged = [];
    parts.forEach((part) => {
      if (part.type === "text") {
        if (!part.text) return;
        const last = merged[merged.length - 1];
        if (last?.type === "text") {
          last.text += part.text;
        } else {
          merged.push({ ...part });
        }
        return;
      }
      merged.push(part);
    });
    return merged;
  }

  function clearComposer() {
    if (inputRef.current) {
      inputRef.current.innerHTML = "";
    }
  }

  function emitTyping(isTyping) {
    if (!socketRef.current || !isMatched) return;
    if (lastTypingSentRef.current === isTyping) return;
    socketRef.current.emit("typing", { isTyping });
    lastTypingSentRef.current = isTyping;
  }

  function scheduleTypingStop() {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      emitTyping(false);
    }, 1200);
  }

  function handleComposerInput() {
    emitTyping(true);
    scheduleTypingStop();
  }

  function handleSend() {
    let parts = getComposerParts();
    const hasEmoji = parts.some((part) => part.type === "emoji");
    let textContent = parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("");

    const trimmedText = textContent.trim();
    if (!hasEmoji && trimmedText === "") return;

    if (parts.length) {
      parts = parts.map((part) =>
        part.type === "text" ? { ...part, text: part.text.replace(/\s+/g, " ") } : part
      );
      let start = 0;
      let end = parts.length - 1;
      while (start <= end && parts[start].type === "text" && parts[start].text.trim() === "") {
        start += 1;
      }
      while (end >= start && parts[end].type === "text" && parts[end].text.trim() === "") {
        end -= 1;
      }
      parts = parts.slice(start, end + 1);
      if (parts.length && parts[0].type === "text") {
        parts[0].text = parts[0].text.replace(/^\s+/, "");
      }
      if (parts.length && parts[parts.length - 1].type === "text") {
        parts[parts.length - 1].text = parts[parts.length - 1].text.replace(/\s+$/, "");
      }
    }

    textContent = parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("");

    const firstEmoji = parts.find((part) => part.type === "emoji")?.url;
    const profileName = localStorage.getItem("funchat_profile_name") || "Stranger";

    if (editingMessage) {
      const targetId = editingMessage.id;
      const editedAt = new Date().toISOString();
      dispatch(
        updateMessage({
          messageId: targetId,
          text: textContent,
          parts,
          isEdited: true,
          editedAt,
        })
      );
      socketRef.current.emit("edit_message", {
        messageId: targetId,
        text: textContent,
        parts,
        ...(firstEmoji && textContent.trim() === "" ? { emojiUrl: firstEmoji } : {}),
      });
      setEditingMessage(null);
      emitTyping(false);
      clearComposer();
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 50);
      return;
    }

    const msgId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const replyPayload = replyingTo
      ? {
          id: replyingTo.id || "",
          senderName: replyingTo.senderName || (replyingTo.from === "me" ? profileName : partnerName || "Partner"),
          text:
            replyingTo.text ||
            (Array.isArray(replyingTo.parts)
              ? replyingTo.parts
                  .filter((p) => p.type === "text")
                  .map((p) => p.text)
                  .join("")
              : ""),
        }
      : null;

    const messagePayload = {
      id: msgId,
      parts,
      text: textContent,
      senderName: profileName,
      replyTo: replyPayload,
    };
    if (firstEmoji && textContent.trim() === "") {
      messagePayload.emojiUrl = firstEmoji;
    }
    dispatch(
      addMessage({
        id: msgId,
        from: "me",
        senderName: profileName,
        text: textContent,
        parts,
        replyTo: replyPayload,
        isEdited: false,
        createdAt: new Date().toISOString(),
      })
    );
    socketRef.current.emit("message", messagePayload);
    setReplyingTo(null);
    emitTyping(false);
    clearComposer();

    // Refocus the input box immediately to keep keyboard open on mobile
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 50);
  }

  function handleNext() {
    if (!socketRef.current) return;

    if (!socketRef.current.connected) {
      socketRef.current.connect();
    }

    socketRef.current.emit("next");
    emitTyping(false);
    setReplyingTo(null);
    setEditingMessage(null);
    dispatch(resetMessages());
    dispatch(setPartnerId(""));
    dispatch(setPartnerName(""));
    cleanupPeer(remoteVideoRef);
    dispatch(setIsSearching(true));
    dispatch(clearConversationId());
    
    // Explicit user action — clear all persisted session data
    localStorage.removeItem("funchat_conversation");
    localStorage.removeItem("funchat_partner_id");
    localStorage.removeItem("funchat_partner_name");
    localStorage.removeItem("funchat_mode");
  }

  function handleCloseChat() {
    if (!socketRef.current) return;
    socketRef.current.emit("close_chat");
    emitTyping(false);
    setReplyingTo(null);
    setEditingMessage(null);
    if (mode === "video") {
      stopLocalVideo(localVideoRef, remoteVideoRef);
    } else {
      cleanupPeer(remoteVideoRef);
    }
    dispatch(setPartnerId(""));
    dispatch(setIsSearching(false));
    dispatch(clearConversationId());
    // Explicit user action — clear all persisted session data
    localStorage.removeItem("funchat_conversation");
    localStorage.removeItem("funchat_partner_id");
    localStorage.removeItem("funchat_mode");
    dispatch(addMessage({ from: "system", parts: [{ type: "text", text: "Session ended successfully." }] }));
  }

  function handleReport() {
    const reason = window.prompt("Report reason (optional):") || "";
    if (!partnerId) return;
    socketRef.current.emit("report", { reportedId: partnerId, reason });
  }

  function handleStartReply(msg) {
    setEditingMessage(null);
    const msgText =
      msg.text ||
      (Array.isArray(msg.parts)
        ? msg.parts
            .filter((p) => p.type === "text")
            .map((p) => p.text)
            .join("")
        : "");
    const myName = localStorage.getItem("funchat_profile_name") || "You";
    setReplyingTo({
      id: msg.id || "",
      from: msg.from,
      senderName: msg.from === "me" ? myName : msg.senderName || partnerName || "Partner",
      text: msgText,
    });
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 30);
  }

  function handleCancelReply() {
    setReplyingTo(null);
  }

  function handleStartEdit(msg) {
    setReplyingTo(null);
    const msgText =
      msg.text ||
      (Array.isArray(msg.parts)
        ? msg.parts
            .filter((p) => p.type === "text")
            .map((p) => p.text)
            .join("")
        : "");
    setEditingMessage({
      id: msg.id,
      text: msgText,
    });
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.textContent = msgText;
        inputRef.current.focus();
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(inputRef.current);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }, 30);
  }

  function handleCancelEdit() {
    setEditingMessage(null);
    clearComposer();
  }

  const isMatched = Boolean(partnerId);

  useEffect(() => {
    if (location.pathname === "/chat" && mode !== "chat") {
      dispatch(setMode("chat"));
    }
    if (location.pathname === "/video" && mode !== "video") {
      dispatch(setMode("video"));
    }
  }, [location.pathname, mode]);

  useEffect(() => {
    if (location.pathname === "/") {
      localStorage.removeItem("funchat_conversation");
      localStorage.removeItem("funchat_partner_id");
      localStorage.removeItem("funchat_partner_name");
      localStorage.removeItem("funchat_mode");
      if (partnerId) {
        dispatch(setPartnerId(""));
        dispatch(setPartnerName(""));
        dispatch(clearConversationId());
        dispatch(resetMessages());
      }
      if (isSearching) {
        dispatch(setIsSearching(false));
      }
    }
  }, [location.pathname, partnerId, isSearching, dispatch]);

  useEffect(() => {
    if (!isMatched) {
      setIsPartnerTyping(false);
      emitTyping(false);
    }
  }, [isMatched]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SEO />
      <Box className={`app ${isFullscreenChat ? "app-fullscreen-chat" : ""}`}>
        <ToastContainer position="top-right" autoClose={3500} theme="colored" />
        <Header status={status} featureControl={featureControl} />
        <LoginModal />

        <Container maxWidth="lg" sx={{ pb: 4 }}>
          <Routes>
            <Route
              path="/"
              element={
                <LandingPage
                  status={status}
                  isSearching={isSearching}
                  featureControl={featureControl}
                  onStartChat={() => handleLandingStart("chat")}
                  onStartVideo={() => handleLandingStart("video")}
                />
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  {featureControl.chat === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.chat === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <ChatPage
                      isMatched={isMatched}
                      isSearching={isSearching}
                      messages={messages}
                      isPartnerTyping={isPartnerTyping}
                      onJoin={handleJoin}
                      onNext={handleNext}
                      onClose={handleCloseChat}
                      onReport={handleReport}
                      replyingTo={replyingTo}
                      editingMessage={editingMessage}
                      onStartReply={handleStartReply}
                      onCancelReply={handleCancelReply}
                      onStartEdit={handleStartEdit}
                      onCancelEdit={handleCancelEdit}
                      inputRef={inputRef}
                      onComposerInput={handleComposerInput}
                      onSend={handleSend}
                      backendUrl={ENV.API_URL}
                      socketId={socketId}
                      partnerName={partnerName}
                    />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/video"
              element={
                <ProtectedRoute>
                  {featureControl.video === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.video === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <VideoPage
                      isMatched={isMatched}
                      isSearching={isSearching}
                      localVideoRef={localVideoRef}
                      remoteVideoRef={remoteVideoRef}
                      onJoin={handleJoin}
                      onNext={handleNext}
                      onClose={handleCloseChat}
                      onReport={handleReport}
                      onStopVideo={() =>
                        stopLocalVideo(localVideoRef, remoteVideoRef)
                      }
                      isMuted={isMuted}
                      isVideoOff={isVideoOff}
                      onToggleMute={toggleMute}
                      onToggleVideo={toggleVideo}
                      localStream={localStream}
                      remoteStream={remoteStream}
                      backendUrl={ENV.API_URL}
                      socketId={socketId}
                    />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/community"
              element={
                <ProtectedRoute>
                  {featureControl.community === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.community === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <CommunityPage />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/community/:groupId"
              element={
                <ProtectedRoute>
                  {featureControl.community === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.community === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <CommunityPage />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/game"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/game/:gameId"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/games"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/games/:gameId"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/coin-rush"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/last-runner"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/mini-nitro-race"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />
            <Route
              path="/nitro-race"
              element={
                <ProtectedRoute>
                  {featureControl.game === "maintenance" ? (
                    <Navigate to="/maintenance" replace />
                  ) : featureControl.game === "coming_soon" ? (
                    <Navigate to="/coming-soon" replace />
                  ) : (
                    <GamePage socketRef={socketRef} socketId={socketId} status={status} />
                  )}
                </ProtectedRoute>
              }
            />

            {/* Standalone Coming Soon & Maintenance routes */}
            <Route path="/coming-soon" element={<ComingSoonPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />

            {/* Dynamic CMS & Profile routes */}
            <Route path="/page/:identifier" element={<CMSPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/privacy" element={<Navigate to="/page/privacy-policy" replace />} />
            <Route path="/terms" element={<Navigate to="/page/terms-of-service" replace />} />
            <Route path="/about" element={<Navigate to="/page/about-us" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Container>

        {!isFullscreenChat && <Footer />}

        {isSearching && !isMatched && (
          <Box className="match-overlay">
            <IconButton
              onClick={() => {
                handleCloseChat();
                navigate("/");
              }}
              sx={{
                position: "absolute",
                top: { xs: 16, sm: 24 },
                left: { xs: 16, sm: 24 },
                color: "#fff",
                background: "rgba(255, 255, 255, 0.15)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                zIndex: 50,
                "&:hover": {
                  background: "rgba(255, 255, 255, 0.3)",
                  transform: "scale(1.05)",
                },
                transition: "all 0.2s ease",
              }}
            >
              <ArrowBackIcon />
            </IconButton>

            <Paper className="match-card" elevation={0}>
              <CircularProgress size={28} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Finding a suitable match...
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  We are connecting you with an available {mode} partner.
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  startIcon={<ArrowBackIcon />}
                  onClick={() => {
                    handleCloseChat();
                    navigate("/");
                  }}
                  sx={{
                    borderRadius: "999px",
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: "12.5px",
                    px: 2,
                    py: 0.5,
                    borderColor: "rgba(0, 0, 0, 0.25)",
                    color: "#334155",
                    "&:hover": {
                      borderColor: "#6366f1",
                      color: "#6366f1",
                      background: "rgba(99, 102, 241, 0.08)",
                    },
                  }}
                >
                  Cancel & Go Back
                </Button>
              </Box>
            </Paper>
          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}
