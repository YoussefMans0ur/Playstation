import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";

export default function CategoryForm({ show, onClose, fetchCategories, editCategory }) {
  const [name, setName] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  useEffect(() => {
    if (editCategory) {
      setName(editCategory.name);
    } else {
      setName("");
    }
    setShowAlert(false);
  }, [editCategory, show]);

 const handleSubmit = async (e) => {
  e.preventDefault();

  // duplicate check
  const allCategories = await api.get("/category");
  const duplicate = allCategories.data.find(
    (c) => c.name.toLowerCase().trim() === name.toLowerCase().trim() && (!editCategory || c.id !== editCategory.id)
  );
  if (duplicate) {
    setShowAlert(true);
    return;
  }

  const data = { name: name.trim() };

  try {
    if (editCategory) {
      await api.put(`/category/${editCategory.id}`, data);
      toast.success(`✔️ Category "${name}" updated successfully!`); // ✅ Toast بعد التحديث
    } else {
      await api.post("/category", data);
      toast.success(`✔️ Category "${name}" added successfully!`); // ✅ Toast بعد الإضافة
    }
    fetchCategories();
    onClose();
  } catch (error) {
    console.error(error);
    toast.error("❌ Something went wrong!");
  }
};

  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{editCategory ? "Edit Category" : "Add New Category"}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {showAlert && <div className="alert alert-danger">Category already exists!</div>}

          <Form.Group className="mb-3">
            <Form.Label>Name</Form.Label>
            <Form.Control
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </Form.Group>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button type="submit" variant="primary">{editCategory ? "Update" : "Add"}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
