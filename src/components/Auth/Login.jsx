import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axiosConfig";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await api.post("/Users/Login", {
        Username: username,
        Password: password,
      });

      const { token, user } = response.data;

      if (!token || !user) {
        setError("Login succeeded but server returned no token/user.");
        return;
      }

      // 🔑 نحدث App state فوراً
      onLogin(user, token);

      // navigate للداشبورد
      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.log("LOGIN ERROR RESPONSE:", err.response);
      if (err.response && err.response.data) {
        const msg = typeof err.response.data === "string"
          ? err.response.data
          : (err.response.data.title || JSON.stringify(err.response.data));
        setError(msg);
      } else {
        setError("Login failed. Please try again.");
      }
    }
  };


  return (
    <div className="d-flex justify-content-center align-items-center vh-100"
         style={{ background: "linear-gradient(135deg, #0d1117 0%, #1f2937 100%)" }}>
      <div className="card shadow-lg border-0" style={{ width: "400px", borderRadius: "20px", background: "#161b22", color: "#fff" }}>
        <div className="card-body p-4">
          <h3 className="text-center mb-4 text-info fw-bold">🎮 Welcome to Classico</h3>
          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label className="form-label text-light">Username</label>
              <input type="text" className="form-control bg-dark text-white border-secondary"
                     value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
            <div className="mb-3">
              <label className="form-label text-light">Password</label>
              <input type="password" className="form-control bg-dark text-white border-secondary"
                     value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {error && <div className="alert alert-danger py-2 text-center">{error}</div>}

            <button className="btn btn-info w-100 fw-bold text-white mt-2" type="submit" style={{ borderRadius: "12px" }}>
              Login
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
