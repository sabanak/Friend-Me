import { useCallback, useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";

const API_URL = "https://django-react-nul2.onrender.com"; // move to an env variable later
const WS_URL = API_URL.replace(/^http/, "ws");

function formatTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return isNaN(d) ? "" : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Props:
 *  currentUser - username of the logged-in user (string)
 *  other       - friend object: { id, username }
 *  onClose     - called when the close button is pressed
 */
function ChatBox({ currentUser, other, onClose }) {
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [connected, setConnected] = useState(false);
    const [typing, setTyping] = useState(false);
    const [problem, setProblem] = useState(null); // why the chat cannot connect

    const socketRef = useRef(null);
    const bottomRef = useRef(null);
    const typingTimer = useRef(null);
    const lastTypingSent = useRef(0);
    const token = localStorage.getItem("accessToken");

    // Add live messages, skipping ones we already have (by id)
    const addMessage = useCallback((msg) => {
        setMessages((prev) =>
            msg.id != null && prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
    }, []);

    // Load history whenever the selected friend changes
    useEffect(() => {
        if (!other?.id || !token) return;
        let cancelled = false;
        setMessages([]);
        setTyping(false);

        (async () => {
            try {
                const res = await fetch(`${API_URL}/api/messages/${other.username}/`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) throw new Error("Failed to load messages");
                const raw = await res.json();
                const history = Array.isArray(raw) ? raw : raw.results || [];
                if (cancelled) return;
                const ids = new Set(history.map((m) => m.id).filter((id) => id != null));
                // keep any live messages that arrived while history was loading
                setMessages((prev) => [
                    ...history,
                    ...prev.filter((m) => m.id == null || !ids.has(m.id)),
                ]);
            } catch (err) {
                console.error(err);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [other?.id, other?.username, token]);

    // WebSocket with automatic reconnect (exponential backoff)
    useEffect(() => {
        if (!token) {
            setProblem("Session expired. Please log in again.");
            return;
        }
        if (!other?.id) {
            setProblem("This friend has no id. Make sure /api/friends/ returns an id.");
            return;
        }
        setProblem(null);

        let ws;
        let retry = 0;
        let reconnectTimer;
        let closedByUs = false;

        const connect = () => {
            ws = new WebSocket(`${WS_URL}/ws/chat/${other.id}/?token=${token}`);
            socketRef.current = ws;

            ws.onopen = () => {
                retry = 0;
                setProblem(null);
                setConnected(true);
            };

            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                // older servers send {message, sender} without a type
                const kind = data.type || (data.message !== undefined ? "message" : null);
                if (kind === "typing") {
                    setTyping(true);
                    clearTimeout(typingTimer.current);
                    typingTimer.current = setTimeout(() => setTyping(false), 2500);
                } else if (kind === "message") {
                    setTyping(false);
                    addMessage(data);
                }
            };

            ws.onclose = (event) => {
                setConnected(false);
                if (event.code === 4401) setProblem("Session expired. Please log in again.");
                if (event.code === 4403) setProblem("Chat is only available between friends.");
                // 44xx = server rejected us on purpose (not logged in / not friends): don't retry
                if (closedByUs || event.code >= 4400) return;
                reconnectTimer = setTimeout(connect, Math.min(1000 * 2 ** retry++, 15000));
            };
        };

        connect();

        return () => {
            closedByUs = true;
            clearTimeout(reconnectTimer);
            clearTimeout(typingTimer.current);
            if (ws) ws.close();
            socketRef.current = null;
        };
    }, [other?.id, token, addMessage]);

    // Auto-scroll to newest message
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, typing]);

    const send = (payload) => {
        const ws = socketRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(payload));
            return true;
        }
        return false;
    };

    const sendMessage = () => {
        if (!text.trim()) return;
        if (send({ type: "message", message: text.trim() })) setText("");
    };

    const handleChange = (e) => {
        setText(e.target.value);
        // tell the other user we're typing, at most once every 2 seconds
        const now = Date.now();
        if (now - lastTypingSent.current > 2000) {
            lastTypingSent.current = now;
            send({ type: "typing" });
        }
    };

    return (
        <div className="fm-chat-root">
            <div className="fm-chat-header">
                {onClose && (
                    <button className="fm-back" onClick={onClose} aria-label="Back">←</button>
                )}
                <Avatar name={other.username} size={42} />
                <div>
                    <div className="fm-chat-title">{other.username}</div>
                    <div className={`fm-status ${connected ? "on" : ""}`}>
                        {problem || (typing ? "typing..." : connected ? "● connected" : "○ reconnecting...")}
                    </div>
                </div>
                {onClose && (
                    <button className="fm-close" onClick={onClose} aria-label="Close chat">✕</button>
                )}
            </div>

            <div className="fm-messages">
                {messages.length === 0 && (
                    <div className="fm-empty" style={{ margin: "auto" }}>
                        <span className="fm-emoji">👋</span>Say hi to {other.username}!
                    </div>
                )}
                {messages.map((msg, i) => {
                    const mine = msg.sender === currentUser;
                    return (
                        <div key={msg.id ?? `tmp-${i}`} className={`fm-bubble ${mine ? "mine" : "theirs"}`}>
                            {msg.message}
                            <span className="fm-time">{formatTime(msg.timestamp)}</span>
                        </div>
                    );
                })}
                {typing && <div className="fm-typing">{other.username} is typing...</div>}
                <div ref={bottomRef} />
            </div>

            <div className="fm-composer">
                <input
                    type="text"
                    placeholder="Type a message..."
                    value={text}
                    maxLength={2000}
                    onChange={handleChange}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                />
                <button className="fm-btn fm-send" onClick={sendMessage} disabled={!connected} aria-label="Send">
                    ➤
                </button>
            </div>
        </div>
    );
}

export default ChatBox;
