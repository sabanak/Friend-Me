import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "react-bootstrap";

export default function Register() {
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password1: "",
        password2: "",
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };
    const [isLoading, setIsLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState(null);
    const navigate = useNavigate();
    const [error, setError] = useState(null)

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLoading) {
            return
        }

        setIsLoading(true);

        try {
            const response = await axios.post("https://django-react-nul2.onrender.com/api/register/", formData)
            console.log("Success!")
            navigate('/login')
            setSuccessMessage("Registration Successful!")
        }
        catch (error) {
            console.log("Error during registration!", error.response?.data);
            if (error.response && error.response.data) {
                Object.keys(error.response.data).forEach(field => {
                    const errorMessages = error.response.data[field];
                    if (errorMessages && errorMessages.length > 0) {
                        setError(errorMessages[0]);
                    }
                })
            }
        }
        finally {
            setIsLoading(false)
        }

    };
    return (
        <div className="card">
            {error && <p style={{ color: "red" }}>{error}</p>}
            {successMessage && <p style={{ color: "green" }}>{successMessage}</p>}
            <h2 style={{ color: "black", fontSize: "30px", fontFamily: "poppins", fontWeight: "bold" }}>Register</h2>
            <form>
                <label for="username" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}>Username</label>
                <br />
                <input className="form-control"
                    style={{border: 'none',boxShadow: '0 0 1px #4CBB17',outline: 'none'}}
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                ></input>{" "}
                <br />

                <label for="email" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}>Email</label>
                <br />
                <input className="form-control"
                    style={{border: 'none',boxShadow: '0 0 1px #4CBB17',outline: 'none'}}
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                ></input>{" "}
                <br />

                <label for="password" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}>Password</label>
                <br />
                <input className="form-control"
                    style={{border: 'none',boxShadow: '0 0 1px #4CBB17',outline: 'none'}}
                    type="password"
                    name="password1"
                    value={formData.password1}
                    onChange={handleChange}
                ></input>{" "}
                <br />

                <label for="password2" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}>Confirm Password</label>
                <br />
                <input className="form-control"
                    style={{border: 'none',boxShadow: '0 0 1px #4CBB17',outline: 'none'}}
                    type="password"
                    name="password2"
                    value={formData.password2}
                    onChange={handleChange}
                ></input>{" "}
                <br />

                <Button className="btn btn-primary" type="submit" disabled={isLoading} onClick={handleSubmit} style={{ fontFamily: "poppins", borderColor: '#4CBB17', backgroundColor: "#4CBB17", color: "white", borderRadius: "40px" }}>
                    Register
                </Button>
            </form>
            {/* Link to Register page */}
            <p className="mt-3" style={{ fontFamily: "poppins", fontSize: "14px" }}>
                Already have an account? <Link to="/login" style={{ color: "#009000" }}>Login</Link>
            </p>
        </div>
    );
}
