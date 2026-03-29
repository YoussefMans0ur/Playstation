import React, { useState } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";

export default function ChangePasswordModal({ user, show, onClose }) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUpdate = async () => {
    if (!oldPassword || !newPassword) {
      toast.error("Please fill in both fields");
      return;
    }

    setLoading(true);
    try {
      // تحقق من كلمة السر القديمة
      // مثال: نفترض إن عندنا endpoint: /Users/VerifyPassword
      const verifyRes = await api.post("/Users/VerifyPassword", {
        userId: user.id,
        password: oldPassword
      });

      if (!verifyRes.data.isValid) {
        toast.error("Old password is incorrect");
        setLoading(false);
        return;
      }

      // لو صح، غيّر الباسورد
      await api.post("/Users/ChangePassword", {
        userId: user.id,
        newPassword: newPassword
      });

      toast.success("Password updated successfully");
      onClose(); // قفل المودال
      setOldPassword("");
      setNewPassword("");

    } catch (err) {
      console.error(err);
      toast.error("Error updating password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onClose}>
      <Modal.Header closeButton>
        <Modal.Title>Change Password</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form>
          <Form.Group className="mb-3">
            <Form.Label>Old Password</Form.Label>
            <Form.Control
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Enter old password"
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>New Password</Form.Label>
            <Form.Control
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
            />
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>Close</Button>
        <Button variant="primary" onClick={handleUpdate} disabled={loading}>
          {loading ? "Updating..." : "Update Password"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
