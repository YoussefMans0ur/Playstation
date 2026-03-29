import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Auth/Login";
import UsersList from "./components/Users/UsersList";
import Dashboard from "./components/Dashboard/Dashboard";
import Stations from "./components/Stations/StationsList";
import Sessions from "./components/Sessions/SessionsList";
import Layout from "./components/Layout/Layout";
import ItemList from "./components/Items/ItemList";
import CategoryList from "./components/Categories/CategoryList";
import MatchesList from "./components/Matches/MatchesList";
import Reservation from "./components/Reservation/Reservation";
import ManageShift from "./components/Shift/ManageShift";
import ShiftDetails from "./components/Shift/ShiftDetails";
import ShiftManager from "./components/Shift/ShiftManager";
import Shifts from "./components/Shift/Shifts";
import Footer from "./components/Footer/Footer";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function PrivateRoute({ children, roles, allowedUsers, user }) {
  const token = localStorage.getItem("token");

  if (!token || !user) {
    const onLoginPage = window.location.pathname === "/login";
    if (!onLoginPage) return <Navigate to="/login" />;
  }

  if (roles && user && !roles.includes(user.isAdmin ? "Admin" : "User"))
    return <Navigate to="/dashboard" />;

  if (allowedUsers && !allowedUsers.includes(user.id))
    return <Navigate to="/dashboard" />;

  return children;
}

function App() {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored && stored !== "undefined" ? JSON.parse(stored) : null;
  });

  const handleLogin = (newUser, token) => {
    localStorage.setItem("user", JSON.stringify(newUser));
    localStorage.setItem("token", token);
    setUser(newUser); // 🔑 يخلي كل components تتحدث فوراً
  };

  return (
    <Router>
      <Routes>
        {/* صفحة تسجيل الدخول */}
        <Route path="/login" element={<Login onLogin={handleLogin} />} />

        {/* Dashboard */}
        <Route
          path="/"
          element={
            <PrivateRoute roles={["Admin", "User"]} user={user}>
              <Layout user={user}><Dashboard /></Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute roles={["Admin", "User"]} user={user}>
              <Layout user={user}><Dashboard /></Layout>
            </PrivateRoute>
          }
        />

        {/* المحطات */}
        <Route
          path="/stations"
          element={
            <PrivateRoute roles={["Admin", "User"]} user={user}>
              <Layout user={user}><Stations /></Layout>
            </PrivateRoute>
          }
        />

        {/* الجلسات */}
        <Route
          path="/sessions"
          element={
            <PrivateRoute roles={["Admin", "User"]} user={user}>
              <Layout user={user}><Sessions user={user} /></Layout>
            </PrivateRoute>
          }
        />

        {/* المستخدمين */}
        <Route
          path="/users"
          element={
            <PrivateRoute roles={["Admin"]} user={user}>
              <Layout user={user}><UsersList /></Layout>
            </PrivateRoute>
          }
        />

        {/* الكاتيجوري */}
        <Route
          path="/categories"
          element={
            <PrivateRoute roles={["Admin"]} user={user}>
              <Layout user={user}><CategoryList /></Layout>
            </PrivateRoute>
          }
        />

        {/* المنتجات */}
        <Route
          path="/items"
          element={
            <PrivateRoute roles={["Admin"]} user={user}>
              <Layout user={user}><ItemList /></Layout>
            </PrivateRoute>
          }
        />

        {/* الحجز */}
        <Route
          path="/reservations"
          element={
            <PrivateRoute roles={["Admin","User"]} user={user}>
              <Layout user={user}><Reservation /></Layout>
            </PrivateRoute>
          }
        />

        {/* Matches */}
        <Route
          path="/matches"
          element={
            <PrivateRoute roles={["Admin","User"]} user={user}>
              <Layout user={user}><MatchesList /></Layout>
            </PrivateRoute>
          }
        />

        {/* Shift Manager */}
        <Route
          path="/shift-manager"
          element={
            <PrivateRoute roles={["Admin","User"]} user={user}>
              <Layout user={user}><ShiftManager user={user} /></Layout>
            </PrivateRoute>
          }
        />

        {/* Manage Shift */}
        <Route
          path="/manage-shift"
          element={
            <PrivateRoute roles={["Admin","User"]} user={user}>
              <Layout user={user}><ManageShift user={user} /></Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/shift-details"
          element={
            <PrivateRoute roles={["Admin","User"]} user={user}>
              <Layout user={user}><ShiftDetails user={user} /></Layout>
            </PrivateRoute>
          }
        />

        {/* Shifts */}
        <Route
          path="/shifts"
          element={
            <PrivateRoute roles={["Admin","User"]} user={user}>
              <Layout user={user}><Shifts /></Layout>
            </PrivateRoute>
          }
        />

        {/* أي رابط غلط */}
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>

      <ToastContainer position="top-right" className="me-4" autoClose={3000} />
      <Footer />
    </Router>
  );
}

export default App;
