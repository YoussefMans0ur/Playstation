import { useState, useEffect } from "react";
import api from "../../api/axiosConfig";
import { Button, Form } from "react-bootstrap";

export default function StationForm({ station, onClose }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("Room");
  const [ps, setPs] = useState("PS5");

  useEffect(() => {
    if (station) {
      setName(station.name);
      setType(station.type);
      setPs(station.ps);
    }
  }, [station]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { name, type, ps };
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      if (station) {
        await api.put(`/Stations/${station.id}`, payload, { headers });
      } else {
        await api.post("/Stations", payload, { headers });
      }
      onClose();
    } catch (err) {
      console.error(err);
      alert("Error saving station");
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3">
        <Form.Label>Station Name</Form.Label>
        <Form.Control
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>Type</Form.Label>
        <Form.Select value={type} onChange={e => setType(e.target.value)}>
          <option value="Room">Room</option>
          <option value="Partition">Partition</option>
        </Form.Select>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>PS</Form.Label>
        <Form.Select value={ps} onChange={e => setPs(e.target.value)}>
          <option value="PS5">PS5</option>
          <option value="PS4">PS4</option>
          <option value="Both">Both</option>
        </Form.Select>
      </Form.Group>
      <Button type="submit" className="btn-primary w-100">
        {station ? "Update Station" : "Add Station"} <i className="bi bi-save"></i>
      </Button>
    </Form>
  );
}
