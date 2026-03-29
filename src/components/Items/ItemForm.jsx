import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import api from "../../api/axiosConfig";
import { toast } from "react-toastify";

export default function ItemForm({ show, onClose, fetchItems, editItem, categories }) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [specialPrice, setSpecialPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [minQuantity, setMinQuantity] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  useEffect(() => {
    if (editItem) {
      setName(editItem.name);
      setCategoryId(editItem.categoryId || ""); 
      setPrice(editItem.price);
      setSpecialPrice(editItem.specialPrice || ""); // ✅
      setQuantity(editItem.quantity);
      setMinQuantity(editItem.minQuantity || "");
    } else {
      setName("");
      setCategoryId("");
      setPrice("");
      setSpecialPrice("");
      setQuantity("");
      setMinQuantity("");
    }
    setShowAlert(false);
  }, [editItem, show]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // تحقق من التكرار
    const allItems = await api.get("/items");
    const duplicate = allItems.data.find(
      (i) => i.name.toLowerCase() === name.trim().toLowerCase() && (!editItem || i.id !== editItem.id)
    );
    if (duplicate) {
      setShowAlert(true);
      return;
    }

    const data = {
      name: name.trim(),
      categoryId: parseInt(categoryId),
      price: parseFloat(price),
      quantity: parseInt(quantity),
      minQuantity: parseInt(minQuantity),
      specialPrice: specialPrice ? parseFloat(specialPrice) : null // لو مش موجود يبقى null
    };

    try {
      if (editItem) {
        await api.put(`/items/${editItem.id}`, data);
        toast.success(`✔️ Item "${name}" updated successfully!`); // ✅ Toast بعد التحديث
      } else {
        await api.post("/items", data);
        toast.success(`✔️ Item "${name}" added successfully!`); // ✅ Toast بعد الإضافة
      }

      fetchItems();
      onClose();
    } catch (error) {
      console.error(error);
      toast.error("❌ Something went wrong!");
    }
  };

  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{editItem ? "Edit Item" : "Add New Item"}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {showAlert && <div className="alert alert-danger">Item already exists!</div>}

          <Form.Group className="mb-3">
            <Form.Label>Name</Form.Label>
            <Form.Control type="text" required value={name} onChange={e => setName(e.target.value)} />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Category</Form.Label>
            <Form.Select required value={categoryId} onChange={e => setCategoryId(e.target.value)}>
              <option value="">Select Category</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Price ($)</Form.Label>
            <Form.Control type="number" step="0.01" required value={price} onChange={e => setPrice(e.target.value)} />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Special Price ($)</Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              value={specialPrice}
              onChange={e => setSpecialPrice(e.target.value)}
              placeholder="Optional"
            />
          </Form.Group>


          <Form.Group className="mb-3">
            <Form.Label>Quantity</Form.Label>
            <Form.Control type="number" required value={quantity} onChange={e => setQuantity(e.target.value)} />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Min Quantity</Form.Label>
            <Form.Control type="number" required value={minQuantity} onChange={e => setMinQuantity(e.target.value)} />
          </Form.Group>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button type="submit" variant="primary">{editItem ? "Update" : "Add"}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
