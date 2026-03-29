import React, { useEffect, useState } from "react";
import { Table, Modal, Button, Spinner, Form } from "react-bootstrap";
import api from "../../api/axiosConfig";
import dayjs from "dayjs";

export default function Shifts() {
  const [shifts, setShifts] = useState([]);
  const [filteredShifts, setFilteredShifts] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [loading, setLoading] = useState(false);

  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [TotalsModal, setTotalsModal] = useState(false);

  // Totals
  const [sessionsTotal, setSessionsTotal] = useState(0);
  const [sessionsTimeTotal, setSessionsTimeTotal] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [totalMatchPrice, setTotalMatchPrice] = useState(0);
  const [shiftItemsTotal, setShiftItemsTotal] = useState(0);
  const [grandTotal, setGrandTotal] = useState(0);
  const [totalCash, setTotalCash] = useState(0);
  const [totalInsta, setTotalInsta] = useState(0);
  const [totalRemaining, setTotalRemaining] = useState(0);

  useEffect(() => {
  const now = new Date();
  let from = new Date();
  let to = new Date();

  if (now.getHours() >= 12) { // بعد الظهر (PM)
    from.setHours(13, 0, 0, 0); // 1 PM اليوم الحالي
    to.setDate(to.getDate() + 1); // اليوم التالي
    to.setHours(4, 0, 0, 0); // 4 AM
  } else { // قبل الظهر (AM)
    from.setDate(from.getDate() - 1); // اليوم السابق
    from.setHours(13, 0, 0, 0); // 1 PM
    to.setHours(4, 0, 0, 0); // 4 AM اليوم الحالي
  }

  // تحويل للـ format المناسب للـ input datetime-local بدون UTC
  const formatLocal = (d) => {
    const pad = (n) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  setDateRange({
    from: formatLocal(from),
    to: formatLocal(to)
  });
}, []);

  // Fetch all shifts + users
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [shiftsRes, usersRes] = await Promise.all([
          api.get("/shifts"),
          api.get("/users")
        ]);
        setShifts(shiftsRes.data);
        console.log(shiftsRes.data);
        setFilteredShifts(shiftsRes.data);
        setUsers(usersRes.data);
      } catch (err) {
        console.error("Error fetching shifts/users:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filter shifts by user + date range
  useEffect(() => {
    let data = [...shifts];
    if (selectedUser) {
      data = data.filter(s => s.userId === Number(selectedUser));
    }
    if (dateRange.from) {
      data = data.filter(s => new Date(s.startTime) >= new Date(dateRange.from));
    }
    if (dateRange.to) {
      data = data.filter(s => new Date(s.startTime) <= new Date(dateRange.to));
    }
    setFilteredShifts(data);

    // حساب الـ totals بعد الفلترة
    let sTotal = 0, mTotal = 0, iTotal = 0, cTotal = 0, instaTotal = 0, sTimeTotal=0, sItemsTotal=0;
    data.forEach(s => {
      sTotal += s.sessionsTotal ?? 0;
      sTimeTotal += s.sessionsTimeTotal ?? 0;
      sItemsTotal += s.totalItems ?? 0;
      mTotal += s.matchesTotal ?? 0;
      iTotal += s.itemsTotal ?? 0;
      cTotal += s.totalCash ?? 0;
      instaTotal += s.totalInsta ?? 0;
    });
    setSessionsTotal(sTotal);
    setSessionsTimeTotal(sTimeTotal);
    setTotalItems(sItemsTotal);
    setTotalMatchPrice(mTotal);
    setShiftItemsTotal(iTotal);
    setTotalCash(cTotal);
    setTotalInsta(instaTotal);
    setGrandTotal(sTotal + mTotal + iTotal);
    setTotalRemaining(sTotal + mTotal + iTotal - (cTotal + instaTotal));

  }, [selectedUser, dateRange, shifts]);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: "70vh" }}>
        <Spinner animation="border" variant="primary" role="status" style={{ width: 80, height: 80 }}>
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </div>
    );
  }

  return (
    <div className="p-4 bg-light" style={{ borderRadius: 12 }}>
      <h3 className="mb-4">All Shifts</h3>

      {/* Filter by User + Date Range */}
      {/* Filter by User + Date & Time Range */}
<div className="d-flex gap-3 mb-3 flex-wrap">
  <Form.Group style={{ minWidth: 200 }}>
    <Form.Label>Filter by User</Form.Label>
    <Form.Select value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
      <option value="">All Users</option>
      {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
    </Form.Select>
  </Form.Group>

  <Form.Group>
    <Form.Label>From</Form.Label>
    <Form.Control 
      type="datetime-local" 
      value={dateRange.from} 
      onChange={e => setDateRange(prev => ({ ...prev, from: e.target.value }))} 
    />
  </Form.Group>

  <Form.Group>
    <Form.Label>To</Form.Label>
    <Form.Control 
      type="datetime-local" 
      value={dateRange.to} 
      onChange={e => setDateRange(prev => ({ ...prev, to: e.target.value }))} 
    />
  </Form.Group>
</div>


      {/* Total Box */}
      <div className="ms-auto mb-3" style={{ cursor: "pointer" }} onClick={() => setTotalsModal(true)}>
        <div className="border rounded p-2 bg-white shadow-sm text-center" style={{ minWidth: 220 }}>
          <div className="small text-muted">Total</div>
          <div className="fw-bold fs-5 text-success">{grandTotal.toFixed(2)} EGP</div>
        </div>
      </div>

      {/* Shifts Table */}
      <Table hover bordered responsive className="text-center">
        <thead className="bg-dark text-white">
          <tr>
            <th>Shift ID</th>
            <th>User Name</th>
            <th>Start Time</th>
            <th>End Time</th>
            <th>Cash Received</th>
          </tr>
        </thead>
        <tbody>
          {filteredShifts.map(s => (
            <tr key={s.id}>
              <td>{s.id}</td>
              <td>{s.name}</td>
              <td>{dayjs(s.startTime).format("YYYY-MM-DD hh:mm A")}</td>
              <td>{s.endTime ? dayjs(s.endTime).format("YYYY-MM-DD hh:mm A") : "--"}</td>
              <td className="text-success fw-bold">{s.cashReceivedAtEnd ? s.cashReceivedAtEnd.toFixed(2) : "--"} EGP</td>
            </tr>
          ))}
        </tbody>
      </Table>

      {/* Totals Modal */}
      <Modal show={TotalsModal} onHide={() => setTotalsModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>Totals</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div className="d-flex gap-2 mb-3">
            {/* <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Sessions Total</div>
              <div className="fw-bold">{sessionsTotal.toFixed(2)} EGP</div>
            </div> */}
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Times Total</div>
              <div className="fw-bold">{sessionsTimeTotal.toFixed(2)} EGP</div>
            </div>
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Items Total</div>
              <div className="fw-bold">{totalItems.toFixed(2)} EGP</div>
            </div>
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Matches Total</div>
              <div className="fw-bold">{totalMatchPrice.toFixed(2)} EGP</div>
            </div>
            {/* <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Items Total</div>
              <div className="fw-bold">{shiftItemsTotal.toFixed(2)} EGP</div>
            </div> */}
            <div className="flex-fill border rounded p-3 text-center bg-light">
              <div className="small text-muted">Total</div>
              <div className="fw-bold text-success">{grandTotal.toFixed(2)} EGP</div>
            </div>
          </div>

          <div className="d-flex gap-2">
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Total Cash</div>
              <div className="fw-bold text-primary">{totalCash.toFixed(2)} EGP</div>
            </div>
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Total InstaPay</div>
              <div className="fw-bold text-info">{totalInsta.toFixed(2)} EGP</div>
            </div>
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Total Remaining</div>
              <div className="fw-bold text-danger">{totalRemaining.toFixed(2)} EGP</div>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={() => setTotalsModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
