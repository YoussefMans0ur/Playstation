import React, { useEffect, useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { BiPlusCircle } from "react-icons/bi";
import { FaCircle } from "react-icons/fa";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";
import PaymentModal from "../Modals/PaymentModal";

export default function MatchesPanel({
  stations,
  matchData,
  setMatchData,
  setAddItemModal,
  token,
  handleConfirmMatch,
  showMatchesPanel
}) {
  const [addMatchToSessionModal, setAddMatchToSessionModal] = useState({ show: false, station: null, match: null });
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [sessionsForStation, setSessionsForStation] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);

  const [matchDetailsModal, setMatchDetailsModal] = useState({
  show: false,
  data: null
});


  const [paymentModalShow, setPaymentModalShow] = useState(false);
  const [paymentMatch, setPaymentMatch] = useState({ id: null, total: 0 });  

  const handleOpenMatchPayment = () => {
  if (!matchDetailsModal?.data?.id) {
    toast.error("❌ Match ID is missing!");
    return;
  }

  setPaymentMatch({
    id: matchDetailsModal.data.id,
    total: matchDetailsModal.data.totalPrice
  });

  setPaymentModalShow(true);
};

const handleClosePayment = () => setPaymentModalShow(false);

const handleMatchPaymentDone = (matchId) => {
  if (matchDetailsModal.data && matchDetailsModal.data.id === matchId) {
    setMatchDetailsModal(prev => ({
      ...prev,
      data: { ...prev.data, paid: true }
    }));
  }
};

  useEffect(() => {
    stations
      .filter(s => s.type === "Room")
      .forEach(station => {
        fetchActiveMatch(station.id);
      });
  }, [stations]);

  const fetchActiveMatch = async (stationId) => {
    try {
      const res = await api.get(`/Matches/active/${stationId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const match = res.data;
      const calculatedItemsPrice = match.matchItems?.reduce((sum, i) => sum + (i.price * i.quantity), 0) || 0;
      const itemsPrice = Number(match.itemsPrice) > 0 ? Number(match.itemsPrice) : calculatedItemsPrice;
      const totalPrice = Number(match.matchPrice) + itemsPrice;

      setMatchData(prev => ({
  ...prev,
  stations: {
    ...prev.stations,
    [stationId]: match ? {
      id: match.id,
      matchPrice: match.matchPrice,
      itemsPrice: itemsPrice,
      totalPrice: totalPrice, // <--- هنا
      items: match.matchItems.map(i => ({
        itemId: i.id,
        itemName: i.name,
        price: i.price,
        quantity: i.quantity,
        totalPrice: i.price * i.quantity
      })),
      started: match.isActive,
      ended: match.isEnded || false
    } : {
      started: false,
      ended: false,
      items: [],
      matchPrice: 0,
      itemsPrice: 0,
      totalPrice: 0
    }
  }
      }));
    } catch (err) {
      console.log("No active match or error fetching it:", err);
    }
  };

  const handleStartMatch = async (station) => {
    try {
      const res = await api.post("/Matches/start", {
        stationId: station.id,
        matchPrice: 0,
        itemsPrice: 0,
      }, { headers: { Authorization: `Bearer ${token}` } });

      const matchId = res.data.matchId;
      setMatchData(prev => ({
        ...prev,
        stations: {
          ...prev.stations,
          [station.id]: {
            id: matchId,
            matchPrice: 0,
            itemsPrice: 0,
            items: [],
            started: true
          }
        }
      }));

      toast.success("Match started successfully!");
    } catch (err) {
      console.error(err);
      toast.error("❌ Error starting match");
    }
  };

  const fetchSessionsForStation = async (stationId, date) => {
    try {
      const res = await api.get(`/Sessions/by-station/${stationId}?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSessionsForStation(res.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch sessions");
    }
  };

  return (
    <div className={`matches-panel ${showMatchesPanel ? "open" : ""}`}>
      <h5 className="fw-bold mb-3">⚽ Matches Section</h5>
      {stations.filter(s => s.type === "Room").map(station => {
        const stationMatch = matchData.stations?.[station.id];
        const hasStarted = stationMatch?.started;

        return (
          <div key={station.id} className={`match-card ${hasStarted ? "bg-dark text-white" : ""}`}>
            <h6 className="text-center mt-2 mb-3">{station.name}</h6>

            {hasStarted ? (
              <>
                <Form.Control
                  type="number"
                  placeholder="Match Price"
                  value={stationMatch.matchPrice || ""}
                  onChange={(e) =>
                    setMatchData(prev => ({
                      ...prev,
                      stations: {
                        ...prev.stations,
                        [station.id]: {
                          ...prev.stations[station.id],
                          matchPrice: e.target.value,
                        }
                      }
                    }))
                  }
                />
                <Form.Control
                  type="number"
                  placeholder="Items Price"
                  className="mt-2"
                  value={matchData.stations?.[station.id]?.itemsPrice || 0}
                  readOnly={!!stationMatch?.itemsPrice}
                  onChange={() => {}}
                />

                {!stationMatch?.confirmed && (
                  <>
                  <div className="d-flex justify-content-between">

                    <Button
                      variant="success"
                      className="mt-2"
                      onClick={() => setAddItemModal({
                        show: true,
                        station,
                        matchId: stationMatch.id,
                        mode: "match",
                      })}
                    >
                      <BiPlusCircle /> Add Items
                    </Button>

                    <Button
                      variant="secondary"
                      className="mt-2 ms-2"
                      onClick={() => {
                        setAddMatchToSessionModal({ show: true, station, match: stationMatch });
                        fetchSessionsForStation(station.id, selectedDate);
                      }}
                    >
                      Add to Session
                    </Button>

                    
                  </div>

                    {/* زر Add Match to Session */}
                    <div className="d-flex justify-content-center">

                    {/* <Button
                      variant="primary"
                      className="mt-2 ms-2"
                      onClick={() => handleConfirmMatch(station.id)
                        
                      }
                    >
                      Confirm
                    </Button> */}

         <Button
  variant="primary"
  className="mt-2 ms-2"
  onClick={async () => {
    const stationMatch = matchData.stations[station.id];
    if (!stationMatch) return toast.error("No match data");

    try {
      // 1️⃣ End the match in backend
      await api.post(
        "/Matches/EndMatch",
        {
          stationId: station.id,
          matchPrice: stationMatch.matchPrice,
          items: stationMatch.items.map(i => ({
            name: i.itemName || i.name,
            price: i.price,
            quantity: i.quantity
          }))
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 2️⃣ Fetch the fresh match data from backend
      const res = await api.get(`/Matches/${stationMatch.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // 3️⃣ Open modal بالبيانات الصح
      setMatchDetailsModal({
        show: true,
        data: res.data
      });

      // 4️⃣ تحديث state لو حابب
      setMatchData(prev => ({
        ...prev,
        stations: {
          ...prev.stations,
          [station.id]: res.data
        }
      }));

    } catch (err) {
      console.error(err);
      toast.error("Failed to confirm match");
    }
  }}
>
  Confirm
</Button>


                    </div>
                  </>
                )}

                {/* {stationMatch?.confirmed && (
                  <div className="mt-2 text-success fw-bold">✅ Match Confirmed</div>
                )} */}
              </>
            ) : (
              
             <div className="d-flex justify-content-center mt-2">
  <Button
    variant="success"
    onClick={() => handleStartMatch(station)}
  >
    Start Match
  </Button>
</div>

            )}
          </div>
        );
      })}

      {/* Modal Add Match to Session */}
      <Modal
        show={addMatchToSessionModal.show}
        onHide={() => setAddMatchToSessionModal({ show: false })}
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Select Session</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Control
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              if (addMatchToSessionModal.station) {
                fetchSessionsForStation(addMatchToSessionModal.station.id, e.target.value);
              }
            }}
          />



          <div className="mt-3">
            {sessionsForStation.map(sess => {
  const isActive = !sess.endTime;
  const startDate = new Date(sess.startTime);
  const startDay = startDate.toLocaleDateString();
  const startTime = startDate.toLocaleTimeString();

  return (
    <div
      key={sess.id}
      className={`session-row p-3 mb-3 border rounded shadow-sm ${
        selectedSession?.id === sess.id ? "bg-primary text-white" : "bg-white"
      }`}
      onClick={() => setSelectedSession(sess)}
      style={{ cursor: "pointer" }}
    >
        
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-2">
        <div className="fw-bold">Session ID: {sess.id}</div>
        <div className="d-flex align-items-center">
          <FaCircle
            className={isActive ? "text-success me-2" : "text-danger me-2"}
            style={{ fontSize: "0.8rem" }}
          />
          <span>{isActive ? "Active" : "Ended"}</span>
        </div>
      </div>


      {/* Date and Time */}
      <div className="d-flex justify-content-between mb-">
        <div><strong>Start Time:</strong> {startDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}</div>
      </div>

      {/* Mode */}
      <div className=""><strong>Mode:</strong> {sess.mode}</div>

      {/* Totals */}
        <div><strong>Time Total:</strong> ${sess.totalTimePrice.toFixed(2)}</div>
        <div>
          <strong>Items Total:</strong> $
          {sess.totalItemsPrice > 0 ? sess.totalItemsPrice.toFixed(2) : "0.00"}
        </div>
        <div className="text-center"><strong>Grand Total:</strong> ${sess.grandTotal.toFixed(2)}</div>
    </div>
  );
})}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setAddMatchToSessionModal({ show: false })}>
            Cancel
          </Button>
        <Button
  variant="success"
  onClick={async () => {
    if (!selectedSession) return toast.error("Select a session first");

    try {
      const match = addMatchToSessionModal.match;
      
     await api.post(
  "/Matches/EndMatch",
  {
    stationId: addMatchToSessionModal.station.id,
    matchPrice: addMatchToSessionModal.match.matchPrice,
    items: addMatchToSessionModal.match.items.map(i => ({
      name: i.itemName || i.name,   // مهم جداً
      price: i.price,
      quantity: i.quantity
    }))
  },
  { headers: { Authorization: `Bearer ${token}` } }
);



      // 2️⃣ بعد ما الماتش اتقفّل، نضيفه للسيشن
      await api.post(
        `/Matches/add-to-session?matchId=${match.id}&sessionId=${selectedSession.id}`,
        null,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Match added to session successfully");
      setAddMatchToSessionModal({ show: false });
      fetchActiveMatch(addMatchToSessionModal.station.id);

    } catch (err) {
      console.error(err);
      toast.error("Failed to add match to session");
    }
  }}
>
  Add Match
</Button>

        </Modal.Footer>
      </Modal>

{/* Modal لتفاصيل الـ Match بعد الضغط على Confirm */}
  <Modal show={matchDetailsModal.show}   onHide={() => {if (matchDetailsModal.data?.paid) setMatchDetailsModal({ show: false, data: null });}} backdrop="static" keyboard={false} size="lg">

  <Modal.Header closeButton>
    <Modal.Title >⚽ Match Details</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    {matchDetailsModal.data && (
      <>
        {/* Station Info */}
        <div className="text-center mb-3">
          <p>🕓 Total Price: <strong>{parseFloat(matchDetailsModal.data.totalPrice ?? 0).toFixed(2)} EGP</strong></p>
        </div>

        <hr />

        {/* Items */}
        {matchDetailsModal.data.items?.length > 0 && (
          <>
            <h6 className="text-center mb-3">🥤 Items</h6>
            {matchDetailsModal.data.items.map((item, i) => (
              <div key={i} className="border rounded-3 p-3 mb-3 shadow-sm bg-light">
                <p>📦 Item: {item.name}</p>
                <p>🔢 Quantity: {item.quantity}</p>
                <p>💵 Unit Price: {parseFloat(item.price).toFixed(2)} EGP</p>
                <p>💰 Total: {parseFloat(item.total).toFixed(2)} EGP</p>
              </div>
            ))}
          </>
        )}

        <hr />

        {/* Match Summary */}
        <div className="text-center mb-3">
          <h5>⚽ Total Match Price: {parseFloat(matchDetailsModal.data.matchPrice ?? 0).toFixed(2)} EGP</h5>
          <h5>🛒 Items Price: {parseFloat(matchDetailsModal.data.itemsPrice ?? 0).toFixed(2)} EGP</h5>
          <h4 className="mt-3 text-success fw-bolder">
            💸 Total: {parseFloat(matchDetailsModal.data.totalPrice ?? 0).toFixed(2)} EGP
          </h4>
        </div>
      </>
    )}
  </Modal.Body>
  <Modal.Footer>
    {/* <Button variant="primary" onClick={() => setMatchDetailsModal({ show: false, data: null })}>
      close
    </Button> */}
    <Button
  variant={matchDetailsModal.data?.paid ? "secondary" : "success"}
  disabled={matchDetailsModal.data?.paid}
  onClick={handleOpenMatchPayment}
>
  {matchDetailsModal.data?.paid ? "Paid" : "Pay"}
</Button>



  </Modal.Footer>
</Modal>

<PaymentModal
  show={paymentModalShow}
  onHide={handleClosePayment}
  totalAmount={paymentMatch.total}
  entityType="match"
  entityId={paymentMatch.id}        // مهم
  // onPaymentDone={handleMatchPaymentDone}
  onPaymentDone={() => {
        handleMatchPaymentDone();
        setMatchDetailsModal({ show: false, data: null });
      }}   
/>

    </div>
  );
}
