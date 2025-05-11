import { useEffect, useState } from 'react';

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


        const isProduction = process.env.NODE_ENV === 'production';
        const backendHost = isProduction
            ? 'wss://django-react-nul2.onrender.com'
            : 'ws://localhost:8000';

        const ws = new WebSocket(`${backendHost}/ws/chat/${roomName}/?token=${token}`);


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
                        <div key={i} className={`d-flex ${msg.sender === currentUser ? 'justify-content-end' : 'justify-content-start'} mb-2`}>
                            <div className={`p-2 rounded ${msg.sender === currentUser ? 'bg-primary text-white' : 'bg-light'}`}>
                                <strong>{msg.sender}:</strong> {msg.message}
                            </div>
                        </div>
                    ))}
                </div>
                <div className="card-footer d-flex">
                    <input
                        type="text"
                        className="form-control me-2"
                        placeholder="Type your message..."
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    />
                    <button className="btn btn-primary" onClick={sendMessage}>Send</button>
                </div>
            </div>
        </div>
    );
}

export default ChatBox;
