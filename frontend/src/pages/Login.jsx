// import React, { useState } from "react";
// import axios from "axios";
// import { useNavigate, Link } from "react-router-dom";
// import { Button } from "react-bootstrap";
// export default function Login() {
//     const [formData, setFormData] = useState({
//         email: "",
//         password: ""
//     })


//     const handleChange = (e) => {
//         setFormData({
//             ...formData,
//             [e.target.name]: e.target.value,
//         });
//     };
//     const [isLoading, setIsLoading] = useState(false);
//     const [successMessage, setSuccessMessage] = useState(null);
//     const navigate = useNavigate();
//     const [error, setError] = useState(null)
//     const handleSubmit = async (e) => {
//         e.preventDefault();
//         if (isLoading) {
//             return
//         }

//         setIsLoading(true);

//         try {
//             const response = await axios.post("http://127.0.0.1:8000/api/login/", formData)

//             console.log("Success!", response.data)
//             navigate('/')
//             setSuccessMessage("Login Successful!")
//             localStorage.setItem("accessToken", response.data.access);
//             console.log("Access Token:", localStorage.getItem("accessToken"));

//             localStorage.setItem("refreshToken", response.data.refresh);
//             // localStorage.setItem("username", response.data.user.username);
//             // Optionally save username
//             //localStorage.setItem("username", username);



//         }
//         catch (error) {
//             console.log("Error during Login!", error.response ? error.response.data : error.message);

//             if (error.response && error.response.data) {
//                 Object.keys(error.response.data).forEach(field => {
//                     const errorMessages = error.response.data[field];
//                     if (errorMessages && errorMessages.length > 0) {
//                         setError(errorMessages[0]);
//                     }
//                 })
//             }
//         }
//         finally {
//             setIsLoading(false)
//         }

//     };

//     return (
//         <div className="card" style={{ backgroundColor: "", }}>
//             {error && <p style={{ color: "red" }}>{error}</p>}
//             {successMessage && <p style={{ color: "green" }}>{successMessage}</p>}
//             <h2 style={{ color: "black", fontSize: "30px", fontFamily: "poppins", fontWeight: "bold" }}>Login</h2>
//             <form onSubmit={handleSubmit}>

//                 <label htmlFor="email" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}> Email</label>
//                 <br />
//                 <input className="form-control"
//                     type="email"
//                     name="email"
//                     value={formData.email}
//                     onChange={handleChange}
//                 ></input>{" "}
//                 <br />

//                 <label htmlFor="password" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}>Password</label>

//                 <input className="form-control password"
//                     type="password"
//                     name="password"
//                     value={formData.password}
//                     onChange={handleChange}
//                 ></input>{" "}

//                 <br />

//                 <Button className="btn btn-primary" type="submit" disabled={isLoading} style={{ fontFamily: "poppins", borderColor: 'green', backgroundColor: "green", color: "white", borderRadius: "40px" }}>
//                     Login
//                 </Button>
//             </form>
//             {/* Link to Register page */}
//             <p className="mt-3" style={{ fontFamily: "poppins", fontSize: "14px" }}>
//                 Don’t have an account? <Link to="/register">Register</Link>
//             </p>
//         </div>
//     )
// }


import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "react-bootstrap";

export default function Login() {
    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [isLoading, setIsLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState(null);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isLoading) {
            return; // Prevent multiple submissions
        }

        setIsLoading(true);

        try {
            const response = await axios.post("http://127.0.0.1:8000/api/login/", formData);

            console.log("Success!", response.data);

            // Access the tokens in the response
            const accessToken = response.data.tokens.access;
            const refreshToken = response.data.tokens.refresh;

            // Save tokens to localStorage if available
            if (accessToken) {
                localStorage.setItem("accessToken", accessToken);
                console.log("Access Token:", localStorage.getItem("accessToken"));
            } else {
                console.error("Access token is undefined");
            }

            if (refreshToken) {
                localStorage.setItem("refreshToken", refreshToken);
            }

            // Optionally save the username (if needed for further use)
            const username = response.data.username;
            localStorage.setItem("username", username);

            // Redirect to the home page or any other page after successful login
            setSuccessMessage("Login Successful!");
            navigate('/');

        } catch (error) {
            console.log("Error during Login!", error.response ? error.response.data : error.message);

            // Handle error messages from the backend
            if (error.response && error.response.data) {
                Object.keys(error.response.data).forEach(field => {
                    const errorMessages = error.response.data[field];
                    if (errorMessages && errorMessages.length > 0) {
                        setError(errorMessages[0]);
                    }
                });
            } else {
                setError("An unknown error occurred.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="card" style={{ backgroundColor: "" }}>
            {error && <p style={{ color: "red" }}>{error}</p>}
            {successMessage && <p style={{ color: "green" }}>{successMessage}</p>}
            <h2 style={{ color: "black", fontSize: "30px", fontFamily: "poppins", fontWeight: "bold" }}>Login</h2>
            <form onSubmit={handleSubmit}>

                <label htmlFor="email" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}>
                    Email
                </label>
                <br />
                <input
                    className="form-control"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                />
                <br />

                <label htmlFor="password" style={{ float: "left", color: "black", fontFamily: "poppins", fontWeight: "500" }}>
                    Password
                </label>
                <input
                    className="form-control password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                />
                <br />

                <Button
                    className="btn btn-primary"
                    type="submit"
                    disabled={isLoading}
                    style={{
                        fontFamily: "poppins",
                        borderColor: "green",
                        backgroundColor: "green",
                        color: "white",
                        borderRadius: "40px"
                    }}
                >
                    {isLoading ? "Logging in..." : "Login"}
                </Button>
            </form>

            {/* Link to Register page */}
            <p className="mt-3" style={{ fontFamily: "poppins", fontSize: "14px" }}>
                Don’t have an account? <Link to="/register">Register</Link>
            </p>
        </div>
    );
}
