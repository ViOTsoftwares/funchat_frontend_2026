import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import ReportOutlinedIcon from "@mui/icons-material/ReportOutlined";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import ReplyRoundedIcon from "@mui/icons-material/ReplyRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import CloseIcon from "@mui/icons-material/Close";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import { useAuth } from "../context/AuthContext.jsx";
import AdBanner from "../components/AdBanner.jsx";
import AdPopup from "../components/AdPopup.jsx";

function formatMessageTime(ts) {
  if (!ts) return "";
  const date = new Date(ts);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function isMessageEditable(createdAt) {
  if (!createdAt) return true;
  const msgTime = new Date(createdAt).getTime();
  if (isNaN(msgTime)) return true;
  return Date.now() - msgTime <= 10 * 60 * 1000;
}

export default function ChatPage({
  isMatched,
  isSearching,
  onStartChat,
  onNext,
  onStop,
  onSend,
  messages,
  partnerMode,
  partnerName,
  onReport,
  onOpenReport,
  onClose,
  activeFilter,
  selectedCountry,
  onOpenFilter,
  featureControl = {},
  isPartnerTyping,
  onJoin,
  replyingTo,
  editingMessage,
  onStartReply,
  onCancelReply,
  onStartEdit,
  onCancelEdit,
  inputRef,
  onComposerInput,
  backendUrl,
  socketId,
}) {
  const messageListRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const handleBackToHome = () => {
    onClose();
    navigate("/");
  };
  const [isChatExpanded, setIsChatExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 640);
  const [hasClickedInput, setHasClickedInput] = useState(false);
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);
  const [activeActionMsgId, setActiveActionMsgId] = useState(null);

  const handleJumpToMessage = (targetId) => {
    if (!targetId) return;
    const el = document.getElementById(`chat-msg-${targetId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedMsgId(targetId);
      setTimeout(() => {
        setHighlightedMsgId((prev) => (prev === targetId ? null : prev));
      }, 1600);
    }
  };
  const [profileName, setProfileName] = useState(
    user?.username || localStorage.getItem("funchat_profile_name") || "Stranger"
  );

  useEffect(() => {
    if (user?.username) {
      setProfileName(user.username);
    } else {
      setProfileName(localStorage.getItem("funchat_profile_name") || "Stranger");
    }
  }, [user]);

  useEffect(() => {
    const handleNameChange = () => {
      setProfileName(localStorage.getItem("funchat_profile_name") || "Stranger");
    };
    window.addEventListener("profileNameChanged", handleNameChange);
    return () => window.removeEventListener("profileNameChanged", handleNameChange);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 640);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (isMatched) {
      setIsChatExpanded(true);
    } else {
      setIsChatExpanded(false);
    }
  }, [isMatched]);

  const QUICK_KEYWORDS = [
    "Hi 👋",
    "Hey!",
    "How are you?",
    "Where are you from?",
    "Nice to meet you",
    "Haha 😂",
    "What's up?",
    "M",
    "F"
  ];

  const handleKeywordClick = (keyword) => {
    const container = inputRef.current;
    if (!container) return;
    container.focus();

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      container.appendChild(document.createTextNode(keyword));
      container.appendChild(document.createTextNode(" "));
    } else {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const textNode = document.createTextNode(keyword);
      range.insertNode(textNode);
      const space = document.createTextNode(" ");
      range.setStartAfter(textNode);
      range.insertNode(space);
      range.setStartAfter(space);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    if (onComposerInput) {
      onComposerInput();
    }
  };

  useEffect(() => {
    const container = messageListRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    const timer = setTimeout(() => {
      if (messageListRef.current) {
        messageListRef.current.scrollTo({ top: messageListRef.current.scrollHeight, behavior: "smooth" });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [messages.length, isPartnerTyping]);

  const connectionStatus = isSearching
    ? "Searching…"
    : isMatched
      ? "Connected"
      : "Idle";

  const statusColor = isSearching
    ? "warning"
    : isMatched
      ? "success"
      : "default";

  return (
    <Box className={`cp-root ${isChatExpanded ? "cp-root-expanded" : ""}`}>
      {/* ── TOP SESSION BAR ── */}
      {!isChatExpanded && (
        <Box className="cp-session-bar">
          {/* Left: Mode badge + status */}
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Tooltip title="Back to Home" arrow>
              <IconButton onClick={handleBackToHome} size="small" sx={{ color: "#64748b", mr: 0.5 }}>
                <ArrowBackIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Box className="cp-mode-icon">
              <ChatBubbleOutlineIcon sx={{ fontSize: 18 }} />
            </Box>
            <Stack spacing={0}>
              <Typography className="cp-mode-label">Text Chat</Typography>
              <Stack direction="row" spacing={0.5} alignItems="center">
                <FiberManualRecordIcon
                  sx={{
                    fontSize: 8,
                    color: isMatched
                      ? "#10b981"
                      : isSearching
                        ? "#f59e0b"
                        : "#94a3b8",
                  }}
                />
                <Typography className="cp-status-text">{connectionStatus}</Typography>
              </Stack>
            </Stack>
            <Chip
              label={connectionStatus}
              color={statusColor}
              size="small"
              className="cp-status-chip"
            />
          </Stack>

          {/* Right: Actions */}
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Button
              id="cp-btn-start"
              size="small"
              variant="contained"
              className="cp-btn cp-btn-start"
              startIcon={<PlayArrowRoundedIcon />}
              onClick={() => onJoin()}
              disabled={isSearching || isMatched}
            >
              {isSearching ? "Searching…" : "Start Session"}
            </Button>

            <Tooltip title="Find next match" arrow>
              <span>
                <Button
                  id="cp-btn-next"
                  size="small"
                  variant="outlined"
                  className="cp-btn cp-btn-next"
                  startIcon={<SkipNextIcon />}
                  onClick={onNext}
                  disabled={!isMatched || isSearching}
                >
                  Next
                </Button>
              </span>
            </Tooltip>

            <Tooltip title="End this session" arrow>
              <span>
                <Button
                  id="cp-btn-end"
                  size="small"
                  variant="outlined"
                  className="cp-btn cp-btn-end"
                  onClick={onClose}
                  disabled={!isMatched || isSearching}
                >
                  End
                </Button>
              </span>
            </Tooltip>

            <Tooltip title="Report this user" arrow>
              <span>
                <IconButton
                  id="cp-btn-report"
                  size="small"
                  className="cp-icon-btn-report"
                  onClick={onReport}
                  disabled={!isMatched || isSearching}
                >
                  <ReportOutlinedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Box>
      )}

      {/* ── MAIN CONTENT ── */}
      <Box className="cp-body">
        <Box className="cp-chat-panel">
          {/* Chat header */}
          <Box className="cp-chat-header">
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={1} alignItems="center">
                <Box className="cp-chat-avatar">
                  {isMatched ? (partnerName ? partnerName.charAt(0).toUpperCase() : "P") : "–"}
                </Box>
                <Stack spacing={0}>
                  <Typography className="cp-chat-partner-name">
                    {isMatched ? (partnerName || "Partner") : "No partner yet"}
                  </Typography>
                  <Typography className="cp-chat-partner-sub">
                    {isMatched
                      ? isPartnerTyping
                        ? "Typing…"
                        : "Active now"
                      : "Start a session to connect"}
                  </Typography>
                </Stack>
              </Stack>

              {/* Full Width Toggle Button */}
              <Tooltip title={isChatExpanded ? "Exit Fullscreen Chat" : "Fullscreen Chat"} arrow>
                <IconButton
                  size="small"
                  className="cp-expand-btn"
                  onClick={() => setIsChatExpanded(!isChatExpanded)}
                  sx={{ color: "#64748b" }}
                >
                  {isChatExpanded ? <FullscreenExitIcon /> : <FullscreenIcon />}
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>

          <Divider sx={{ opacity: 0.06 }} />

          {/* Sponsored Ad Banner in Chat Viewport */}
          <Box sx={{ px: 2, pt: 1, pb: 0.5 }}>
            <AdBanner placement="chat_top_banner" />
          </Box>

          {/* Messages */}
          <Stack
            spacing={1}
            className="cp-message-list"
            ref={messageListRef}
          >
            {messages.length === 0 && !isMatched && (
              <Box className="cp-empty-state">
                <ChatBubbleOutlineIcon sx={{ fontSize: 40, color: "#c7d2fe", mb: 1 }} />
                <Typography className="cp-empty-title">No conversation yet</Typography>
                <Typography className="cp-empty-sub">
                  Press <strong>Start Session</strong> to get matched instantly.
                </Typography>
              </Box>
            )}

            {messages.map((m, i) => {
              const isMe = m.from === "me";
              const isSystem = m.from === "system";
              const msgId = m.id || `idx_${i}`;
              const canEdit = isMe && Boolean(m.id) && isMessageEditable(m.createdAt);
              const isHighlighted = Boolean(m.id && highlightedMsgId === m.id);
              return (
                <Stack
                  key={msgId}
                  direction="row"
                  justifyContent={
                    isSystem ? "center" : isMe ? "flex-end" : "flex-start"
                  }
                  sx={{ width: "100%" }}
                >
                  {isSystem ? (
                    <Box className="cp-system-msg">
                      {(Array.isArray(m.parts) && m.parts.length > 0
                        ? m.parts
                        : [{ type: "text", text: m.text || "" }]
                      ).map((p, idx) => (
                        <span key={idx}>{p.text}</span>
                      ))}
                    </Box>
                  ) : (
                    <Box
                      className={`comp-msg-wrapper ${activeActionMsgId === msgId ? "active-action" : ""}`}
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: isMe ? "flex-end" : "flex-start",
                        maxWidth: "100%",
                      }}
                      onMouseEnter={() => !isMobile && setActiveActionMsgId(msgId)}
                      onMouseLeave={() => !isMobile && setActiveActionMsgId(null)}
                      onClick={() => {
                        if (isMobile) {
                          setActiveActionMsgId((prev) => (prev === msgId ? null : msgId));
                        }
                      }}
                    >
                      <Box className={`comp-msg-row ${isMe ? "comp-msg-row-me" : "comp-msg-row-them"}`}>
                      {isMe && isMatched && (
                        <Box className="comp-msg-actions">
                          {onStartReply && (
                            <Tooltip title="Reply" arrow>
                              <IconButton
                                size="small"
                                className="comp-action-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStartReply(m);
                                }}
                              >
                                <ReplyRoundedIcon sx={{ fontSize: 14 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                          {canEdit && onStartEdit && (
                            <Tooltip title="Edit (within 10m)" arrow>
                              <IconButton
                                size="small"
                                className="comp-action-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStartEdit(m);
                                }}
                              >
                                <EditRoundedIcon sx={{ fontSize: 13 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      )}

                      <Box
                        id={m.id ? `chat-msg-${m.id}` : undefined}
                        className={`${isMe ? "cp-bubble cp-bubble-me" : "cp-bubble cp-bubble-them"} ${
                          m.replyTo ? "cp-bubble-has-reply" : ""
                        } ${isHighlighted ? "comp-highlight-msg" : ""}`}
                      >
                        {m.replyTo && m.replyTo.text && (
                          <Box
                            className="comp-reply-quote"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleJumpToMessage(m.replyTo.id);
                            }}
                          >
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                              <ReplyRoundedIcon sx={{ fontSize: 13, opacity: 0.85, flexShrink: 0 }} />
                              <Typography className="comp-reply-quote-text">
                                {m.replyTo.text}
                              </Typography>
                            </Box>
                          </Box>
                        )}

                        <Box className="cp-bubble-content">
                          {(Array.isArray(m.parts) && m.parts.length > 0
                            ? m.parts
                            : m.emojiUrl
                              ? [{ type: "emoji", url: m.emojiUrl }]
                              : [{ type: "text", text: m.text || "" }]
                          ).map((part, idx) =>
                            part.type === "emoji" ? (
                              <Box
                                key={idx}
                                component="img"
                                src={part.url}
                                alt="emoji"
                                className="inline-emoji"
                              />
                            ) : (
                              <Box key={idx} component="span" className="message-content">
                                {part.text}
                              </Box>
                            )
                          )}
                        </Box>

                        <Box className="comp-bubble-footer">
                          {m.isEdited && (
                            <Typography className="comp-edited-tag">
                              edited
                            </Typography>
                          )}
                          {m.createdAt && (
                            <Typography className="comp-msg-time">
                              {formatMessageTime(m.createdAt)}
                            </Typography>
                          )}
                          {isMe && <DoneAllIcon className="comp-msg-tick" />}
                        </Box>
                      </Box>

                      {!isMe && isMatched && onStartReply && (
                        <Box className="comp-msg-actions">
                          <Tooltip title="Reply" arrow>
                            <IconButton
                              size="small"
                              className="comp-action-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onStartReply(m);
                              }}
                            >
                              <ReplyRoundedIcon sx={{ fontSize: 14 }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      )}
                      </Box>
                    </Box>
                  )}
                </Stack>
              );
            })}

            {/* Typing indicator */}
            {isMatched && isPartnerTyping && (
              <Stack direction="row" justifyContent="flex-start" sx={{ width: "100%" }}>
                <Box className="cp-bubble cp-bubble-them cp-typing-bubble">
                  <Box className="typing-dots" aria-label="Partner is typing">
                    <span /><span /><span />
                  </Box>
                </Box>
              </Stack>
            )}
          </Stack>

          {/* Composer */}
          <Box className="cp-composer">
            {isMobile && hasClickedInput && isMatched && (
              <Box className="cp-keywords-container">
                {QUICK_KEYWORDS.map((kw, idx) => (
                  <Box
                    key={idx}
                    className="cp-keyword-chip"
                    onClick={() => handleKeywordClick(kw)}
                  >
                    {kw}
                  </Box>
                ))}
              </Box>
            )}
            {/* Reply Preview Bar */}
            {replyingTo && (
              <Box className="comp-banner-bar comp-banner-reply" sx={{ mb: 1 }}>
                <Box className="comp-banner-content">
                  <Box className="comp-banner-header">
                    <ReplyRoundedIcon sx={{ fontSize: 16 }} />
                    <Typography sx={{ fontSize: "11.5px", fontWeight: 700 }}>
                      Replying
                    </Typography>
                  </Box>
                  <Typography className="comp-banner-text">
                    {replyingTo.text || "Message"}
                  </Typography>
                </Box>
                <Tooltip title="Cancel Reply (Esc)" arrow>
                  <IconButton size="small" className="comp-banner-close" onClick={onCancelReply}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            )}

            {/* Edit Preview Bar */}
            {editingMessage && (
              <Box className="comp-banner-bar comp-banner-edit" sx={{ mb: 1 }}>
                <Box className="comp-banner-content">
                  <Box className="comp-banner-header">
                    <EditRoundedIcon sx={{ fontSize: 16 }} />
                    <Typography sx={{ fontSize: "11.5px", fontWeight: 700 }}>
                      Editing Message
                    </Typography>
                  </Box>
                  <Typography className="comp-banner-text">
                    {editingMessage.text}
                  </Typography>
                </Box>
                <Tooltip title="Cancel Edit (Esc)" arrow>
                  <IconButton size="small" className="comp-banner-close" onClick={onCancelEdit}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            )}

            <Stack direction="row" spacing={1} alignItems="center">
              {/* Capsule enclosing input + attachment */}
              <Box className="cp-input-capsule">
                {/* Input */}
                <Box
                  className="cp-input"
                  contentEditable
                  role="textbox"
                  aria-label="Message input"
                  data-placeholder={
                    !isMatched
                      ? "Connect to start chatting…"
                      : editingMessage
                        ? "Edit your message… (Esc to cancel)"
                        : replyingTo
                          ? "Write a reply…"
                          : "Write a message…"
                  }
                  ref={inputRef}
                  onInput={onComposerInput}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      if (editingMessage && onCancelEdit) {
                        e.preventDefault();
                        onCancelEdit();
                      } else if (replyingTo && onCancelReply) {
                        e.preventDefault();
                        onCancelReply();
                      }
                      return;
                    }
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      onSend();
                    }
                  }}
                    onClick={() => {
                      setHasClickedInput(true);
                    }}
                    onFocus={() => {
                      setHasClickedInput(true);
                    }}
                    suppressContentEditableWarning
                  />

                {/* Attachment icon */}
                <IconButton
                  size="small"
                  className="cp-attach-btn"
                  sx={{ color: "#94a3b8", p: "4px" }}
                >
                  <AttachFileIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </Box>

              {/* Send / Save Edit */}
              <Tooltip title={editingMessage ? "Save Edit (Enter)" : "Send (Enter)"} arrow>
                <span style={{ display: "inline-flex", alignItems: "center" }}>
                  <IconButton
                    id="cp-send-btn"
                    className="cp-send-btn"
                    onClick={onSend}
                    onMouseDown={(e) => e.preventDefault()}
                    disabled={!isMatched || isSearching}
                  >
                    {editingMessage ? (
                      <CheckRoundedIcon sx={{ fontSize: 20 }} />
                    ) : (
                      <SendRoundedIcon sx={{ fontSize: 20, ml: "2px" }} />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Box>
        </Box>
      </Box>

      {/* ── SESSION FOOTER ── */}
      <Box className="cp-footer">
        <Typography className="cp-footer-text">
          Session · {socketId ? `ID: ${socketId.slice(0, 8)}…` : "Not connected"}
        </Typography>
        <Typography className="cp-footer-text">{backendUrl}</Typography>
      </Box>

      {/* ── POPUP DIALOG AD ── */}
      <AdPopup placement="popup_interstitial" delayMs={4500} />
    </Box>
  );
}
