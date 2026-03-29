import React, { useState, useEffect } from "react";
import { Button, Modal } from "react-bootstrap";
import api from "../../api/axiosConfig";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { Spinner } from "react-bootstrap";


export default function SessionsTable() {
  const user = JSON.parse(localStorage.getItem("user"));
  const [loading, setLoading] = useState(true);

  const [sessions, setSessions] = useState([]);
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [detailsModal, setDetailsModal] = useState({ show: false, data: null });
  

const [totalModal, setTotalModal] = useState({ show: false, data: null });

const [deleteModal, setDeleteModal] = useState({ show: false, session: null });


const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");

const [from, setFrom] = useState("");
const [to, setTo] = useState("");


useEffect(() => {
    const fetchAllData = async () => {
      try {
        // ممكن هنا تستدعي الـ APIs
        // لو عندك fetchSessions و fetchStations ممكن تعملهم هنا
        await Promise.all([
          fetchSessions(),
          fetchStations(),
        ]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false); // بعد ما كل حاجة تحمل
      }
    };

    fetchAllData();
  }, []);

  useEffect(() => {
  setFrom(dayjs().startOf("day").format("YYYY-MM-DDTHH:mm"));
  setTo(dayjs().endOf("day").format("YYYY-MM-DDTHH:mm"));
}, []);

const inRange = (date) => {
  if (!date) return false;
  const d = dayjs(date);

  if (from && d.isBefore(dayjs(from))) return false;
  if (to && d.isAfter(dayjs(to))) return false;

  return true;
};


  const fetchSessions = async () => {
  try {
    const res = await api.get("/sessions");
    const sessionsData = res.data;

    // Fetch payment for each session
    const sessionsWithPayments = await Promise.all(
      sessionsData.map(async (session) => {
        try {
          const payRes = await api.get(`/payments/session/${session.id}`);
          return { ...session, payment: payRes.data[0] || null };
        } catch {
          return { ...session, payment: null };
        }
      })
    );

    setSessions(sessionsWithPayments);
  } catch (error) {
    console.error(error);
  }
};


  const fetchStations = async () => {
    try {
      const res = await api.get("/stations");
      setStations(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleConfirmDelete = async () => {
  try {
    const id = deleteModal.session.id;

    await api.delete(`/sessions/${id}`);

    // شيلها من الـ UI
    setSessions(prev => prev.filter(s => s.id !== id));

    toast.success("✔️ تم حذف السيشن بنجاح");

    setDeleteModal({ show: false, session: null });

  } catch (error) {
    toast.error("❌ حدث خطأ أثناء الحذف");
    console.log(error);
  }
};

//   const handleShowDetails = async (session) => {
    
//   try {
//     // fetch payment for this session
//     const res = await api.get(`/payments/session/${session.id}`);
//     const paymentData = res.data;
//     // Update sessions array with payment
//     setSessions(prev =>
//       prev.map(s =>
//         s.id === session.id ? { ...s, payment: paymentData } : s
//       )
//     );
//     setDetailsModal({ show: true, data: { ...session, payment: paymentData } });
   
//   } catch (error) {
//     console.error(error);
//     setDetailsModal({ show: true, data: { ...session, payment: null } });
//   }
// };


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


  const handleTotalClick = () => {
  const totalTime = filteredSessions.reduce((sum, s) => sum + s.totalTimePrice, 0);

  const totalItems = filteredSessions.reduce((sum, s) => {
    let itemsTotal = s.totalItemsPrice;
    if (s.matches?.length > 0) {
      itemsTotal += s.matches.reduce((ms, m) => ms + m.itemsPrice, 0); // مجموع items price بس
    }
    return sum + itemsTotal;
  }, 0);

  const totalMatchTime = filteredSessions.reduce((sum, s) => {
    if (s.matches?.length > 0) {
      return sum + s.matches.reduce((ms, m) => ms + m.matchPrice, 0); // فقط matchPrice
    }
    return sum;
  }, 0);

  setTotalModal({ show: true, data: { totalTime, totalItems, totalMatchTime } });
};

const filteredSessions = sessions.filter(session => {
  const byStation = selectedStation ? session.stationId === parseInt(selectedStation) : true;

  const byRange = inRange(session.startTime);

  const byPayment = selectedPaymentMethod
    ? (session.payment && session.payment.length > 0
        ? session.payment[0].paymentMethod === selectedPaymentMethod
        : false)
    : true;

  return byStation && byRange && byPayment;
});


  const totalPrice = filteredSessions.reduce((sum, session) => sum + session.grandTotal, 0);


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
    <div className="p-4 bg-light" style={{ borderRadius: "12px", boxShadow: "0 4px 10px rgba(0,0,0,0.08)" }}>
      <h3 className="mb-4" style={{ color: "#2C3E50" }}>Sessions Dashboard</h3>

      {/* Filters Row + Total */}
<div className="d-flex justify-content-between align-items-center mb-4">

  {/* Filters (Left) */}
  <div className="d-flex gap-3">
    <select
      className="form-select"
      value={selectedStation}
      onChange={(e) => setSelectedStation(e.target.value)}
      style={{ maxWidth: "200px" }}
    >
      <option value="">All Stations</option>
      {stations.map(st => (
        <option key={st.id} value={st.id}>{st.name}</option>
      ))}
    </select>

    <select
    className="form-select"
    value={selectedPaymentMethod}
    onChange={(e) => setSelectedPaymentMethod(e.target.value)}
    style={{ maxWidth: "180px" }}
  >
    <option value="">All Payments</option>
    <option value="Cash">Cash</option>
    <option value="InstaPay">InstaPay</option>
  </select>

    <div className="d-flex gap-3 mb-3">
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
    />
  </div>
</div>

    {/* Payment Method Filter */}
  
  </div>

  {/* Total (Right) */}
  <div className="" style={{cursor: "pointer"}}  onClick={handleTotalClick}>
    <div style={{ minWidth: 220 }} className="border rounded p-2 text-center shadow-sm bg-white">
      <div className="small text-muted">Total</div>
      <div className="fw-bold fs-5 text-success">{totalPrice.toFixed(2)} EGP</div>
    </div>
  </div>


  </div>


      {/* Sessions Table */}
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
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredSessions.map(session => (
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
              <td>
                {session.matches && session.matches.length > 0 && (
                  <span style={{ marginLeft: "6px" }}>⚽</span>
                )}
              </td>
              <td>{new Date(session.startTime).toLocaleString()}</td>
              <td>{session.endTime ? new Date(session.endTime).toLocaleString() : "--"}</td>
              <td>{session.payment?.paymentMethod == "Cash"? "💵 Cash" : "📲 InstaPay"|| "--"}</td>
              <td>${session.grandTotal.toFixed(2)}</td>
              <td>
                {/* <Button
                  className="btn-sm me-2"
                  style={{ backgroundColor: "#FFC107", color: "#fff", border: "none" }}
                  onClick={(e) => { e.stopPropagation(); handleShowDetails(session); }}
                >
                  📝
                </Button> */}
               <Button
  className="btn-sm"
  style={{ backgroundColor: "#DC3545", color: "#fff", border: "none" }}
  onClick={(e) => {
    e.stopPropagation();

    if (!user?.isAdmin) {
      toast.error("❌ أنت لست Admin — لا يمكن الحذف!");
      return;
    }

    setDeleteModal({ show: true, session }); // ده بديل الـ alert
  }}
>
  🗑
</Button>


                 
                
              </td>
            </tr>
          ))}
        </tbody>
      </table>


      {/* Details Modal */}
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
      <p className="fs-5">💳 Method: <strong>{detailsModal.data.payment[0].paymentMethod || "--"}</strong> </p>
      {detailsModal.data.payment[0].paymentMethod == "Cash" && (
        <>
          <p className="">💸 Amount Paid: <strong>{detailsModal.data.payment[0].cashPaid?.toFixed(2) || 0} EGP</strong> </p>
          <p className="">💰 Amount Remaining: <strong>{detailsModal.data.payment[0].cashRemaining?.toFixed(2) || 0} EGP</strong></p>
        </>
      )}
      {detailsModal.data.payment[0].paymentMethod == "InstaPay" && (
        <>
          <p>📲 InstaPay Paid: <strong>{detailsModal.data.payment[0].instaPaid?.toFixed(2) || 0} EGP</strong> </p>
          <p>💵 Cash Paid: <strong>{detailsModal.data.payment[0].instaCash?.toFixed(2) || 0} EGP</strong></p>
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


      <Modal show={totalModal.show} onHide={() => setTotalModal({ show: false, data: null })} size="md">
  <Modal.Header closeButton>
    <Modal.Title>🧾 Totals for Sessions</Modal.Title>
  </Modal.Header>
  <Modal.Body>

    <div  className="d-flex gap-2">
      <div className="flex-fill border rounded p-3 text-center">
          <div className="small text-muted">Total Time Prices</div>
          <div className="fw-bold">{(totalModal.data?.totalTime ?? 0).toFixed(2)} EGP</div>
      </div>
      <div className="flex-fill border rounded p-3 text-center">
          <div className="small text-muted">Total Items Prices</div>
          <div className="fw-bold">{(totalModal.data?.totalItems ?? 0).toFixed(2)} EGP</div>
      </div>
      <div className="flex-fill border rounded p-3 text-center">
          <div className="small text-muted">Total Matches Prices</div>
          <div className="fw-bold">{(totalModal.data?.totalMatchTime ?? 0).toFixed(2)} EGP</div>
      </div>
    </div>
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={() => setTotalModal({ show: false, data: null })}>Close</Button>
  </Modal.Footer>
      </Modal>


          <Modal
  show={deleteModal.show}
  onHide={() => setDeleteModal({ show: false, session: null })}
  centered
>
  <Modal.Header closeButton>
    <Modal.Title>⚠️ تأكيد الحذف</Modal.Title>
  </Modal.Header>

  <Modal.Body className="text-center">
    <p className="fw-bold fs-5">
      هل أنت متأكد أنك تريد حذف السيشن رقم:{" "}
      <span className="text-danger">{deleteModal.session?.id}</span>؟
    </p>

    <p>هذا الإجراء لا يمكن التراجع عنه.</p>
  </Modal.Body>

  <Modal.Footer className="d-flex justify-content-between">
    <Button
      variant="secondary"
      onClick={() => setDeleteModal({ show: false, session: null })}
    >
      إلغاء
    </Button>

    <Button
      variant="danger"
      onClick={handleConfirmDelete}
    >
      حذف نهائيًا
    </Button>
  </Modal.Footer>
</Modal>

    </div>
  );
}
