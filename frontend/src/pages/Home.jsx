import React, { useState, useEffect } from 'react';
import axios from "axios";
import { Button, Container, Row, Col, Card, ListGroup, Image } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Navbar, Nav, NavDropdown } from 'react-bootstrap';
import ChatBox from './ChatBox'; // Import ChatBox component
import { FaBell, FaUserCircle, FaSignOutAlt, FaPlus, FaComment } from 'react-icons/fa'; // Import icons

const primaryColor = '#007bff'; // Example primary colors
const secondaryColor = '#6c757d'; // Example secondary color
const lightBg = '#f8f9fa';
const darkText = '#343a40';
const successColor = '#28a745';
const dangerColor = '#dc3545';

const userAvatarPlaceholder = 'https://via.placeholder.com/50/cccccc/ffffff?Text=User';

const FriendListItem = ({ friend, onChat }) => (
    <ListGroup.Item className="d-flex justify-content-between align-items-center py-2">
        <div className="d-flex align-items-center">
            <Image src={userAvatarPlaceholder} alt={friend.username} roundedCircle className="me-2" style={{ width: '30px', height: '30px', objectFit: 'cover' }} />
            <span>{friend.username}</span>
        </div>
        <Button size="sm" variant="outline-primary" onClick={() => onChat(friend.username)} style={{ borderRadius: '20px' }}>
            <FaComment /> Chat
        </Button>
    </ListGroup.Item>
);

const SuggestionListItem = ({ user, onSendRequest }) => (
    <div key={user.id} className="d-flex justify-content-between align-items-center py-2">
        <div className="d-flex align-items-center">
            <Image src={userAvatarPlaceholder} alt={user.username} roundedCircle className="me-2" style={{ width: '30px', height: '30px', objectFit: 'cover' }} />
            <span>{user.username}</span>
        </div>
        <Button size="sm" variant="outline-success" onClick={() => onSendRequest(user.id)} style={{ borderRadius: '20px' }}>
            <FaPlus /> Request
        </Button>
    </div>
);

const RequestListItem = ({ request, onAccept, onReject }) => (
    <div key={request.id} className="px-3 py-2 border-bottom">
        <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center">
                <Image src={userAvatarPlaceholder} alt={request.sender.username} roundedCircle className="me-2" style={{ width: '30px', height: '30px', objectFit: 'cover' }} />
                <div className="fw-bold">{request.sender.username}</div>
            </div>
            <div>
                <Button variant="outline-success" size="sm" className="me-2" onClick={() => onAccept(request.id)}>
                    Accept
                </Button>
                <Button variant="outline-danger" size="sm" onClick={() => onReject(request.id)}>
                    Reject
                </Button>
            </div>
        </div>
    </div>
);

export default function Home() {
    const [username, setUsername] = useState("");
    const [isLoggedIn, setLoggedIn] = useState(false);
    const [users, setUsers] = useState([]);
    const [incomingRequests, setIncomingRequests] = useState([]);
    const [friends, setFriends] = useState([]); // State to store the list of friends
    const [chattingWith, setChattingWith] = useState(null); // For storing the username of the user being chatted with
    const navigate = useNavigate();

    useEffect(() => {
        const checkLoggedInUser = async () => {
            const token = localStorage.getItem("accessToken");
            if (!token) {
                setLoggedIn(false);
                setUsername("");
                return;
            }

            const config = {
                headers: { "Authorization": `Bearer ${token}` }
            };

            try {
                // Get current user
                const userRes = await axios.get("https://django-react-nul2.onrender.com/api/user/", config);
                setUsername(userRes.data.username);
                setLoggedIn(true);

                await fetchUsersAndRequests();
                await fetchFriends(); // Fetch the initial list of friends
            } catch (error) {
                console.error("Login check failed:", error);
                setLoggedIn(false);
                setUsername("");
            }
        };

        checkLoggedInUser();
    }, []);

    const fetchUsersAndRequests = async () => {
        const token = localStorage.getItem("accessToken");
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };

        try {
            const usersRes = await axios.get("https://django-react-nul2.onrender.com/api/users/", config);
            // Filter out the current user and already friends
            const filteredUsers = usersRes.data.filter(user =>
                user.username !== username && !friends.some(friend => friend.id === user.id)
            );
            setUsers(filteredUsers);

            const requestsRes = await axios.get("https://django-react-nul2.onrender.com/api/message-requests/received/", config);
            setIncomingRequests(requestsRes.data);
        } catch (error) {
            console.error("Failed to fetch users/requests:", error);
        }
    };

    const fetchFriends = async () => {
        const token = localStorage.getItem("accessToken");
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };

        try {
            const friendsRes = await axios.get("https://django-react-nul2.onrender.com/api/friends/", config);
            setFriends(friendsRes.data); // Assuming your API returns a list of friend objects
        } catch (error) {
            console.error("Failed to fetch friends:", error);
        }
    };

    const handleSendMessage = async (receiverId) => {
        const token = localStorage.getItem("accessToken");
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };

        try {
            await axios.post("https://django-react-nul2.onrender.com/api/message-request/", {
                receiver_id: receiverId
            }, config);

            alert(`Message request sent!`);
            await fetchUsersAndRequests(); // refresh after sending
        } catch (error) {
            const msg = error.response?.data?.error || "Failed to send request.";
            alert(msg);
        }
    };

    const handleRespondToRequest = async (requestId, action) => {
        const token = localStorage.getItem("accessToken");
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };

        try {
            const response = await axios.patch(
                `https://django-react-nul2.onrender.com/api/message-requests/${requestId}/respond/`,
                { status: action },
                config
            );

            if (action === "accepted") {
                const acceptedReq = incomingRequests.find(req => req.id === requestId);
                if (acceptedReq) {
                    setFriends(prevFriends => {
                        if (!prevFriends.find(friend => friend.id === acceptedReq.sender.id)) {
                            return [...prevFriends, acceptedReq.sender];
                        }
                        return prevFriends;
                    });
                    openChat(acceptedReq.sender.username);
                }
                await fetchFriends(); // Re-fetch the friends list to ensure it's up-to-date
            }

            await fetchUsersAndRequests(); // Refresh requests
        } catch (error) {
            console.error("Respond error:", error.response?.data || error.message);
            alert("Failed to update message request.");
        }
    };

    const handleLogin = () => navigate('/login');
    const handleRegister = () => navigate('/register');

    const handleLogout = async () => {
        const accessToken = localStorage.getItem("accessToken");
        const refreshToken = localStorage.getItem("refreshToken");

        if (accessToken && refreshToken) {
            const config = {
                headers: { "Authorization": `Bearer ${accessToken}` }
            };

            try {
                await axios.post("https://django-react-nul2.onrender.com/api/logout/", { refresh: refreshToken }, config);
                localStorage.removeItem("accessToken");
                localStorage.removeItem("refreshToken");
                setLoggedIn(false);
                setUsername("");
                setUsers([]);
                setIncomingRequests([]);
                setFriends([]);
                setChattingWith(null);
            } catch (error) {
                console.error("Logout failed:", error.response?.data || error.message);
            }
        }
    };

    const openChat = (otherUsername) => {
        setChattingWith(otherUsername);
    };

    const closeChat = () => {
        setChattingWith(null);
    };

    return (
        <div style={{ backgroundColor: lightBg, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar bg="white" expand="lg" className="border-bottom shadow-sm">
                <Container>
                    <Navbar.Brand href="#" className={`fw-bold ${primaryColor}`}> FriendMe <FaComment className="ms-1" /></Navbar.Brand>
                    <Navbar.Toggle aria-controls="navbar" />
                    <Navbar.Collapse id="navbar" className="justify-content-end">
                        <Nav className="align-items-center">
                            {isLoggedIn && (
                                <NavDropdown
                                    title={<><FaBell className="me-1" /> {incomingRequests.length > 0 && <span className="badge bg-danger rounded-pill">{incomingRequests.length}</span>}</>}
                                    id="notif-dropdown"
                                    align="end"
                                    className="me-3"
                                >
                                    {incomingRequests.length === 0 ? (
                                        <NavDropdown.Item className="text-muted">No new requests</NavDropdown.Item>
                                    ) : (
                                        incomingRequests.map(req => (
                                            <RequestListItem
                                                key={req.id}
                                                request={req}
                                                onAccept={handleRespondToRequest}
                                                onReject={handleRespondToRequest}
                                            />
                                        ))
                                    )}
                                </NavDropdown>
                            )}

                            {isLoggedIn ? (
                                <NavDropdown
                                    title={<><FaUserCircle className="me-1" /> {username}</>}
                                    id="profile-dropdown"
                                    align="end"
                                >
                                    <NavDropdown.Item onClick={handleLogout}>
                                        <FaSignOutAlt className="me-2" /> Logout
                                    </NavDropdown.Item>
                                </NavDropdown>
                            ) : (
                                <>
                                    <Nav.Item>
                                        <Button onClick={handleLogin} className="me-2" style={{ backgroundColor: primaryColor, borderColor: primaryColor, color: 'white', borderRadius: '25px', padding: '8px 16px' }}>Login</Button>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Button onClick={handleRegister} style={{ backgroundColor: successColor, borderColor: successColor, color: 'white', borderRadius: '25px', padding: '8px 16px' }}>Register</Button>
                                    </Nav.Item>
                                </>
                            )}
                        </Nav>
                    </Navbar.Collapse>
                </Container>
            </Navbar>

            <Container className="mt-4">
                <Row>
                    {isLoggedIn ? (
                        <>
                            <Col md={4}>
                                <Card className="mb-4 shadow-sm">
                                    <Card.Body>
                                        <Card.Title className="mb-3" style={{ color: darkText, fontWeight: 'bold' }}>Friends</Card.Title>
                                        <ListGroup variant="flush">
                                            {friends.length > 0 ? (
                                                friends.map(friend => (
                                                    <FriendListItem key={friend.id || friend.email} friend={friend} onChat={openChat} />
                                                ))
                                            ) : (
                                                <div className="text-muted">No friends yet.</div>
                                            )}
                                        </ListGroup>
                                    </Card.Body>
                                </Card>

                                <Card className="mb-4 shadow-sm">
                                    <Card.Body>
                                        <Card.Title className="mb-3" style={{ color: darkText, fontWeight: 'bold' }}>Suggested Connections</Card.Title>
                                        {users.length === 0 ? (
                                            <div className="text-muted">No new suggestions right now.</div>
                                        ) : (
                                            users.map(user => (
                                                <SuggestionListItem key={user.id} user={user} onSendRequest={handleSendMessage} />
                                            ))
                                        )}
                                    </Card.Body>
                                </Card>
                            </Col>
                            <Col md={8}>
                                <h4 className="mb-4" style={{ color: darkText, fontWeight: 'bold' }}>Welcome, <strong style={{ color: primaryColor }}>{username}</strong> 👋</h4>
                                {chattingWith && (
                                    <div className="shadow-sm rounded">
                                        <ChatBox
                                            currentUser={username}
                                            otherUsername={chattingWith}
                                            onClose={closeChat}
                                        />
                                    </div>
                                )}
                                {!chattingWith && (
                                    <Card className="p-4 shadow-sm text-center">
                                        <Card.Body>
                                            <Card.Title className="mb-3" style={{ color: darkText, fontWeight: 'bold' }}>Start a Chat</Card.Title>
                                            <Card.Text className="text-muted">Select a friend from the left sidebar to begin chatting.</Card.Text>
                                        </Card.Body>
                                    </Card>
                                )}
                            </Col>
                        </>
                    ) : (
                        <div className="d-flex justify-content-center align-items-center" style={{ flex: 1, backgroundColor: '#e9ecef' }}>
                            <div className="text-center p-4 rounded shadow" style={{ backgroundColor: 'white' }}>
                                <h2 className="mb-4" style={{ fontFamily: "Poppins, sans-serif", color: primaryColor, fontWeight: "bold" }}>
                                    Welcome to <span style={{ color: successColor }}>FriendMe</span> <FaComment className="ms-1" />
                                </h2>
                                <p className="lead text-muted mb-4">Connect with friends and start chatting!</p>
                                <Button onClick={handleLogin} className="me-2" style={{ backgroundColor: primaryColor, borderColor: primaryColor, color: 'white', borderRadius: '25px', padding: '10px 24px', fontWeight: 'bold' }}>
                                    <FaUserCircle className="me-1" /> Login
                                </Button>
                                <Button onClick={handleRegister} style={{ backgroundColor: successColor, borderColor: successColor, color: 'white', borderRadius: '25px', padding: '10px 24px', fontWeight: 'bold' }}>
                                    <FaPlus className="me-1" /> Register
                                </Button>
                            </div>
                        </div>
                    )}
                </Row>
            </Container>
        </div>
    );
}
