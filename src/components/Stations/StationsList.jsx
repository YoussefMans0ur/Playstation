import { useEffect, useState } from "react";
import api from "../../api/axiosConfig";
import StationForm from "./StationForm";
import { Modal, Button } from "react-bootstrap";

export default function StationsList() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editStation, setEditStation] = useState(null);

  const fetchStations = async () => {
    setLoading(true);
    try {
      const res = await api.get("/Stations", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setStations(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStations();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this station?")) return;
    try {
      await api.delete(`/Stations/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchStations();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container py-5">
      <h2 className="mb-4 text-center">Stations <i className="bi bi-hdd-network-fill"></i></h2>
      <Button className="mb-3 btn-primary" onClick={() => { setEditStation(null); setShowModal(true); }}>
        Add Station <i className="bi bi-plus-circle"></i>
      </Button>

      {loading ? <p>Loading...</p> :
        <table className="table table-dark table-striped">
          <thead>
            <tr>
              <th>Id</th>
              <th>Name</th>
              <th>Type</th>
              <th>PS</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {stations.map(s => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{s.name}</td>
                <td>{s.type}</td>
                <td>{s.ps}</td>
                <td>
                  <Button className="btn-sm btn-warning me-2" onClick={() => { setEditStation(s); setShowModal(true); }}>
                    <i className="bi bi-pencil-square"></i>
                  </Button>
                  <Button className="btn-sm btn-danger" onClick={() => handleDelete(s.id)}>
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
          <Modal.Title>{editStation ? "Edit Station" : "Add Station"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <StationForm
            station={editStation}
            onClose={() => { setShowModal(false); fetchStations(); }}
          />
        </Modal.Body>
      </Modal>
    </div>
  );
}
