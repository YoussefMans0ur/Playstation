// import React from "react";
// import { Navbar, Nav, Container, Dropdown } from "react-bootstrap";
// import { BiUserCircle } from "react-icons/bi";
// import { useNavigate } from "react-router-dom";

// export default function AppNavbar({ user }) {
//   const navigate = useNavigate();

//   const handleLogout = () => {
//     // Clear localStorage/token
//     localStorage.removeItem("token");
//     localStorage.removeItem("user");
//     navigate("/login");
//   };

//   return (
//     <Navbar expand="lg" variant="dark" className="app-navbar" sticky="top">
//       <Container>
//         <Navbar.Brand onClick={() => navigate("/dashboard")} style={{ cursor: "pointer" }}>
//           🎮 Game Center
//         </Navbar.Brand>
//         <Navbar.Toggle aria-controls="basic-navbar-nav" />
//         <Navbar.Collapse id="basic-navbar-nav">
//           <Nav className="me-auto">
//             <Nav.Link onClick={() => navigate("/dashboard")}>Dashboard</Nav.Link>
//             <Nav.Link onClick={() => navigate("/stations")}>Stations</Nav.Link>
//             <Nav.Link onClick={() => navigate("/sessions")}>Sessions</Nav.Link>
//             <Nav.Link onClick={() => navigate("/reservations")}>Reservations</Nav.Link>
//             <Nav.Link onClick={() => navigate("/matches")}>Matches</Nav.Link>
//             {user?.isAdmin && <>
//               <Nav.Link onClick={() => navigate("/users")}>Users</Nav.Link>
//               <Nav.Link onClick={() => navigate("/categories")}>Categories</Nav.Link>
//               <Nav.Link onClick={() => navigate("/items")}>Items</Nav.Link>
//             </>}
//           </Nav>
//           <Dropdown align="end">
//             <Dropdown.Toggle variant="dark" id="dropdown-user">
//               <BiUserCircle size={24} className="me-2" />
//               {user?.username || "User"}
//             </Dropdown.Toggle>

//             <Dropdown.Menu>
//               <Dropdown.Item onClick={handleLogout}>Logout</Dropdown.Item>
//             </Dropdown.Menu>
//           </Dropdown>
//         </Navbar.Collapse>
//       </Container>
//     </Navbar>
//   );
// }

import React, { useState } from "react";
import { Navbar, Nav, Container, Dropdown } from "react-bootstrap";
import { BiUserCircle } from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import ChangePasswordModal from "../Modals/ChangePasswordModal";


export default function AppNavbar({ user }) {
  const navigate = useNavigate();

  const [showChangePwd, setShowChangePwd] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // قائمة الروابط مع الرولات أو allowedUsers
  const links = [
    { name: "Dashboard", path: "/dashboard", roles: ["Admin", "User"] },
    { name: "Manage Shift", path: "/manage-shift", roles: ["Admin", "User"] },
    { name: "Stations", path: "/stations", roles: ["Admin"] },
    { name: "Sessions", path: "/sessions", roles: ["Admin", "User"] },
    { name: "Reservations", path: "/reservations", roles: ["Admin", "User"] },
    { name: "Matches", path: "/matches", roles: ["Admin", "User"] },
    { name: "Users", path: "/users", roles: ["Admin"] },
    { name: "Categories", path: "/categories", roles: ["Admin"] },
    { name: "Items", path: "/items", roles: ["Admin"] },
    { name: "Shift Details", path: "/shift-details", roles: ["Admin", "User"] },
    { name: "Shift Report", path: "/shifts", roles: ["Admin", "User"] },
    // مثال: صفحة خاصة بمستخدم معين
    { name: "Special", path: "/special", allowedUsers: [5] },
  ];

  return (
    
    <Navbar expand="lg" variant="dark" className="app-navbar" sticky="top">
      <Container>
        <Navbar.Brand onClick={() => navigate("/dashboard")} style={{ cursor: "pointer" }}>
          🎮 Classico
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            {links.map(link => {
              // تحقق من الرولات
              const hasRole = link.roles?.includes(user.isAdmin ? "Admin" : "User");
              // تحقق من allowedUsers
              const hasUser = link.allowedUsers?.includes(user.id) ?? true;

              if (!hasRole || !hasUser) return null; // مش مسموح، مش يظهر

              return (
                <Nav.Link key={link.path} onClick={() => navigate(link.path)}>
                  {link.name}
                </Nav.Link>
              );
            })}
          </Nav>

          <Dropdown align="end">
            <Dropdown.Toggle variant="dark" id="dropdown-user">
              <BiUserCircle size={24} className="me-2" />
              {user?.name || "User"}
            </Dropdown.Toggle>

            <Dropdown.Menu>
          <Dropdown.Item onClick={() => setShowChangePwd(true)}>Change Password</Dropdown.Item>
          <Dropdown.Item onClick={() => {
            localStorage.clear();
            sessionStorage.clear();
            navigate("/login");
          }}>Logout</Dropdown.Item>
        </Dropdown.Menu>
          </Dropdown>
          <ChangePasswordModal
        user={user}
        show={showChangePwd}
        onClose={() => setShowChangePwd(false)}
      />
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
