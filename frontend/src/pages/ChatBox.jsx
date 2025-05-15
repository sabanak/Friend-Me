import { useEffect, useState } from 'react';
import { Button } from "react-bootstrap";

function ChatBox({ currentUser, otherUsername }) {
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState('');
    const [socket, setSocket] = useState(null);
    const token = localStorage.getItem("accessToken");
    const roomName = [currentUser, otherUsername].sort().join("_");

    // 🔄 Fetch chat history when switching friends
    useEffect(() => {
        const fetchMessages = async () => {
            const response = await fetch(`https://django-react-nul2.onrender.com/api/messages/${otherUsername}/`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setMessages(data);
            } else {
                console.error("Failed to load messages");
            }
        };

        if (otherUsername && token) {
            fetchMessages();
        }
    }, [otherUsername, token]);

    // 🔌 Open WebSocket connection on user switch
    useEffect(() => {
        if (!token || !currentUser || !otherUsername) return;

        // const ws = new WebSocket(`ws://localhost:8000/ws/chat/${roomName}/?token=${token}`);
        const ws = new WebSocket(`wss://django-react-nul2.onrender.com/ws/chat/${roomName}/?token=${token}`);


        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            setMessages(prev => [...prev, data]);
        };

        ws.onclose = () => {
            console.log("WebSocket closed");
        };

        setSocket(ws);

        return () => {
            ws.close(); // Close when component unmounts or otherUsername changes
            setSocket(null);
        };
    }, [roomName, token, currentUser, otherUsername]);

    const sendMessage = () => {
        if (socket && message.trim()) {
            socket.send(JSON.stringify({ message }));
            setMessage('');
        }
    };

    return (
        <div className="container mt-4">
            <div className="card">
                <div className="card-body overflow-auto" style={{ height: '300px' }}>
                    {messages.map((msg, i) => (
                        <div key={i} className={`d-flex ${msg.sender === currentUser ? 'justify-content-end' : 'justify-content-start'} mb-2`} >
                           <div className={`p-2 rounded ${msg.sender === currentUser ? 'bg-#4CBB17 text-white' : 'bg-light'}`} style={{ backgroundColor: "#4CBB17", borderColor: "#4CBB17 !important" }}>
                               <strong>{msg.sender}:</strong> {msg.message}
                           </div>
                        </div>
                    ))}
                </div>
                <div className="card-footer d-flex">
                    <input
                        type="text"
                        style={{border: 'none',boxShadow: '0 0 1px #4CBB17',outline: 'none'}}
                        className="form-control me-2"
                        placeholder="Type your message..."
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    />
                    <Button className="btn btn-primary" onClick={sendMessage} style={{ fontWeight: "900px", fontFamily: "poppins",  backgroundColor: "#4CBB17", color: "white", borderColor: '#4CBB17' }}>Send</Button>
                </div>
            </div>
            <footer>
        <p  style={{ fontFamily: "poppins",fontWeight:"bold",color: "white"}} >© 2025 Sabana K K. All rights reserved.</p>
      </footer>
        </div>
    );
}

export default ChatBox;
