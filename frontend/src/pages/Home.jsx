import React, { useState, useEffect } from "react";
import axios from "axios";
import { Dropdown } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import ChatBox from "./ChatBox";
import Avatar from "./Avatar";

const API = "https://django-react-nul2.onrender.com/api";

const authConfig = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
});

export default function Home() {
    const [username, setUsername] = useState("");
    const [isLoggedIn, setLoggedIn] = useState(false);
    const [users, setUsers] = useState([]);
    const [incomingRequests, setIncomingRequests] = useState([]);
    const [friends, setFriends] = useState([]);
    const [chattingWith, setChattingWith] = useState(null); // friend object {id, username}
    const [toast, setToast] = useState(null); // {text, type}
    const [tab, setTab] = useState("friends");
    const [search, setSearch] = useState("");
    const navigate = useNavigate();

    const showToast = (text, type = "success", ms = 3000) => {
        setToast({ text, type });
        setTimeout(() => setToast(null), ms);
    };

    const clearSession = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        setLoggedIn(false);
        setUsername("");
    };

    // Get a new access token using the refresh token. Returns true on success.
    const refreshAccessToken = async () => {
        const refresh = localStorage.getItem("refreshToken");
        if (!refresh || refresh === "undefined") return false;
        try {
            const res = await axios.post(`${API}/token/refresh/`, { refresh }); // confirm this URL in urls.py
            localStorage.setItem("accessToken", res.data.access);
            return true;
        } catch {
            return false;
        }
    };

    useEffect(() => {
        const checkLoggedInUser = async () => {
            const token = localStorage.getItem("accessToken");
            if (!token || token === "undefined") {
                clearSession();
                return;
            }

            const loadUser = () => axios.get(`${API}/user/`, authConfig());

            try {
                let userRes;
                try {
                    userRes = await loadUser();
                } catch (error) {
                    // Expired token: refresh once and retry
                    if (error.response?.status === 401 && (await refreshAccessToken())) {
                        userRes = await loadUser();
                    } else {
                        throw error;
                    }
                }
                setUsername(userRes.data.username);
                setLoggedIn(true);
                await Promise.all([fetchUsersAndRequests(), fetchFriends()]);
            } catch (error) {
                console.error("Login check failed:", error);
                clearSession(); // bad/expired token: drop it so the user can log in again
            }
        };
        checkLoggedInUser();
    }, []);

    const fetchUsersAndRequests = async () => {
        try {
            const [usersRes, requestsRes] = await Promise.all([
                axios.get(`${API}/users/`, authConfig()),
                axios.get(`${API}/message-requests/received/`, authConfig()),
            ]);
            setUsers(usersRes.data);
            setIncomingRequests(requestsRes.data);
        } catch (error) {
            console.error("Failed to fetch users/requests:", error);
        }
    };

    const fetchFriends = async () => {
        try {
            const res = await axios.get(`${API}/friends/`, authConfig());
            setFriends(res.data);
        } catch (error) {
            console.error("Failed to fetch friends:", error);
        }
    };

    const handleSendRequest = async (receiverId) => {
        try {
            await axios.post(`${API}/message-request/`, { receiver_id: receiverId }, authConfig());
            showToast("Friend request sent!");
            await fetchUsersAndRequests();
        } catch (error) {
            showToast(error.response?.data?.error || "Failed to send request.", "error", 5000);
        }
    };

    const handleRespondToRequest = async (requestId, action) => {
        try {
            await axios.patch(`${API}/message-requests/${requestId}/respond/`, { status: action }, authConfig());
            if (action === "accepted") {
                const acceptedReq = incomingRequests.find((req) => req.id === requestId);
                if (acceptedReq) {
                    setFriends((prev) =>
                        prev.some((f) => f.id === acceptedReq.sender.id) ? prev : [...prev, acceptedReq.sender]
                    );
                    setChattingWith(acceptedReq.sender);
                }
                await fetchFriends();
            }
            await fetchUsersAndRequests();
        } catch (error) {
            console.error("Respond error:", error.response?.data || error.message);
            showToast("Failed to update request.", "error");
        }
    };

    const handleLogout = async () => {
        const refresh = localStorage.getItem("refreshToken");
        try {
            await axios.post(`${API}/logout/`, { refresh }, authConfig());
        } catch (error) {
            console.error("Logout failed:", error.response?.data || error.message);
        } finally {
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
            setLoggedIn(false);
            setUsername("");
            setUsers([]);
            setIncomingRequests([]);
            setFriends([]);
            setChattingWith(null);
        }
    };

    // ---------- Logged out: landing ----------
    if (!isLoggedIn) {
        return (
            <div className="fm-hero">
                <div>
                    <h1>Friend<span>Me</span> 💬</h1>
                    <p>Find people, make friends, and start chatting in real time.</p>
                    <button className="fm-btn lg" onClick={() => navigate("/login")}>Login</button>
                    <button className="fm-btn lg ghost" onClick={() => navigate("/register")}>Register</button>
                    <div className="fm-features"><div>⚡ Real-time chat</div><div>🤝 Friend requests</div><div>🔔 Instant alerts</div></div>
                </div>
            </div>
        );
    }

    // ---------- Logged in ----------
    const friendIds = new Set(friends.map((f) => f.id));
    const q = search.trim().toLowerCase();
    const matches = (u) => u.username.toLowerCase().includes(q);
    const visibleFriends = friends.filter(matches);
    const suggestions = users.filter((u) => !friendIds.has(u.id) && u.id !== undefined && matches(u));

    return (
        <div className="fm-app">
            <header className="fm-header">
                <span className="fm-brand">FriendMe</span>
                <div className="fm-header-actions">
                    <Dropdown align="end">
                        <Dropdown.Toggle variant="light" className="fm-icon-btn" id="requests-dropdown">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>
                            {incomingRequests.length > 0 && <span className="fm-badge">{incomingRequests.length}</span>}
                        </Dropdown.Toggle>
                        <Dropdown.Menu className="fm-menu">
                            {incomingRequests.length === 0 ? (
                                <div className="fm-empty" style={{ padding: 16 }}>No new requests</div>
                            ) : (
                                incomingRequests.map((req) => (
                                    <div key={req.id} className="fm-request">
                                        <Avatar name={req.sender.username} size={36} />
                                        <span className="fm-grow">{req.sender.username}</span>
                                        <button className="fm-btn" onClick={() => handleRespondToRequest(req.id, "accepted")}>Accept</button>
                                        <button className="fm-btn danger" onClick={() => handleRespondToRequest(req.id, "rejected")}>✕</button>
                                    </div>
                                ))
                            )}
                        </Dropdown.Menu>
                    </Dropdown>

                    <Dropdown align="end">
                        <Dropdown.Toggle variant="light" className="fm-icon-btn" id="profile-dropdown">
                            <Avatar name={username} size={26} /> <span className="fm-uname">{username}</span>
                        </Dropdown.Toggle>
                        <Dropdown.Menu className="fm-menu" style={{ minWidth: 160 }}>
                            <Dropdown.Item onClick={handleLogout}>Logout</Dropdown.Item>
                        </Dropdown.Menu>
                    </Dropdown>
                </div>
            </header>

            <main className="fm-main">
                {/* Sidebar */}
                <aside className={`fm-panel ${chattingWith ? "fm-hide-mobile" : ""}`}>
                    <div className="fm-side-title">{username} <span>▾</span></div>
                    <div className="fm-tabs">
                        <button className={`fm-tab ${tab === "friends" ? "active" : ""}`} onClick={() => setTab("friends")}>
                            Friends ({friends.length})
                        </button>
                        <button className={`fm-tab ${tab === "discover" ? "active" : ""}`} onClick={() => setTab("discover")}>
                            Discover
                        </button>
                    </div>
                    <input
                        className="fm-search"
                        placeholder="Search people..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {tab === "friends" && friends.length > 0 && (
                        <div className="fm-stories">
                            {friends.slice(0, 12).map((f) => (
                                <button key={f.id} className="fm-story" onClick={() => setChattingWith(f)}>
                                    <span className="fm-story-ring"><Avatar name={f.username} size={52} /></span>
                                    <small>{f.username}</small>
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="fm-list">
                        {tab === "friends" ? (
                            visibleFriends.length === 0 ? (
                                <div className="fm-empty">
                                    <span className="fm-emoji">🫶</span>
                                    {friends.length === 0 ? "No friends yet. Try the Discover tab!" : "No matches."}
                                </div>
                            ) : (
                                visibleFriends.map((friend) => (
                                    <button
                                        key={friend.id}
                                        className={`fm-item ${chattingWith?.id === friend.id ? "active" : ""}`}
                                        onClick={() => setChattingWith(friend)}
                                    >
                                        <Avatar name={friend.username} />
                                        <span className="fm-item-name">{friend.username}</span>
                                    </button>
                                ))
                            )
                        ) : suggestions.length === 0 ? (
                            <div className="fm-empty">
                                <span className="fm-emoji">🔍</span>No one to suggest right now.
                            </div>
                        ) : (
                            suggestions.map((user) => (
                                <div key={user.id} className="fm-item">
                                    <Avatar name={user.username} />
                                    <span className="fm-item-name">{user.username}</span>
                                    <button className="fm-btn" onClick={() => handleSendRequest(user.id)}>Add</button>
                                </div>
                            ))
                        )}
                    </div>
                </aside>

                {/* Chat pane */}
                <section className={`fm-panel ${!chattingWith ? "fm-hide-mobile" : ""}`}>
                    {chattingWith ? (
                        <ChatBox
                            key={chattingWith.id}
                            currentUser={username}
                            other={chattingWith}
                            onClose={() => setChattingWith(null)}
                        />
                    ) : (
                        <div className="fm-empty fm-ig-empty">
                            <span className="fm-ig-circle">✈</span>
                            <h5>Your messages</h5>
                            Send a message to a friend to start chatting.
                        </div>
                    )}
                </section>
            </main>

            {toast && <div className={`fm-toast ${toast.type}`}>{toast.text}</div>}
        </div>
    );
}
