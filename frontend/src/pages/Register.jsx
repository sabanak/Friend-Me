import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import AuthField from "./AuthField";

const API = "https://django-react-nul2.onrender.com/api";
const FIELDS = ["username", "email", "password1", "password2"];

export default function Register() {
    const [formData, setFormData] = useState({ username: "", email: "", password1: "", password2: "" });
    const [errors, setErrors] = useState({}); // per-field messages
    const [formError, setFormError] = useState(null); // general message
    const [success, setSuccess] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLoading) return;

        setFormError(null);
        if (formData.password1 !== formData.password2) {
            setErrors({ password2: "Passwords do not match." });
            return;
        }

        setErrors({});
        setIsLoading(true);
        try {
            await axios.post(`${API}/register/`, formData);
            setSuccess("Registration successful! Redirecting to login...");
            setTimeout(() => navigate("/login"), 1200);
        } catch (error) {
            const data = error.response?.data;
            if (data && typeof data === "object") {
                const fieldErrors = {};
                let general = null;
                Object.entries(data).forEach(([key, value]) => {
                    const msg = Array.isArray(value) ? value[0] : String(value);
                    if (FIELDS.includes(key)) fieldErrors[key] = msg;
                    else general = msg; // e.g. non_field_errors
                });
                setErrors(fieldErrors);
                setFormError(general);
            } else {
                setFormError("Could not reach the server. Please try again.");
            }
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
                <h2>Create account</h2>
                <p className="fm-auth-sub">Join FriendMe and start chatting 💬</p>

                {formError && <div className="fm-alert error">{formError}</div>}
                {success && <div className="fm-alert success">{success}</div>}

                <form onSubmit={handleSubmit} noValidate>
                    <AuthField label="Username" name="username" value={formData.username} onChange={handleChange} error={errors.username} autoComplete="username" />
                    <AuthField label="Email" name="email" type="email" value={formData.email} onChange={handleChange} error={errors.email} autoComplete="email" />
                    <AuthField label="Password" name="password1" type="password" value={formData.password1} onChange={handleChange} error={errors.password1} autoComplete="new-password" />
                    <AuthField label="Confirm password" name="password2" type="password" value={formData.password2} onChange={handleChange} error={errors.password2} autoComplete="new-password" />

                    <button className="fm-btn block" type="submit" disabled={isLoading || !!success}>
                        {isLoading ? "Creating account..." : "Register"}
                    </button>
                </form>

                <p className="fm-auth-switch">
                    Already have an account? <Link to="/login">Login</Link>
                </p>
                </div>
            </div>
        </div>
    );
}
