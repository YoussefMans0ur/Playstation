import { useEffect, useState } from "react";
import api from "../../api/axiosConfig";
import { Card, Row, Col } from "react-bootstrap";
import { BiBuilding, BiCalendarCheck, BiDollarCircle } from "react-icons/bi";

export default function Dashboard() {
  const [stationsCount, setStationsCount] = useState(0);
  const [sessionsCount, setSessionsCount] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      
      const stationsRes = await api.get("/Stations", { headers: { Authorization: `Bearer ${token}` } });
      setStationsCount(stationsRes.data.length);

      const sessionsRes = await api.get("/Sessions", { headers: { Authorization: `Bearer ${token}` } });
      setSessionsCount(sessionsRes.data.length);

      const revenue = sessionsRes.data.reduce((acc, s) => acc + parseFloat(s.totalPrice), 0);
      setTotalRevenue(revenue);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="container dashboard-container py-5">
      <h2 className="mb-4 text-center text-light">Dashboard</h2>
      <Row className="g-4">
        <Col md={4}>
          <Card className="dashboard-card text-center text-light bg-dark shadow-sm">
            <Card.Body>
              <BiBuilding size={50} className="mb-2 text-primary" />
              <Card.Title>Stations</Card.Title>
              <Card.Text style={{ fontSize: "1.5rem" }}>{stationsCount}</Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="dashboard-card text-center text-light bg-dark shadow-sm">
            <Card.Body>
              <BiCalendarCheck size={50} className="mb-2 text-success" />
              <Card.Title>Sessions</Card.Title>
              <Card.Text style={{ fontSize: "1.5rem" }}>{sessionsCount}</Card.Text>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="dashboard-card text-center text-light bg-dark shadow-sm">
            <Card.Body>
              <BiDollarCircle size={50} className="mb-2 text-warning" />
              <Card.Title>Total Revenue</Card.Title>
              <Card.Text style={{ fontSize: "1.5rem" }}>${totalRevenue.toFixed(2)}</Card.Text>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
