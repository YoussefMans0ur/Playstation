import React, { useState, useEffect } from "react";
import { Button, Collapse, Modal } from "react-bootstrap";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";
import CategoryForm from "./CategoryForm";

export default function CategoryList() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [expandedCategory, setExpandedCategory] = useState(null);

  const [deleteModal, setDeleteModal] = useState({ show: false, category: null });

  useEffect(() => {
    fetchCategories();
    fetchItems();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get("/category");
      setCategories(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchItems = async () => {
    try {
      const res = await api.get("/items");
      setItems(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  // 🔥 Confirm delete function
  const handleConfirmDelete = async () => {
    try {
      await api.delete(`/category/${deleteModal.category.id}`);
      setCategories(categories.filter(c => c.id !== deleteModal.category.id));
      toast.success(`✔️ Category "${deleteModal.category.name}" deleted successfully!`);
      setDeleteModal({ show: false, category: null });
    } catch (error) {
      console.error(error);
      toast.error("❌ Failed to delete category.");
    }
  };

  return (
    <div className="p-3">
      <h3 className="mb-3 text-info fw-bold text-center">Categories</h3>

      <div className="d-flex mb-3">
        <Button
          className="me-auto"
          onClick={() => { setEditCategory(null); setShowModal(true); }}
        >
          ➕ Add New Category
        </Button>
      </div>

      <table className="table table-striped table-hover">
        <thead className="table-dark">
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th className="text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {categories.map(cat => {
            const catItems = items.filter(i => i.categoryId === cat.id);
            return (
              <React.Fragment key={cat.id}>
                <tr
                  onClick={() => setExpandedCategory(expandedCategory === cat.id ? null : cat.id)}
                  style={{ cursor: "pointer" }}
                >
                  <td>{cat.id}</td>
                  <td>{cat.name}</td>
                  <td className="text-center">
                    <Button
                      className="btn-sm btn-warning me-2"
                      onClick={(e) => { e.stopPropagation(); setEditCategory(cat); setShowModal(true); }}
                    >
                      Edit
                    </Button>
                    <Button
                      className="btn-sm btn-danger"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setDeleteModal({ show: true, category: cat }); 
                      }}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>

                {/* Expandable row */}
                <tr>
                  <td colSpan={3} className="p-0 border-0">
                    <Collapse in={expandedCategory === cat.id}>
                      <div className="p-2 bg-light">
                        {catItems.length > 0 ? (
                          <table className="table table-sm mb-0">
                            <thead>
                              <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Price</th>
                                <th>Quantity</th>
                              </tr>
                            </thead>
                            <tbody>
                              {catItems.map(item => (
                                <tr key={item.id}>
                                  <td>{item.id}</td>
                                  <td>{item.name}</td>
                                  <td>${item.price.toFixed(2)}</td>
                                  <td>{item.quantity}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <p className="m-0">No items in this category.</p>
                        )}
                      </div>
                    </Collapse>
                  </td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>

      {/* Category Form Modal */}
      {showModal && (
        <CategoryForm
          show={showModal}
          onClose={() => setShowModal(false)}
          fetchCategories={fetchCategories}
          editCategory={editCategory}
        />
      )}

      {/* 🔥 Confirm Delete Modal */}
      <Modal
        show={deleteModal.show}
        onHide={() => setDeleteModal({ show: false, category: null })}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>⚠️ Confirm Delete</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
          <p>Are you sure you want to delete the category: <strong>{deleteModal.category?.name}</strong>?</p>
          <p>This action cannot be undone.</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setDeleteModal({ show: false, category: null })}>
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
