import React, { useEffect, useState } from "react";
import api from "../../api/axiosConfig";
import { Button, Modal, Badge, Spinner } from "react-bootstrap";
import dayjs from "dayjs";

export default function ShiftDetails({ user }) {
  const [sessions, setSessions] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");


  // Totals modal
  const [totalModal, setTotalModal] = useState(false);

  // Session details modal
  const [detailsModal, setDetailsModal] = useState({ show: false, data: null });
  const [matchDetailsModal, setMatchDetailsModal] = useState({ show: false, data: null });
  

  const [totalCash, setTotalCash] = useState(0);
  const [totalInsta, setTotalInsta] = useState(0);
  const [totalRemaining, setTotalRemaining] = useState(0);

  const [shiftItems, setShiftItems] = useState([]);



useEffect(() => {
  let cash = 0;
  let insta = 0;
  let remaining = 0;

  // ===== Sessions Payments =====
  sessions.forEach(s => {
    if (!s.payment) return;

    cash += (s.payment.cashPaid || 0);
    insta += (s.payment.instaPaid || 0);
    remaining += (s.payment.cashRemaining || 0);
  });

  // ===== Matches Payments =====
  matches.forEach(m => {
    if (!m.payment) return;

    cash += (m.payment.cashPaid || 0);
    insta += (m.payment.instaPaid || 0);
    remaining += (m.payment.cashRemaining || 0);
  });


  setTotalCash(cash);
  setTotalInsta(insta);
  setTotalRemaining(remaining);
}, [sessions, matches]);


const handleShowDetails = async (session) => {
  try {
    // جلب السيشن من السيرفر
    const sessionRes = await api.get(`/sessions/${session.id}`);
    const sessionData = sessionRes.data;

    // حساب Total Duration (بالثواني أو بالدقائق حسب الـ API)
    const totalDuration = (sessionData.modeChanges || []).reduce((sum, seg) => {
      if (!seg.duration) return sum;
      // تحويل duration "HH:MM:SS" لثواني
      const [h, m, s] = seg.duration.split(":").map(Number);
      return sum + h * 3600 + m * 60 + s;
    }, 0);

    // تحويل الثواني لHH:MM:SS للعرض
    const formatDuration = (totalSec) => {
      const h = Math.floor(totalSec / 3600).toString().padStart(2, "0");
      const m = Math.floor((totalSec % 3600) / 60).toString().padStart(2, "0");
      const s = Math.floor(totalSec % 60).toString().padStart(2, "0");
      return `${h}:${m}:${s}`;
    };

    // جلب بيانات الدفع
    const paymentRes = await api.get(`/payments/session/${session.id}`);
    const paymentData = paymentRes.data;

    const sessionWithDetails = {
      ...sessionData,
      payment: paymentData,
      totalDuration: formatDuration(totalDuration)
    };

    // وضعها في الـ modal
    setDetailsModal({ show: true, data: sessionWithDetails });

    // تحديث الـ session في القائمة لو حابب
    setSessions(prev =>
      prev.map(s => (s.id === session.Id ? sessionWithDetails : s))
    );

  } catch (error) {
  console.error(error);
  // لو حصل خطأ، نعرض حاجة بسيطة بدل البيانات
  setDetailsModal({ 
    show: true, 
    data: { 
      id: session.id, 
      payment: null, 
      totalDuration: "--", 
      modeChanges: [], 
      items: [], 
      matches: [], 
      totalSessionPrice: 0,
      totalTimePrice: 0,
      totalItemsPrice: 0,
      grandTotal: 0,
      totalMatchPrice: 0
    } 
  });
}

};

const handleCloseDetails = () => {
  setDetailsModal({ show: false, data: null });
};


  const handleShowMatchDetails = async (match) => {
  try {
    // 1) fetch match payment
    const payRes = await api.get(`/matchpayments/match/${match.id}`);
    const payment = payRes.data?.length ? payRes.data[0] : null;

    // 2) set modal data
    setMatchDetailsModal({
      show: true,
      data: {
        ...match,
        payment: payment
      }
    });

  } catch (err) {
    console.error("Error loading match payment", err);
    setMatchDetailsModal({ show: true, data: match });
  }
};


  const handleCloseMatchDetails = () => setMatchDetailsModal({ show: false, data: null });

// useEffect(() => {
//   const setInitialFilter = async () => {
//     try {
//       const res = await api.get('/shifts/active'); 
//       const activeShift = res.data;

//       if (activeShift) {
//         // لو في active shift
//         setFrom(dayjs(activeShift.startTime).format("YYYY-MM-DDTHH:mm"));
//         // setTo(""); 
//       } else {
//         // لو مفيش shift شغال
//         setFrom(dayjs().hour(13).minute(0).format("YYYY-MM-DDTHH:mm"));
//         // setTo(dayjs().endOf("day").format("YYYY-MM-DDTHH:mm"));
//       }
//       setTo(dayjs().format("YYYY-MM-DDTHH:mm"));
//     } catch (err) {
//       console.error(err);
//       // fallback
//       setFrom(dayjs().startOf("day").format("YYYY-MM-DDTHH:mm"));
//       setTo(dayjs().endOf("day").format("YYYY-MM-DDTHH:mm"));
//     }
//   };

//   setInitialFilter();
// }, []);


  useEffect(() => {
    if ( to) {
      fetchFilteredData().finally(() => setLoading(false));
    }
  }, [from, to]);




  useEffect(() => {
  const fetchData = async () => {
    if (!from || !to) return;
    setLoading(true);
    try {
      await fetchFilteredData();
    } finally {
      setLoading(false);
    }
  };

  fetchData();
}, [from, to]);




  // Totals calculations
 
 const fetchFilteredData = async () => {
  console.log("Fetching shifts, sessions, matches with:", { from, to });

  try {
    const [sessionsRes, matchesRes, shiftsRes] = await Promise.all([
      api.get(`/sessions/filtered`, { params: { from, to } }),
      api.get(`/matches/filtered`, { params: { from, to } }),
      api.get(`/shifts/filtered`, { params: { from, to } })
    ]);

    const newShiftItems = shiftsRes.data.flatMap(s => s.shiftItems || []);
    setShiftItems(newShiftItems);
    console.log("ShiftItems loaded:", newShiftItems);

    // sessions
    const sessionsWithPayments = await Promise.all(
      sessionsRes.data.map(async (session) => {
        try {
          const payRes = await api.get(`/payments/session/${session.id}`);
          return { ...session, payment: payRes.data[0] || null };
        } catch {
          return { ...session, payment: null };
        }
      })
    );
    setSessions(sessionsWithPayments);

    // matches
    const matchesWithPayments = await Promise.all(
      matchesRes.data.map(async (match) => {
        try {
          const payRes = await api.get(`/matchpayments/match/${match.id}`);
          return { ...match, payment: payRes.data[0] || null };
        } catch {
          return { ...match, payment: null };
        }
      })
    );
    setMatches(matchesWithPayments);

  } catch (err) {
    console.error("Error fetching filtered data:", err);
  }
};


  // const sessionsTotal = sessions.reduce((sum, s) =>
  //   sum + (parseFloat(s.grandTotal ?? s.totalSessionPrice ?? 0) || 0)
  // , 0);

  const sessionsItemsTotal = sessions.reduce((sum, s) => 
  sum + (parseFloat(s.totalItemsPrice ?? 0) || 0), 0
);

const sessionsTimeTotal = sessions.reduce((sum, s) => 
  sum + (parseFloat(s.totalTimePrice ?? 0) || 0), 0
);


// {(Number(totalCash.toFixed(2)) + Number(shiftItemsTotal.toFixed(2))).toFixed(2)}

  const matchesItemsTotal = matches.reduce((acc, m) => {
    const items = m.items || m.matchItems || [];
    return acc + items.reduce((s, it) => {
      const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
      const qty = parseInt(it.quantity ?? 1, 10) || 0;
      return s + price * qty;
    }, 0);
  }, 0);

  const shiftItemsTotal = shiftItems.reduce((acc, it) => {
  const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
  const qty = parseInt(it.quantity ?? 1, 10) || 0;
  return acc + price * qty;
}, 0);

const TotalCashPrice = totalCash + shiftItemsTotal;

const sessionsTotal = sessionsItemsTotal + sessionsTimeTotal;

const totalItems = sessionsItemsTotal + shiftItemsTotal;

  const matchesMainTotal = matches.reduce((acc, m) => acc + (parseFloat(m.matchPrice ?? 0) || 0), 0);

  const totalMatchPrice = matchesMainTotal + matchesItemsTotal;
  const grandTotal = sessionsTotal + totalMatchPrice + shiftItemsTotal;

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
      <h3 className="mb-4">Shift Details</h3>
      <div className="d-flex justify-content-center">
        
      </div>

      {/* Filters */}
      <div className="d-flex gap-3 flex-wrap mb-4">
        <div>
          <label className="small text-muted">From</label>
          <input
            type="datetime-local"
            className="form-control"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>

        <div>
          <label className="small text-muted">To</label>
          <input
            type="datetime-local"
            className="form-control"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="End time (leave empty if ongoing)"
          />
        </div>

        <div className="ms-auto" onClick={() => setTotalModal(true)} style={{ cursor: "pointer" }}>
          <div className="border rounded p-2 bg-white shadow-sm text-center" style={{ minWidth: 220 }}>
            <div className="small text-muted">Total</div>
            <div className="fw-bold fs-5 text-success">{grandTotal.toFixed(2)} EGP</div>
          </div>
        </div>
      </div>

      {/* Sessions TABLE */}
      <h5 className="my-3 text-center">Sessions</h5>
      <table className="table table-hover text-center align-middle" style={{ borderRadius: "8px", overflow: "hidden" }}>
        <thead style={{ backgroundColor: "#34495E", color: "#ECF0F1" }}>
          <tr>
            <th>ID</th>
            <th>Station</th>
            <th>Mode</th>
            <th>Match</th>
            <th>Start</th>
            <th>End</th>
            <th>Payment Method</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map(session => (
            <tr
              key={session.id}
              style={{ cursor: "pointer" }}
              onClick={() => handleShowDetails(session)}
            >
              <td>{session.id}</td>
              <td>{session.stationName}</td>
              <td>
                {session.modeChanges.length > 1 ? (
                  <span className="badge" style={{ backgroundColor: "#F1C40F", color: "#2C3E50" }}>Switching</span>
                ) : session.mode === "Single" ? (
                  <span className="badge bg-primary">Single</span>
                ) : (
                  <span className="badge" style={{ backgroundColor: "#27AE60", color: "#FFF" }}>Multi</span>
                )}
              </td>
              <td>{session.matches && session.matches.length > 0 && <span>⚽</span>}</td>
              <td>{new Date(session.startTime).toLocaleString()}</td>
              <td>{session.endTime ? new Date(session.endTime).toLocaleString() : "--"}</td>
              <td>
                {session.payment
                  ? (session.payment.paymentMethod === "Cash" ? "💵 Cash" : "📲 InstaPay")
                  : "--"}
              </td>
              <td className="text-success fw-bold">{session.grandTotal.toFixed(2)} EGP</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Matches TABLE */}
      <h5 className="my-3 text-center">Matches</h5>
      <div className="table-responsive">
        <table className="table table-hover align-middle text-center">
          <thead className="bg-dark text-white">
            <tr>
              <th>ID</th>
              <th>Station</th>
              <th>Date</th>
              <th>Match Price</th>
              <th>Items Total</th>
              <th>Payment Method</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {matches.map(m => {
              const items = m.items || m.matchItems || [];
              const itemsTotal = items.reduce((s, it) => {
                const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
                const qty = parseInt(it.quantity ?? 1, 10) || 0;
                return s + price * qty;
              }, 0);
              const main = parseFloat(m.matchPrice ?? 0) || 0;
              return (
                <tr key={m.id}
                  style={{ cursor: "pointer" }}
                  onClick={() => handleShowMatchDetails(m)}
                >
                  <td>{m.id}</td>
                  <td><Badge bg="info">{m.stationId || m.stationName}</Badge></td>
                  <td>{dayjs(m.createdAt).format("YYYY-MM-DD HH:mm")}</td>
                  <td className="fw-bold">{main.toFixed(2)} EGP</td>
                  <td className="fw-bold">{itemsTotal.toFixed(2)} EGP</td>
                  <td>
                    {m.payment
                      ? (m.payment.paymentMethod === "Cash"
                          ? "💵 Cash"
                          : "📲 InstaPay")
                      : "--"}
                  </td>
                  <td className="text-success fw-bold">{(itemsTotal + main).toFixed(2)} EGP</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>


{shiftItems.length > 0 ? (
  <>
<h5 className="text-center">Shift Items</h5>
  <table className="table table-sm table-striped table-hover shadow-sm mt-3 text-center">
    <thead className="table-dark">
      <tr>
        <th>Item</th>
        <th>Qty</th>
        <th>Unit Price</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      {shiftItems.map((it) => (
        <tr key={it.id}>
          <td>{it.itemName}</td>
          <td>{it.quantity}</td>
          <td>{it.unitPrice.toFixed(2)} EGP</td>
          <td>{it.totalPrice.toFixed(2)} EGP</td>
        </tr>
      ))}
    </tbody>
    <tfoot>
      <tr>
       <td colSpan={4} className="text-center text-success fw-bold fs-5">
        {/* Total: {(activeShift?.itemsTotal ?? 0).toFixed(2)} EGP */}
        Total: {shiftItemsTotal.toFixed(2)} EGP
      </td>
      </tr>
    </tfoot>
  </table>
  </>
) : (
 ""
)}

    
  


            
<Modal show={detailsModal.show} onHide={handleCloseDetails} size="lg">
              <Modal.Header closeButton>
                <Modal.Title>🧾 تفاصيل السيشن</Modal.Title>
              </Modal.Header>
              <Modal.Body>
                {detailsModal.data && (
                  <>
                    <div className="text-center mb-3">
                      <p>🕐 <strong>Start:</strong> {dayjs(detailsModal.data.startTime).format("hh:mm:ss A")}</p>
                      <p>⏳ <strong>Total Duration:</strong> {detailsModal.data.totalDuration || "--"}</p>
                    </div>
      
                    <hr />
                    {(detailsModal.data?.modeChanges || []).length > 0 && (
                      <>
                        <h6 className="text-center mb-3">🎮 Sessions</h6>
                        {detailsModal.data.modeChanges.map((seg, i) => (
                          <div key={i} className="border rounded-3 p-3 mb-3 shadow-sm bg-light">
                            <p>🖥 <strong>PS:</strong> {seg.ps || "--"}</p>
                            <p><strong>🎮 Mode:</strong> {seg.mode}</p>
                            <p>🕐 Start: {seg.startTime ? dayjs(seg.startTime).format("hh:mm:ss A") : "--"}</p>
                            <p>🕓 End: {seg.endTime ? dayjs(seg.endTime).format("hh:mm:ss A") : "--"}</p>
                            <p>⏳ Duration: {seg.duration || "--"}</p>
                            <p>💰 Price: {seg.price || 0} EGP</p>
                          </div>
                        ))}
                      </>
                    )}
      
                    <hr/>
          
      {(detailsModal.data?.matches || []).length > 0 && (
        <>
          <hr />
          <h6 className="text-center mb-3">⚽ Matches</h6>
          {detailsModal.data.matches.map((match, i) => (
            <div key={i} className="border rounded-3 p-3 mb-3 shadow-sm bg-light">
              <div className="text-center">
      
              <p>🖥 <strong>Station:</strong> {match.stationId}</p>
              <p>💰 <strong>Match Price:</strong> {match.matchPrice.toFixed(2)} EGP</p>
              <p>🛒 <strong>Items Price:</strong> {match.itemsPrice.toFixed(2)} EGP</p>
              <p>💸 <strong>Total:</strong> {(match.matchPrice + match.itemsPrice).toFixed(2)} EGP</p>
              </div>
      
              {match.items?.length > 0 && (
                <div className="mt-2 ms-3">
                  <p><strong>Items:</strong></p>
                  {match.items.map((item, j) => (
                    <div key={j} className="ms-2 mb-2">
                      <p>📦 {item.name || item.itemName}</p>
                      <p>🔢 Quantity: {item.quantity}</p>
                      <p>💵 Unit Price: {item.price || item.unitPrice} EGP</p>
                      <p>💰 Total: {item.total || item.totalPrice} EGP</p>
                      
                      {j !== match.items.length - 1 && (
                        <hr className="my-2" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </>
      )}
      
      
                    <hr />
                    {(detailsModal.data?.items || []).length > 0 && (
                      <>
                        <h6 className="text-center mb-3">🥤 Items</h6>
                        {detailsModal.data.items.map((item, i) => (
                          <div key={i} className="border rounded-3 p-3 mb-3 shadow-sm bg-light">
                            <p><strong>📦 Item:</strong> {item.itemName}</p>
                            <p><strong>🔢 Quantity:</strong> {item.quantity}</p>
                            <p><strong>💵 Unit Price:</strong> {item.unitPrice} EGP</p>
                            <p><strong>💰 Total:</strong> {item.totalPrice} EGP</p>
                          </div>
                        ))}
                      </>
                    )}
                    
              <div className="text-center mt-3">
                <div className="d-inline-block border rounded p-4 shadow-sm fw-bold" style={{ backgroundColor: "#f8f9fa", minWidth: "300px" }}>
                  
                  <h4 className="mb-4 fw-bold">
                    💸 Total Session Price: {detailsModal.data.totalSessionPrice} EGP
                  </h4>
      
                  <div className="d-flex justify-content-between flex-nowrap gap-3 fs-5">
                    <div className="p-3 border rounded" style={{ backgroundColor: "#ffffff", minWidth: "130px" }}>
                      🕒 Total Time: {detailsModal.data.totalTimePrice} EGP
                    </div>
                    <div className="p-3 border rounded" style={{ backgroundColor: "#ffffff", minWidth: "130px" }}>
                      🛒 Total Items: {detailsModal.data.totalItemsPrice} EGP
                    </div>
                  </div>
                </div>
              </div>
      
      
                     {detailsModal.data?.matches?.length > 0 && (
                      <>
                      <div className="text-center mt-3">
                        <div className="d-inline-block border rounded p-4 shadow-sm fw-bold" style={{ backgroundColor: "#f8f9fa", minWidth: "300px" }}>
                          
                          <h4 className="mb-4 fw-bold">
                            ⚽ Total Match Price: {detailsModal.data.totalMatchPrice} EGP
                          </h4>
      
                          <div className="d-flex justify-content-between flex-nowrap gap-3 fs-5">
                            <div className="p-3 border rounded" style={{ backgroundColor: "#ffffff", minWidth: "130px" }}>
                              🕒 Match Price: {detailsModal.data.matches[0].matchPrice} EGP
                            </div>
                            <div className="p-3 border rounded" style={{ backgroundColor: "#ffffff", minWidth: "130px" }}>
                              🛒 Total Items: {detailsModal.data.totalMatchPrice - detailsModal.data.matches[0].matchPrice} EGP
                            </div>
                          </div>
                        </div>
                      </div>
                        <hr/>
                      </>
                    )}
      
                    {/* Payment Section */}
      {detailsModal.data?.payment && (
        <>
          <hr />
          <div className="text-center">
      
          <h6 className="text-center mb-3">💳 Payment</h6>
          <div className="border m-auto rounded-3 p-3 mb-3 shadow-sm bg-light" style={{ backgroundColor: "#f8f9fa", maxWidth: "600px"} }>
            <p className="fs-5">💳 Method: <strong>{detailsModal.data.payment[0]?.paymentMethod || "--"}</strong> </p>
            {detailsModal.data.payment[0]?.paymentMethod == "Cash" && (
              <>
                <p className="">💸 Amount Paid: <strong>{detailsModal.data.payment[0]?.cashPaid?.toFixed(2) || 0} EGP</strong> </p>
                <p className="">💰 Amount Remaining: <strong>{detailsModal.data.payment[0]?.cashRemaining?.toFixed(2) || 0} EGP</strong></p>
              </>
            )}
            {detailsModal.data.payment[0]?.paymentMethod == "InstaPay" && (
              <>
                <p>📲 InstaPay Paid: <strong>{detailsModal.data.payment[0]?.instaPaid?.toFixed(2) || 0} EGP</strong> </p>
                <p>💵 Cash Paid: <strong>{detailsModal.data.payment[0]?.instaCash?.toFixed(2) || 0} EGP</strong></p>
              </>
            )}
      
          
          </div>
          </div>
        </>
      )}
      
       
      
                    <h4 className="text-center mt-3 text-success fw-bolder fs-2">🧾 Total: {detailsModal.data.grandTotal} EGP</h4>
                  </>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="primary" onClick={handleCloseDetails}>إغلاق</Button>
              </Modal.Footer>
            </Modal>

             <Modal show={matchDetailsModal.show} onHide={handleCloseMatchDetails} size="lg">
                    <Modal.Header closeButton>
                      <Modal.Title>Match Details</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                      {matchDetailsModal.data ? (
                        <>
                         {/* totals */}
                          <div className="d-flex justify-content-center mb-3 gap-3">
                            <div className="p-3 border rounded text-end">
                              <div className="small text-muted">Items Price</div>
                              <div className="fw-bold">
                                {((matchDetailsModal.data.items || []).reduce((s, it) => {
                                  const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
                                  const qty = parseInt(it.quantity ?? it.qty ?? 1, 10) || 0;
                                  return s + price * qty;
                                }, 0)).toFixed(2)} EGP
                              </div>
                            </div>
            
                            <div className="p-3 border rounded text-center ">
                              <div className="small text-muted">Match Price</div>
                              <div className="fw-bold">{(parseFloat(matchDetailsModal.data.matchPrice ?? 0)).toFixed(2)} EGP</div>
                            </div>
            
                            <div className="p-3 border rounded text-center bg-light">
                              <div className="small text-muted">Total</div>
                              <div className="fw-bold fs-5 text-success">
                                {(
                                  (parseFloat(matchDetailsModal.data.matchPrice ?? 0)) +
                                  (matchDetailsModal.data.items || []).reduce((s, it) => {
                                    const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
                                    const qty = parseInt(it.quantity ?? it.qty ?? 1, 10) || 0;
                                    return s + price * qty;
                                  }, 0)
                                ).toFixed(2)} EGP
                              </div>
                            </div>
                          </div>
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <div>
                              <h5 className="mb-1">Station: <Badge bg="primary">{matchDetailsModal.data.stationId || matchDetailsModal.data.stationName}</Badge></h5>
                              <div className="text-muted">Match ID: #{matchDetailsModal.data.id} • {dayjs(matchDetailsModal.data.createdAt).format("YYYY-MM-DD HH:mm")}</div>
                            </div>
            
                            <div style={{ minWidth: 200 }} className="text-end">
                              <div className="fw-bold">Match Price: <span className="text-success">{(parseFloat(matchDetailsModal.data.matchPrice ?? 0)).toFixed(2)} EGP</span></div>
                            </div>
                          </div>
            
                          <h6>Items</h6>
                          <div className="list-group mb-3">
                            { (matchDetailsModal.data.items || []).length > 0 ? (
                              (matchDetailsModal.data.items || []).map(it => {
                                const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
                                const qty = parseInt(it.quantity ?? it.qty ?? 1, 10) || 0;
                                const total = price * qty;
                                return (
                                  <div key={it.id ?? `${it.name}-${Math.random()}`} className="list-group-item d-flex justify-content-between align-items-center">
                                    <div>
                                      <div className="fw-semibold">{it.name}</div>
                                      <div className="text-muted small">Quantity: {qty} • Unit: {price.toFixed(2)} EGP</div>
                                    </div>
                                    <div className="fw-bold">{total.toFixed(2)} EGP</div>
                                  </div>
                                );
                              })
                            ) : (
                              <div className="list-group-item text-center text-muted">No items</div>
                            )}
                          </div>

                          {/* Payment Section */}
                          {matchDetailsModal.data?.payment && (
                            <>
                              <hr />
                              <h5 className="text-center mb-3">💳 Payment</h5>

                              <div className="border rounded p-4 shadow-sm bg-light" style={{ maxWidth: 500, margin: "0 auto" }}>
                                <p className="fs-5">💳 Method: <strong>{matchDetailsModal.data.payment?.paymentMethod}</strong></p>

                                {matchDetailsModal.data.payment?.paymentMethod === "Cash" && (
                                  <>
                                    <p>💸 Amount Paid: <strong>{matchDetailsModal.data.payment?.cashPaid.toFixed(2)} EGP</strong></p>
                                    <p>💰 Remaining: <strong>{matchDetailsModal.data.payment?.cashRemaining.toFixed(2)} EGP</strong></p>
                                  </>
                                )}

                                {matchDetailsModal.data.payment?.paymentMethod === "InstaPay" && (
                                  <>
                                    <p>📲 InstaPay Paid: <strong>{matchDetailsModal.data.payment?.instaPaid.toFixed(2)} EGP</strong></p>
                                    <p>💵 Cash Paid: <strong>{matchDetailsModal.data.payment?.instaCash.toFixed(2)} EGP</strong></p>
                                  </>
                                )}
                              </div>
                            </>
                          )}

            
                         
                        </>
                      ) : (
                        <div>Loading...</div>
                      )}
                    </Modal.Body>
                    <Modal.Footer>
                      <Button variant="secondary" onClick={handleCloseMatchDetails}>Close</Button>
                    </Modal.Footer>
                  </Modal>

      {/* Totals Modal */}
<Modal show={totalModal} onHide={() => setTotalModal(false) } size="lg">
  <Modal.Header closeButton>
    <Modal.Title>Shift Totals</Modal.Title>
  </Modal.Header>

  <Modal.Body>

    {/* --- Main Totals (Sessions + Matches + Grand) --- */}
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

    {/* --- Payment Breakdown (Cash + Insta) --- */}
    <div className="d-flex gap-2">
      <div className="flex-fill border rounded p-3 text-center">
        <div className="small text-muted">Total Cash</div>
        <div className="fw-bold text-primary">{TotalCashPrice.toFixed(2)} EGP</div>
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
    <Button variant="secondary" onClick={() => setTotalModal(false)}>
      Close
    </Button>
  </Modal.Footer>
</Modal>


    </div>
  );
}