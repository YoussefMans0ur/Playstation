import { useState, useEffect } from "react";
import api from "../../api/axiosConfig";
import { Button, Form } from "react-bootstrap";
import { toast } from "react-toastify";


export default function UserForm({ user, onClose }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setUsername(user.username);
      setIsAdmin(user.isAdmin);
    }
  }, [user]);

  const handleSubmit = async (e) => {
  e.preventDefault();
  const payload = { Id: user?.id, Name: name, Username: username, IsAdmin: isAdmin }; // لو update
  console.log("PAYLOAD SENT:", payload);

  try {
    const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
    if (user) {
      await api.put(`/Users/${user.id}`, payload, { headers });
      toast.success("✅ User updated successfully!"); // ← هنا بنعمل toast
    } else {
      await api.post("/Users", payload, { headers });
      toast.success("✅ User added successfully!");
    }
    onClose();
  } catch (err) {
    console.error("SAVE ERROR:", err.response || err);
    toast.error(err.response?.data || "Error saving user");
  }
};



  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3">
        <Form.Label>Name</Form.Label>
        <Form.Control
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Username</Form.Label>
        <Form.Control
          type="text"
          value={username}
          onChange={e => setUsername(e.target.value)}
          required
        />
      </Form.Group>

      <Form.Group className="mb-3 form-check">
        <Form.Check
          type="checkbox"
          label="Admin"
          checked={isAdmin}
          onChange={e => setIsAdmin(e.target.checked)}
        />
      </Form.Group>

      <Button type="submit" className="btn-primary w-100">
        {user ? "Update User" : "Add User"} <i className="bi bi-save"></i>
      </Button>
    </Form>
  );
}
