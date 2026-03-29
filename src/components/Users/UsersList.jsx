import { useEffect, useState } from "react";
import api from "../../api/axiosConfig";
import UserForm from "./UserForm";
import { Modal, Button } from "react-bootstrap";
import { toast } from "react-toastify";

export default function UsersList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
const [userToDelete, setUserToDelete] = useState(null);


  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/Users", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await api.delete(`/Users/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchUsers();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container py-5">
      <h2 className="mb-4 text-center text-info">Users <i className="bi bi-people-fill"></i></h2>
      <Button className="mb-3 btn-primary" onClick={() => { setEditUser(null); setShowModal(true); }}>
        Add User <i className="bi bi-person-plus"></i>
      </Button>

      {loading ? <p>Loading...</p> :
        <table className="table table-dark table-striped">
          <thead>
            <tr>
              <th>Id</th>
              <th>Username</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.username}</td>
                <td>{u.isAdmin ? "Admin" : "User"}</td>
                <td>
                  <Button className="btn-sm btn-warning me-2" onClick={() => { setEditUser(u); setShowModal(true); }}>
                    <i className="bi bi-pencil-square"></i>
                  </Button>
                 
                  <Button 
                    className="btn-sm btn-danger" 
                    onClick={() => {
                      setUserToDelete(u);  // حدد مين عايز تمسحه
                      setShowDeleteModal(true);
                    }}
                  >
                    <i className="bi bi-trash"></i>
                  </Button>

                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>{editUser ? "Edit User" : "Add User"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <UserForm
            user={editUser}
            onClose={() => { setShowModal(false); fetchUsers(); }}
          />
        </Modal.Body>
      </Modal>
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
  <Modal.Header closeButton>
    <Modal.Title>⚠️ Confirm Delete</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    هل أنت متأكد أنك تريد حذف المستخدم "{userToDelete?.username}"؟
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>Cancel</Button>
    <Button variant="danger" onClick={async () => {
      try {
        await api.delete(`/Users/${userToDelete.id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });
        toast.success(`✅ User "${userToDelete.username}" deleted successfully!`);
        setShowDeleteModal(false);
        fetchUsers(); // refresh list
      } catch (err) {
        console.error(err);
        toast.error("❌ Error deleting user");
      }
    }}>
      Confirm Delete
    </Button>
  </Modal.Footer>
</Modal>

    </div>
  );
}
