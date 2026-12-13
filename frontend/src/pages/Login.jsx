import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import AuthField from "./AuthField";

const API = "https://django-react-nul2.onrender.com/api";
const LOGIN_URL = `${API}/login/`; // <-- confirm this matches your urls.py

export default function Login() {
    const [formData, setFormData] = useState({ email: "", password: "" }); // USERNAME_FIELD is "email"
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        if (error) setError(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLoading) return;
        setIsLoading(true);
        setError(null);

        try {
            const res = await axios.post(LOGIN_URL, formData);
            const d = res.data || {};
            const access = d.access || d.access_token || d.token || d.tokens?.access || d.data?.access;
            const refresh = d.refresh || d.refresh_token || d.tokens?.refresh || d.data?.refresh;

            if (!access) {
                console.log("LOGIN RESPONSE:", d);
                setError(`Login worked but no access token was found. Response keys: ${Object.keys(d).join(", ") || "(empty)"}`);
                return;
            }

            localStorage.setItem("accessToken", access);
            if (refresh) localStorage.setItem("refreshToken", refresh);
            navigate("/");
        } catch (err) {
            const data = err.response?.data;
            setError(
                data?.detail || data?.error || data?.non_field_errors?.[0] ||
                (err.response ? "Invalid email or password." : "Could not reach the server. Please try again.")
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fm-auth-split">
            <div className="fm-auth-brand">
                <h1>Friend<span>Me</span></h1>
                <p>Connect with friends. Chat in real time.</p>
                <div className="fm-features"><div>⚡ Real-time chat</div><div>🤝 Friend requests</div><div>🔔 Instant alerts</div></div>
            </div>
            <div className="fm-auth-form">
                <div className="fm-auth-card">
                    <div className="fm-logo">FriendMe</div>
                <h2>Welcome back</h2>
                <p className="fm-auth-sub">Login to continue chatting 👋</p>

                {error && <div className="fm-alert error">{error}</div>}

                <form onSubmit={handleSubmit} noValidate>
                    <AuthField label="Email" name="email" type="email" value={formData.email} onChange={handleChange} autoComplete="email" />
                    <AuthField label="Password" name="password" type="password" value={formData.password} onChange={handleChange} autoComplete="current-password" />
                    <button className="fm-btn block" type="submit" disabled={isLoading}>
                        {isLoading ? "Logging in..." : "Login"}
                    </button>
                </form>

                <p className="fm-auth-switch">
                    New here? <Link to="/register">Create an account</Link>
                </p>
                </div>
            </div>
        </div>
    );
}
