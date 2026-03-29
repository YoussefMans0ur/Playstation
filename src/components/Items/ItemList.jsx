import React, { useState, useEffect } from "react";
import { Button, Modal } from "react-bootstrap";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";
import ItemForm from "./ItemForm";

export default function ItemList() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [showItemModal, setShowItemModal] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const [deleteModal, setDeleteModal] = useState({ show: false, item: null });


  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await api.get("/items");
      setItems(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get("/category");
      setCategories(res.data);
    } catch (error) {
      console.error(error);
    }
  };

const handleConfirmDelete = async () => {
  try {
    await api.delete(`/items/${deleteModal.item.id}`);
    setItems(items.filter(i => i.id !== deleteModal.item.id));
    setDeleteModal({ show: false, item: null });

    // 🔔 Toast بعد الحذف
    toast.success(`✔️ Item "${deleteModal.item.name}" deleted successfully!`);
  } catch (error) {
    console.error(error);
    toast.error("❌ Failed to delete item.");
  }
};

  const filteredItems = items.filter(i =>
    selectedCategory ? i.categoryName === selectedCategory : true
    );



  return (
    <div className="p-3">
      <h3 className="mb-3 fw-bold text-info text-center">Items</h3>

      {/* Filters & Add Item Button */}
      <div className="d-flex mb-3 ">
        <select
          className="form-select w-auto me-2"
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.name}>{cat.name}</option>
          ))}
        </select>

        <Button
          onClick={() => { setEditItem(null); setShowItemModal(true); }}
        >
          ➕ Add New Item
        </Button>
      </div>

      {/* Items Table */}
      <table className="table table-striped table-hover text-center">
        <thead className="table-dark">
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Category</th>
            <th>Price</th>
            <th>Special Price</th>
            <th>Quantity</th>
            <th className="text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredItems.map(item => (
            <tr key={item.id}>
              <td>{item.id}</td>
              <td>{item.name}</td>
              <td>{item.categoryName}</td>
              <td>${item.price.toFixed(2)}</td>
              <td>${item.specialPrice?.toFixed(2)}</td>
              {/* <td>{item.quantity}</td> */}
             <td className={
                    item.quantity === 0 ? 'bg-danger text-white' :
                    item.quantity < item.minQuantity ? 'bg-warning' : ''
                  }>
                {item.quantity}
              </td>


              <td className="text-center">
                <Button
                  className="btn-sm btn-warning me-2"
                  onClick={() => { setEditItem(item); setShowItemModal(true); }}
                >
                  Edit
                </Button>
                <Button
                  className="btn-sm btn-danger"
                  onClick={() => setDeleteModal({ show: true, item })}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Item Modal */}
      {showItemModal && (
        <ItemForm
          show={showItemModal}
          onClose={() => setShowItemModal(false)}
          fetchItems={fetchItems}
          editItem={editItem}
          categories={categories}
        />
      )}

      <Modal
  show={deleteModal.show}
  onHide={() => setDeleteModal({ show: false, item: null })}
  centered
>
  <Modal.Header closeButton>
    <Modal.Title>⚠️ Confirm Delete</Modal.Title>
  </Modal.Header>
  <Modal.Body className="text-center">
    <p>Are you sure you want to delete the item: <strong>{deleteModal.item?.name}</strong>?</p>
    <p>This action cannot be undone.</p>
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={() => setDeleteModal({ show: false, item: null })}>
      Cancel
    </Button>
    <Button variant="danger" onClick={handleConfirmDelete}>
      Delete
    </Button>
  </Modal.Footer>
</Modal>

    </div>
  );
}
