// PaymentModal.jsx
import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";

export default function PaymentModal({ show, onHide, totalAmount, entityType, entityId, onPaymentDone }) {

  // Mode
  const [method, setMethod] = useState("Cash");

  // Cash States
  const [cashPaid, setCashPaid] = useState(0);
  const [cashRemaining, setCashRemaining] = useState(0);

  // InstaPay States
  const [instaPaid, setInstaPaid] = useState(0);
  const [instaCash, setInstaCash] = useState(0); // Cash Equivalent

  useEffect(() => {
    if (show) {
      setMethod("Cash");
      // Reset Cash
      setCashPaid(0);
      setCashRemaining(0);
      // Reset InstaPay
      setInstaPaid(0);
      setInstaCash(0);
    }
  }, [show, totalAmount]);

  // --- Cash Mode ---
  const handleCashPaidChange = (e) => {
    const val = parseFloat(e.target.value) || 0;
    setCashPaid(val);
    setCashRemaining(totalAmount - val);
  };

  const handleCashRemainingChange = (e) => {
    const val = parseFloat(e.target.value) || 0;
    setCashRemaining(val);
    setCashPaid(totalAmount + val);
  };

  // --- InstaPay Mode ---
  const handleInstaPaidChange = (e) => {
    const val = parseFloat(e.target.value) || 0;
    setInstaPaid(val);
    setInstaCash(totalAmount - val);
  };

  const handleInstaCashChange = (e) => {
    const val = parseFloat(e.target.value) || 0;
    setInstaCash(val);
    setInstaPaid(totalAmount - val);
  };

  // --- Submit ---
  // const handlePayNow = async () => {
  //   try {
  //     const payload = {
  //       SessionId: sessionId,
  //       CashPaid: method === "Cash" ? cashPaid : instaCash,
  //       CashRemaining: method === "Cash" ? cashRemaining : 0,
  //       InstaPaid: method === "InstaPay" ? instaPaid : 0,
  //       InstaCash: method === "InstaPay" ? (totalAmount - instaPaid) : 0,
  //       PaymentMethod: method,
  //       Paid: true

  //     };

  //     await api.post("/Payments", payload);

  //     toast.success("✅ Payment successful!");
  //     onPaymentDone(sessionId); // <-- هنا بتتنادى الدالة
  //     onHide();

  //   } catch (err) {
  //     console.error(err);
  //     toast.error("❌ Payment failed!");
  //   }
  // };
  
  const handlePayNow = async () => {
    try {
      const payload = {
        CashPaid: method === "Cash" ? cashPaid : instaCash,
        CashRemaining: method === "Cash" ? cashRemaining : 0,
        InstaPaid: method === "InstaPay" ? instaPaid : 0,
        InstaCash: method === "InstaPay" ? (totalAmount - instaPaid) : 0,
        PaymentMethod: method,
        Paid: true
      };

      let url = "";
      if (entityType === "session") {
        payload.SessionId = entityId;
        url = "/Payments";
      } else if (entityType === "match") {
        payload.MatchId = entityId;
        url = "/MatchPayments";
      } else {
        throw new Error("Unknown entity type");
      }

      await api.post(url, payload);
      toast.success("✅ Payment successful!");
      onPaymentDone(entityId); // يحدث الـ state
      onHide();

    } catch (err) {
      console.error(err);
      toast.error("❌ Payment failed!");
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered className="custom-dark-modal">
      <Modal.Header closeButton>
        <Modal.Title>💳 Choose Payment Method</Modal.Title>
      </Modal.Header>

      <Modal.Body>

        {/* Method Buttons */}
        <div className="d-flex justify-content-around mb-3">
          <Button
            variant={method === "Cash" ? "success" : "outline-secondary"}
            onClick={() => setMethod("Cash")}
          >
            Cash 💵
          </Button>

          <Button
            variant={method === "InstaPay" ? "info" : "outline-secondary"}
            onClick={() => setMethod("InstaPay")}
          >
            InstaPay 📲
          </Button>
        </div>

        {/* Total */}
        <div className="text-center mb-3">
          <h5>Total: {totalAmount} EGP</h5>
        </div>

        {/* Cash Mode */}
        {method === "Cash" && (
          <div className="d-flex gap-2">
            <Form.Group className="flex-fill">
              <Form.Label>Cash Paid</Form.Label>
              <Form.Control
                type="number"
                value={cashPaid}
                onChange={handleCashPaidChange}
              />
            </Form.Group>

            <Form.Group className="flex-fill">
              <Form.Label>Remaining</Form.Label>
              <Form.Control
                type="number"
                value={cashRemaining}
                onChange={handleCashRemainingChange}
                style={{ backgroundColor: "#f1f1f1" }}
              />
            </Form.Group>
          </div>
        )}

        {/* InstaPay Mode */}
        {method === "InstaPay" && (
          <div className="d-flex gap-2">
            <Form.Group className="flex-fill">
              <Form.Label>InstaPay Paid</Form.Label>
              <Form.Control
                type="number"
                value={instaPaid}
                onChange={handleInstaPaidChange}
              />
            </Form.Group>

            <Form.Group className="flex-fill">
              <Form.Label>Cash Equivalent</Form.Label>
              <Form.Control
                type="number"
                value={instaCash}
                onChange={handleInstaCashChange}
                style={{ backgroundColor: "#f1f1f1" }}
              />
            </Form.Group>
          </div>
        )}

      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>Cancel</Button>
        <Button variant="primary" onClick={handlePayNow}>Pay Now</Button>
      </Modal.Footer>

    </Modal>
  );
}
