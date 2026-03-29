import { useState, useEffect } from "react";
import api from "../../api/axiosConfig";
import { Button, Form } from "react-bootstrap";

export default function SessionForm({ session, onClose }) {
  const [stationId, setStationId] = useState("");
  const [mode, setMode] = useState("Single");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [stations, setStations] = useState([]);

  const fetchStations = async () => {
    try {
      const res = await api.get("/Stations", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setStations(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStations();
    if (session) {
      setStationId(session.stationId);
      setMode(session.mode);
      setStartTime(session.startTime.slice(0,16));
      setEndTime(session.endTime.slice(0,16));
    }
  }, [session]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      stationId,
      mode,
      startTime,
      endTime
    };
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      if (session) {
        await api.put(`/Sessions/${session.id}`, payload, { headers });
      } else {
        await api.post("/Sessions", payload, { headers });
      }
      onClose();
    } catch (err) {
      console.error(err);
      alert("Error saving session");
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3">
        <Form.Label>Station</Form.Label>
        <Form.Select value={stationId} onChange={e => setStationId(e.target.value)} required>
          <option value="">Select Station</option>
          {stations.map(st => (
            <option key={st.id} value={st.id}>{st.name} ({st.type})</option>
          ))}
        </Form.Select>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Mode</Form.Label>
        <Form.Select value={mode} onChange={e => setMode(e.target.value)}>
          <option value="Single">Single</option>
          <option value="Double">Double</option>
        </Form.Select>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Start Time</Form.Label>
        <Form.Control type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)} required />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>End Time</Form.Label>
        <Form.Control type="datetime-local" value={endTime} onChange={e => setEndTime(e.target.value)} required />
      </Form.Group>

      <Button type="submit" className="btn-primary w-100">
        {session ? "Update Session" : "Add Session"} <i className="bi bi-save"></i>
      </Button>
    </Form>
  );
}
