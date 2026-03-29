import React from "react";
import { Navigate } from "react-router-dom";
import AppNavbar from "../Navbar/Navbar";

function Layout({ children }) {
  let user = null;
  const storedUser = localStorage.getItem("user");
  if (storedUser && storedUser !== "undefined") {
    try {
      user = JSON.parse(storedUser);
    } catch {
      user = null;
    }
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  return (
    <>
      <AppNavbar user={user} />
      <main className="container mt-4 mb-5">{children}</main>
    </>
  );
}

export default Layout;
