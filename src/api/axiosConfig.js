// src/api/axiosConfig.js
import axios from "axios";

const api = axios.create({
  // baseURL: "https://localhost:7205/api", // << عدّل هنا لو الباك شغال بport تاني
  baseURL: "http://playstation.runasp.net/api", // << عدّل هنا لو الباك شغال بport تاني
  headers: {
    "Content-Type": "application/json"
  }
});

// optional: attach token automatically if موجود
api.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
