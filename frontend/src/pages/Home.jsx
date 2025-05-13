// src/components/Home.jsx
import React, { useState, useEffect } from 'react';
import axios from "axios";
import { Button, Container, Row, Col, Card, ListGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Navbar, Nav, NavDropdown } from 'react-bootstrap';
import ChatBox from './ChatBox'; // Import ChatBox component
// import { useToasts } from 'react-toast-notifications';// You can use a notification library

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
            setUsers(usersRes.data);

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
            setFriends(friendsRes.data); // Assuming your API returns a list of friend objects/usernames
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
                    // Immediately update the UI
                    setFriends(prevFriends => {
                        // Avoid adding duplicates
                        if (!prevFriends.find(friend => friend.id === acceptedReq.sender.id)) {
                            return [...prevFriends, acceptedReq.sender];
                        }
                        return prevFriends;
                    });
                    // Optionally open the chat immediately
                    openChat(acceptedReq.sender.username);
                }
                await fetchFriends(); // Re-fetch the friends list to ensure it's up-to-date
                console.log("Friends state after fetch:", friends); // Log the state *after* fetchFriends completes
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
        <div>
            <Container fluid className="p-0">
                {isLoggedIn ? (
                    <>
                        <Navbar bg="white" expand="lg" className="border-bottom shadow-sm">
                            <Container>
                                <Navbar.Brand href="#" className="fw-bold " style={{ color: "#4CBB17"}}> FriendMe 💬</Navbar.Brand>
                                <Navbar.Toggle aria-controls="navbar" />
                                <Navbar.Collapse id="navbar">
                                    <Nav className="ms-auto align-items-center">
                                        <NavDropdown title="🔔" id="notif-dropdown" align="end">
                                            {incomingRequests.length === 0 ? (
                                                <NavDropdown.Item>No new requests</NavDropdown.Item>
                                            ) : (
                                                incomingRequests.map(req => (
                                                    <div key={req.id} className="px-3 py-2">
                                                        <div className="fw-bold">{req.sender.username}</div>
                                                        <Button
                                                            variant="outline-success" style={{backgroundColor: "#4CBB17",borderColor:"#4CBB17",fontWeight: "900px", fontFamily: "poppins",color:"white"}}
                                                            size="sm"
                                                            className="me-2 mt-1"
                                                            onClick={() => handleRespondToRequest(req.id, "accepted")}
                                                        >
                                                            Accept
                                                        </Button>
                                                        <Button
                                                            variant="outline-danger" style={{backgroundColor: "red",borderColor:"red",fontWeight: "900px", fontFamily: "poppins",color:"white"}}
                                                            size="sm"
                                                            className="mt-1"
                                                            onClick={() => handleRespondToRequest(req.id, "rejected")}
                                                        >
                                                            Reject
                                                        </Button>
                                                    </div>
                                                ))
                                            )}
                                        </NavDropdown>

                                        <NavDropdown title={<span>👤 {username}</span>} id="profile-dropdown" align="end">
                                            <NavDropdown.Item onClick={handleLogout}>Logout</NavDropdown.Item>
                                        </NavDropdown>
                                    </Nav>
                                </Navbar.Collapse>
                            </Container>
                        </Navbar><br></br>
                        <h4 className="mb-3" style={{ color: "white" }}>Welcome, <strong>{username}</strong> 👋</h4>
                        <Container className="mt-4">
                            <Row>
                                <Col md={12}>
                                    <Card className="mb-4">
                                        <Card.Body>
                                            <Card.Title>Friends</Card.Title>
                                            <ListGroup variant="flush">
                                                {friends.length > 0 ? (
                                                    friends.map(friend => (
                                                        <ListGroup.Item
                                                            key={friend.id || friend.email} // Use email as unique key if id is not consistently available
                                                            className="d-flex justify-content-between align-items-center"
                                                        >
                                                            <span>{friend.username}</span>
                                                            <Button style={{ fontWeight: "900px", fontFamily: "poppins",  backgroundColor: "#4CBB17", color: "white", borderColor: '#4CBB17' }}
                                                                size="sm"
                                                                variant="outline-success"
                                                                onClick={() => openChat(friend.username)}
                                                            >
                                                                Chat
                                                            </Button>
                                                        </ListGroup.Item>
                                                    ))
                                                ) : (
                                                    <div className="text-muted">No friends yet.</div>
                                                )}
                                            </ListGroup>
                                        </Card.Body>
                                    </Card>
                                    

{/*                                     <Card className="mb-4">
                                        <Card.Body>
                                            <Card.Title>Suggested Connections</Card.Title>
                                            {users.length === 0 ? (
                                                <div className="text-muted">No users available right now.</div>
                                            ) : (
                                                users.map(user => (
                                                    <div key={user.id} className="d-flex justify-content-between align-items-center mb-2">
                                                        <div>{user.username}</div>
                                                        <Button
                                                            size="sm" style={{ fontWeight: "900px", fontFamily: "poppins",  backgroundColor: "#4CBB17", color: "white", borderColor: '#4CBB17' }}
                                                            variant="outline-primary"
                                                            onClick={() => handleSendMessage(user.id)}
                                                           
                                                        >
                                                            Add
                                                        </Button>
                                                    </div>
                                                ))
                                            )}
                                        </Card.Body>
                                    </Card> */}
                                </Col>
                            </Row>
                            </Container>
                             <Container className="mt-4">
                            <Row>
                                <Col md={12}>
                                    <Card className="mb-4">
                                        <Card.Body>
{/*                                     <h4 className="mb-3">Welcome, <strong>{username}</strong> 👋</h4> */}
                                    {chattingWith && (
                                        <ChatBox
                                            currentUser={username}
                                            otherUsername={chattingWith}
                                            onClose={closeChat}
                                        />
                                    )}
                                    {!chattingWith && (
                                        <Card className="p-3">
                                            <Card.Body className="text-center">
                                                <Card.Title>Start a Chat</Card.Title>
                                                <Card.Text>Select a friend to begin chatting.&nbsp;&nbsp;&nbsp;</Card.
                                                    Text>
                                            </Card.Body>
                                        </Card>
                                    )}
                                </Col>
                            </Row>
                                    </Container>
                      
                         <Container className="mt-4">
                            <Row>
                                <Col md={12}>
                                    <Card className="mb-4">
                                        <Card.Body>
                                            <Card.Title>Suggested Connections</Card.Title>
                                            {users.length === 0 ? (
                                                <div className="text-muted">No users available right now.</div>
                                            ) : (
                                                users.map(user => (
                                                    <div key={user.id} className="d-flex justify-content-between align-items-center mb-2">
                                                        <div>{user.username}</div>
                                                        <Button
                                                            size="sm" style={{ fontWeight: "900px", fontFamily: "poppins",  backgroundColor: "#4CBB17", color: "white", borderColor: '#4CBB17' }}
                                                            variant="outline-primary"
                                                            onClick={() => handleSendMessage(user.id)}
                                                           
                                                        >
                                                            Add
                                                        </Button>
                                                    </div>
                                                ))
                                            )}
                                        </Card.Body>
                                    </Card>
                        </Col>
                            
                        </Row>
                             </Container>
                    </>
                ) : (
                    <div className="d-flex justify-content-center align-items-center" style={{ height: "80vh" }}>
                        <div className="text-center">
                            <h2 className=" " style={{ fontFamily: "poppins", height: '70px', color: "white", fontWeight: "bold" }}>Welcome to
                                FriendMe 💬</h2>
                            <Button onClick={handleLogin} className="me-2" style={{ fontWeight: "900px", fontFamily: "poppins", height: '70px', backgroundColor: "#4CBB17", color: "white", borderRadius: "30px", borderColor: '#4CBB17' }}>Login</Button>
                            <Button onClick={handleRegister} style={{ fontWeight: "900px", fontFamily: "poppins", height: '70px', backgroundColor: "#4CBB17", color: "white", borderRadius: "40px", borderColor: '#4CBB17' }}>Register</Button>
                        </div>
                    </div>
                )}
            </Container>
        </div>
    );
}

