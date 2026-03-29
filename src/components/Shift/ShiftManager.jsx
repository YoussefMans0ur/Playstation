import React, { useEffect, useState } from "react";
import { Button, Modal, Form, Spinner } from "react-bootstrap";
import api from "../../api/axiosConfig";
import AddItemModal from "../Modals/AddItemModal";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { FaCircle, FaPlay, FaStop  } from "react-icons/fa";

export default function ShiftManager({ user, sessionsTotal, sessionsTimeTotal, totalItems, matchesTotal, shiftItemsTotal, grandTotal, totalCash, totalInsta, totalRemaining, onShiftStart, updateShiftAfterConfirm  }) {
  const [activeShift, setActiveShift] = useState(null);
  const [loading, setLoading] = useState(true);

  // new shift modal
  const [newModal, setNewModal] = useState(false);
  const [cashReceived, setCashReceived] = useState("");

  // end modal
  const [endModal, setEndModal] = useState({ show: false, data: null });
  const [ending, setEnding] = useState(false);
  const [starting, setStarting] = useState(false);

  const [addItemModal, setAddItemModal] = useState({ show: false, mode: "shift", shiftId: null });
const [items, setItems] = useState([]);
const [categories, setCategories] = useState([]);

useEffect(() => {
  // user changed → reset old states completely
  setActiveShift(null);
  setCashReceived("");
  setNewModal(false);
  setEndModal({ show: false, data: null });
}, [user?.id]);


useEffect(() => {
  const fetchItems = async () => {
    try {
      const res = await api.get("/items", { headers: { Authorization: `Bearer ${user?.token}` } });
      setItems(res.data);
      const cats = [...new Set(res.data.map(i => i.categoryName))];
      setCategories(cats);
    } catch (err) {
      console.error(err);
    }
  };
  fetchItems();
}, []);

  
  useEffect(() => {
    const fetchActive = async () => {
      try {
        setLoading(true);
        const res = await api.get("/shifts/active"); // backend يجيب الشيفت النشط من التوكن
        if (res.status === 200 && res.data) {
          setActiveShift(res.data);
        } else {
          setActiveShift(null);
        }
      } catch (err) {
        console.error("Failed fetching active shift:", err);
        toast.error("تعذر الوصول للـ server للتحقق من الشيفت النشط");
        setActiveShift(null);
      } finally {
        setLoading(false);
      }
    };

    fetchActive();
  }, []);

  const handleStartShift = async () => {
    if (!user) return toast.error("User not found");
    if (!navigator.onLine) return toast.error("لا يوجد اتصال بالإنترنت — حاول لاحقًا");

    try {
      setStarting(true);
      const payload = {
        userId: user.id,
        userName: user.username,
        name: user.name,
        cashReceived: parseFloat(cashReceived || 0)
      };
      const res = await api.post("/shifts/start", payload);
      setActiveShift(res.data);
      setNewModal(false);
      setCashReceived("");
      toast.success("تم بدء الشيفت");
      window.location.reload();

      if (onShiftStart) onShiftStart(res.data.startTime);

    } catch (err) {
      console.error("Start shift error:", err);
      const msg = err?.response?.data ?? "حدث خطأ أثناء بدء الشيفت";
      toast.error(String(msg));
    } finally {
      setStarting(false);
    }
  };

  const handleOpenEnd = async () => {
    if (!activeShift) return;
    try {
      const res = await api.get(`/shifts/${activeShift.id}`);
      setEndModal({ show: true, data: res.data });
    } catch (err) {
      console.error("Failed to load shift details:", err);
      setEndModal({ show: true, data: activeShift });
      toast.warn("تعذر جلب تفاصيل الشيفت من السيرفر — سيتم استخدام بيانات حالية");
    }
  };



const handleEndShift = async (finalCash = null) => {
  if (!activeShift) return;
  if (!navigator.onLine) return toast.error("لا يوجد اتصال بالإنترنت — لا يمكن إنهاء الشيفت الآن");
  try {
    setEnding(true);

    const payload = { 
      cashReceived: finalCash !== null ? parseFloat(finalCash) : (endModal.data?.cashReceived ?? 0),
      sessionsTotal: sessionsTotal ?? 0,
      sessionsTimeTotal: sessionsTimeTotal ?? 0,
      totalItems: totalItems ?? 0,
      matchesTotal: matchesTotal ?? 0,
      grandTotal: grandTotal ?? 0,
      totalCash: totalCash ?? 0,
      totalInsta: totalInsta ?? 0,
      totalRemaining: totalRemaining ?? 0
    };


    const res = await api.put(`/shifts/${activeShift.id}/end`, payload);

    setEndModal(prev => ({
      ...prev,
      data: res.data
    }));

    toast.success("تم إنهاء الشيفت");
    setActiveShift(null);
    setEndModal({ show: false, data: null });
    window.location.reload();
  } catch (err) {
    console.error("End shift error:", err);
    const msg = err?.response?.data ?? "حدث خطأ أثناء إنهاء الشيفت";
    toast.error(String(msg));
  } finally {
    setEnding(false);
  }
};


  if (loading) {
    return (
      <div className="d-flex align-items-center">
        <Spinner animation="border" size="sm" className="me-2" /> جارى التحقق من حالة الشيفت...
      </div>
    );
  }

  return (
    <div className="d-flex align-items-center gap-3 ">


      {!activeShift ? (
        <Button variant="success" onClick={() => setNewModal(true)}>➕ New Shift</Button>
      ) : (
        <>
          <div className="d-flex justify-content-center align-items-center">
            <FaCircle
              className="text-success me-2"
              style={{ fontSize: "0.8rem" }}
            />
            <div className="fw-bold">
              {activeShift.name} • {dayjs(activeShift.startTime).format("YYYY-MM-DD hh:mm A")}
            </div>
          </div>

          <div className="d-flex gap-2">
            {/* زر Add Items */}
            <Button
              className="fw-bold d-flex align-items-center justify-content-center gap-2 btn-hover"
              variant="warning"
              onClick={() => setAddItemModal({ show: true, mode: "shift", shiftId: activeShift.id })}
            >
              ➕ Add Items
            </Button>

            {/* زر End Shift */}
            <Button
              className="fw-bold d-flex align-items-center justify-content-center gap-2 btn-hover"
              variant="danger"
              onClick={handleOpenEnd}
            >
              <FaStop /> End Shift
            </Button>
          </div>
        </>
      )}


      {/* New Shift Modal */}
      <Modal show={newModal} onHide={() => setNewModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Start New Shift</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>
              <Form.Control value={user?.username || ""} disabled style={{ backgroundColor: "#f5f5f5", cursor: "not-allowed" }} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Name</Form.Label>
              <Form.Control value={user?.name || ""} disabled style={{ backgroundColor: "#f5f5f5", cursor: "not-allowed" }} />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Cash Received (EGP)</Form.Label>
              <Form.Control type="number" step="0.01" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} placeholder="0.00" />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setNewModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleStartShift} disabled={starting}>{starting ? "Starting..." : "Start New Shift"}</Button>
        </Modal.Footer>
      </Modal>

      {/* End Shift Modal */}
<Modal show={endModal.show} onHide={() => setEndModal({ show: false, data: null })} size="lg" centered>
  <Modal.Header closeButton>
    <Modal.Title>End Shift — Details</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    {endModal.data ? (
      <>
        <p><strong>Name:</strong> {endModal.data.name}</p>
        <p><strong>Start:</strong> {dayjs(endModal.data.startTime).format("YYYY-MM-DD hh:mm A")}</p>

        {/* Totals display */}
        <div className="d-flex gap-2 mb-3">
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
            <div className="fw-bold">{matchesTotal?.toFixed(2) ?? 0} EGP</div>
          </div>
          {/* <div className="flex-fill border rounded p-3 text-center">
            <div className="small text-muted">Items Total</div>
            <div className="fw-bold">{shiftItemsTotal?.toFixed(2) ?? 0} EGP</div>
          </div> */}

          <div className="flex-fill border rounded p-3 text-center bg-light">
            <div className="small text-muted">Total</div>
            <div className="fw-bold text-success">{grandTotal?.toFixed(2) ?? 0} EGP</div>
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

      </>
    ) : <div>Loading...</div>}
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={() => setEndModal({ show: false, data: null })}>Cancel</Button>
    <Button variant="danger" onClick={() => handleEndShift(endModal.finalCash ?? grandTotal ?? null)} disabled={ending}>
      {ending ? "Ending..." : "Confirm End Shift"}
    </Button>
  </Modal.Footer>
</Modal>

<AddItemModal
  addItemModal={addItemModal}
  setAddItemModal={setAddItemModal}
  shifts={activeShift ? { [activeShift.id]: activeShift } : {}}
  setShifts={(newShifts) => setActiveShift(newShifts[activeShift.id] || null)}
  items={items}  
  categories={categories} 
  token={user?.token}
  updateShiftAfterConfirm={updateShiftAfterConfirm}
/>


    </div>
  );
}
