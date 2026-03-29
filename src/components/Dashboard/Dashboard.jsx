import React, { useEffect, useState } from "react";
import api from "../../api/axiosConfig";
import AddItemModal from "../Modals/AddItemModal";
import MatchesPanel from "../Modals/MatchesPanel";
import PaymentModal from "../Modals/PaymentModal";

import PSSelector from "../Transfer/PSSelector"
import ModeSelector from "../Transfer/ModeSelector"

import dayjs from "dayjs";
import { Modal, Button, Form } from "react-bootstrap";
import { FaCalendarCheck, FaPlay, FaStop, FaPause  } from "react-icons/fa";
import { PiPlayPauseDuotone } from "react-icons/pi";
import { BiInfoCircle, BiPlusCircle, BiAlarm, BiBell, BiFootball, BiTransfer  } from "react-icons/bi";
import { MdChangeCircle } from "react-icons/md";
import { toast } from "react-toastify";
import { Spinner } from "react-bootstrap";


export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [stations, setStations] = useState([]);
  const [sessions, setSessions] = useState({});
  const [confirmModal, setConfirmModal] = useState({ show: false, station: null });
  // const [confirmAddModal, setConfirmAddModal] = useState({ show: false });


      const [alertReservationModal, setAlertReservationModal] = useState({ show: false, station: null, reservations: [],  });


      // داخل الـ Dashboard component
  const [paymentModalShow, setPaymentModalShow] = useState(false);
  const [paymentSession, setPaymentSession] = useState({ id: null, total: 0 });  


const handleOpenPayment = () => {
  if (!detailsModal?.data?.id) {
    toast.error("❌ Session ID is missing!");
    console.log("DETAILS MODAL DATA:", detailsModal.data); // <-- هنا تشوف الـ data
    return;
  }
  setPaymentSession({
    id: detailsModal.data.id,        // هنا تأكد انها موجودة
    total: detailsModal.data.grandTotal,
  });

  setPaymentModalShow(true);
};

  const handleClosePayment = () => setPaymentModalShow(false);

  // الدالة اللي هنبعتها للـ Modal
const handlePaymentDone = (sessionId) => {
  if (detailsModal.data && detailsModal.data.id === sessionId) {
    setDetailsModal(prev => ({
      ...prev,
      data: { ...prev.data, paid: true }
    }));
  }
};


  const [detailsModal, setDetailsModal] = useState({ show: false, data: null, fromEndSession: false });
  const [switchModal, setSwitchModal] = useState({ show: false, station: null, mode: "" });
  const [addItemModal, setAddItemModal] = useState({
      show: false,
      station: null,
      sessionId: null,
      matchId: null,
      mode: "session" // "session" or "match"
    });
  const [confirmDelete, setConfirmDelete] = useState({ show: false, index: null, item: null });

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [stationItems, setStationItems] = useState({});

  const [reservations, setReservations] = useState([]);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [reservationModal, setReservationModal] = useState(false);
  const today = dayjs().format("YYYY-MM-DD");

  // Matches panel state
// ---------------- Matches Section ----------------
const [showMatchesPanel, setShowMatchesPanel] = useState(false);
const [matchData, setMatchData] = useState({ matchPrice: "", itemsPrice: "" });
// const [matchItems, setMatchItems] = useState([]);


// State للـ transfer
// =======================
// 🔥 STATE
// =======================
const [transferMode, setTransferMode] = useState(false);
const [transferFrom, setTransferFrom] = useState(null);
const [transferTo, setTransferTo] = useState(null);

const [transferValues, setTransferValues] = useState({
  mode: "",
  psSelected: ""
});


// =======================
// 🔥 handleChange — للكروت العادية بس
// =======================
const handleChange = (stationId, field, value) => {
  setSessions(prev => ({
    ...prev,
    [stationId]: {
      ...prev[stationId],
      [field]: value,
    }
  }));
};


// =======================
// 🔥 عند الضغط على Transfer في محطة
// =======================
const handleTransfer = (station) => {
  if (!sessions[station.id]?.id) return;

  setTransferMode(true);

  setTransferFrom({
    ...station,
    sessionId: sessions[station.id].id,
    startTime: sessions[station.id].startTime,
    mode: sessions[station.id].mode,
    psSelected: sessions[station.id].psSelected,
  });

  setTransferTo(null);
  setTransferValues({ mode: "", psSelected: "" });
};



// =======================
// 🔥 POST: تنفيذ النقل
// =======================
const handleTransferNow = async () => {
  if (!transferTo || !transferFrom) return;

  const { mode, psSelected } = transferValues;

  // هل المحطة الجديدة تحتاج اختيار PS؟
  const requiresPS = transferTo.ps === "Both";

  if (!mode || (requiresPS && !psSelected)) {
    toast.error("اختر الـ Mode والجهاز قبل النقل");
    return;
  }

  await api.post(`/Sessions/${transferFrom.sessionId}/transfer`, {
    newStationId: transferTo.id,
    mode,
    psSelected: psSelected || transferTo.ps || "PS5"
  });

  setSessions(prev => {
  const updated = { ...prev };

  // نحذف الـ session القديمة من المحطة السابقة
  delete updated[transferFrom.id];

  // نضيف session جديدة للمحطة الجديدة
  updated[transferTo.id] = {
    ...prev[transferFrom.id],
    mode: transferValues.mode,
    psSelected: transferValues.psSelected || transferTo.ps || "PS5",
    startTime: prev[transferFrom.id].startTime,
    endTime: null, // شغال دلوقتي
  };

  return updated;
});


setTransferMode(false);
setTransferFrom(null);
setTransferTo(null);
setTransferValues({ mode: "", psSelected: "" });
toast.success("تم النقل بنجاح");

};








 useEffect(() => {
  api.get(`/Reservations?date=${today}`)
   .then(res => setReservations(res.data))
   .catch(err => console.error(err));
}, []);

  const fetchItems = async () => {
  try {
    const res = await api.get("/Items", {
      headers: { Authorization: `Bearer ${token}` }
    });
    setItems(res.data);
  } catch (err) {
    console.error("Error fetching items:", err);
  }
};


   

  const token = localStorage.getItem("token");



useEffect(() => {
  fetchItems();
}, []);


  // Load stations
  
  useEffect(() => {
  if (!addItemModal.show) return;

  // reset
  setSelectedCategory("");
  setSelectedItem(null);
  setQuantity(1);

  // لو الوضع match
  if (addItemModal.mode === "match") {
    setItems(items);          // items جاي من parent
    setCategories(categories); // categories جاي من parent
  }
}, [addItemModal.show]);

  
useEffect(() => {
  const fetchStations = async () => {
    try {
      setLoading(true);  // ⬅️ نبدأ الـ Spinner قبل الطلب
      const res = await api.get("/Stations", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStations(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false); // ⬅️ نوقف الـ Spinner بعد انتهاء الطلب
    }
  };

  fetchStations();
}, [token]);


  // Load active sessions
 useEffect(() => {
  const fetchActiveSessions = async () => {
    try {
      setLoading(true);  // ⬅️ شغّل Spinner قبل الطلب
      const res = await api.get("/Sessions/active", { 
        headers: { Authorization: `Bearer ${token}` } 
      });

      const activeSessions = {};
      res.data.forEach(s => {
        activeSessions[s.stationId] = {
          id: s.id,
          startTime: s.startTime,
          mode: s.mode,
          psSelected: s.ps || (s.stationPs === "Both" ? null : s.stationPs),
          duration: "0h 0m 0s",
          switches: s.segments.map(seg => ({
            ps: seg.ps || "--",
            mode: seg.mode,
            startTime: seg.startTime,
            endTime: seg.endTime,
            price: seg.price,
            duration: seg.duration,
          })),
          totalPrice: s.totalPrice || 0,
        };
      });

      setSessions(activeSessions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false); // ⬅️ وقف Spinner بعد انتهاء الطلب
    }
  };

  fetchActiveSessions();
}, [token]);

  // Load Items
  useEffect(() => {
    api.get("/Items").then(res => {
      setItems(res.data);
      const uniqueCats = [...new Set(res.data.map(i => i.categoryName))];
      setCategories(uniqueCats);
    });
  }, []);

  // Live duration update
//   useEffect(() => {
//   const interval = setInterval(() => {
//     setSessions(prev => {
//       const updated = { ...prev };
//       Object.keys(updated).forEach(stationId => {
//         const s = updated[stationId];

//         // لو السيشن شغالة ومش Paused
//         if (s.startTime && !s.endTime && !s.paused) {
//           const durationMs = new Date() - new Date(s.startTime);
//           const hours = Math.floor(durationMs / 1000 / 60 / 60);
//           const minutes = Math.floor((durationMs / 1000 / 60) % 60);
//           const seconds = Math.floor((durationMs / 1000) % 60);
//           updated[stationId].duration = `${hours}h ${minutes}m ${seconds}s`;

//         // لو السيشن Paused ثبت الـ duration بدون تحديثه
//         } else if (s.paused && s.pausedDuration) {
//           updated[stationId].duration = s.pausedDuration;

//         // لو السيشن Paused لكن مفيش pausedDuration بعد
//         } else if (s.paused) {
//           const durationMs = new Date() - new Date(s.startTime);
//           const hours = Math.floor(durationMs / 1000 / 60 / 60);
//           const minutes = Math.floor((durationMs / 1000 / 60) % 60);
//           const seconds = Math.floor((durationMs / 1000) % 60);
//           updated[stationId].duration = `${hours}h ${minutes}m ${seconds}s`;
//         }
//       });
//       return updated;
//     });
//   }, 1000);

//   return () => clearInterval(interval);
// }, []);







  useEffect(() => {
  if (addItemModal.show && addItemModal.station) {
    const stationId = addItemModal.station.id;
    api.get(`/PreSessionItems?stationId=${stationId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setStationItems(prev => ({ ...prev, [stationId]: res.data })))
      .catch(err => console.error(err));
  }
}, [addItemModal.show]);

const handleStart = async (station) => {
  const s = sessions[station.id];
  if (s?.id) return toast("❌ السيشن مفتوحة بالفعل!");
  if (!s?.mode) return toast("اختر النظام (Single / Multi) أولاً!");
  if (station.type === "Partition" && station.ps === "Both" && !s?.psSelected)
    return toast("اختر نوع الجهاز (PS4 / PS5) أولاً!");

  // فلترة الحجوزات
  const stationReservations = reservations?.filter(r => r.stationId === station.id);
  const todayReservations = stationReservations.filter(r =>
    dayjs(r.date).isSame(dayjs(), "day")
  );

  if (todayReservations.length > 0) {
    console.log("فتح المودال مع كل الحجوزات:", todayReservations);
    setAlertReservationModal({
      show: true,
      station,
      reservations: todayReservations,
    });
    return;
  }

  await startSession(station);
};

  const startSession = async (station) => {
  console.log("startSession called for station:", station);
  const s = sessions[station.id];
  if (!s) {
    console.warn("No session data found for this station");
    return toast("❌ لا يوجد بيانات للسيشن");
  }

  try {
    const res = await api.post(
      "/Sessions",
      {
        stationId: station.id,
        mode: s.mode,
        ps: station.ps === "Both" ? s.psSelected : station.ps,
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("API response:", res.data);

    setSessions(prev => ({
      ...prev,
      [station.id]: {
        id: res.data.id,
        startTime: res.data.startTime,
        mode: res.data.mode,
        psSelected: station.ps === "Both" ? s.psSelected : station.ps,
        duration: "0h 0m 0s",
        switches: [],
        totalPrice: 0,
      },
    }));

    toast("✅ تم بدء السيشن بنجاح");
  } catch (err) {
    console.error("Error starting session:", err);
    toast("❌ حدث خطأ أثناء بدء السيشن");
  }
};


  const handleSwitchClick = (station) => setSwitchModal({ show: true, station, mode: "" });
  const handleConfirmSwitch = async () => {
    const station = switchModal.station;
    const s = sessions[station.id];
    if (!s?.id) return alert("❌ No active session");
    if (!switchModal.mode) return alert("❌ اختر النظام قبل التأكيد!");
    try {
      const res = await api.put(`/Sessions/${s.id}/switch-mode`, {
        mode: switchModal.mode,
        ps: station.ps === "Both" ? s.psSelected : station.ps
      }, { headers: { Authorization: `Bearer ${token}` }});
      const updated = res.data;
      setSessions(prev => ({
        ...prev,
        [station.id]: {
          ...prev[station.id],
          mode: updated.newMode,
          totalPrice: updated.totalPrice,
          switches: [...(prev[station.id].switches || []), {
            mode: updated.newMode,
            time: dayjs().format("HH:mm:ss"),
            totalPrice: updated.totalPrice
          }],
        }
      }));
      setSwitchModal({ show: false, station: null, mode: "" });
    } catch (err) {
      console.error(err.response || err);
      alert("❌ حدث خطأ أثناء تغيير النظام");
    }
  };

  // End session
  const handleEndClick = (station) => setConfirmModal({ show: true, station });
 const handleConfirmEnd = async () => {
  const station = confirmModal.station;
  const s = sessions[station.id];
  if (!s?.id) {
    alert("❌ No active session");
    setConfirmModal({ show: false, station: null });
    return;
  }

  try {
    const res = await api.post(`/Sessions/${s.id}/end`, null, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = res.data;

    const sessionDetails = {
      id: data.id,
      startTime: data.startTime,
      endTime: data.endTime,
      totalDuration: data.totalDuration,
      segments: data.modeChanges?.map(seg => ({
        ps: seg.ps || "--",
        mode: seg.mode,
        startTime: seg.startTime,
        endTime: seg.endTime,
        duration: seg.duration,
        price: seg.price,
      })) || [],
      items: data.items?.map(item => ({
        name: item.itemName || item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice || item.price,
        totalPrice: item.totalPrice || item.total,
      })) || [],
      matches: data.matches?.map(match => ({
        matchPrice: match.matchPrice,
        itemsPrice: match.itemsPrice,
        totalPrice: match.totalPrice,
        items: match.items?.map(item => ({
          name: item.itemName || item.name,
          quantity: item.quantity,
          price: item.unitPrice || item.price,
          total: item.totalPrice || item.total,
        })) || [],
      })) || [],
      totalTimePrice: data.totalTimePrice || 0,
      totalItemsPrice: data.totalItemsPrice || 0,
      totalSessionPrice: data.totalSessionPrice || 0,
      totalMatchPrice: data.totalMatchPrice || 0,
      grandTotal: data.grandTotal || 0,
    };

    setConfirmModal({ show: false, station: null });
    toast.success("تم إنهاء الجلسة بنجاح وتحديث المخزون!");
    setDetailsModal({ show: true, data: sessionDetails, fromEndSession: true });
    setSessions(prev => ({ ...prev, [station.id]: {} }));

  } catch (err) {
    console.error(err);
    alert("❌ Error ending session");
    setConfirmModal({ show: false, station: null });
  }
};

  const handleCancelEnd = () => setConfirmModal({ show: false, station: null });
  const handleCloseDetails = () => setDetailsModal({ show: false, data: null });
  const handleInfoClick = async (stationId) => {
    try {
      const res = await api.get(`/Sessions/live-details/${stationId}`, { headers: { Authorization: `Bearer ${token}` } });
      setDetailsModal({ show: true, data: res.data, fromEndSession: false });
    } catch (err) { console.error(err); alert("❌ No active session for this station"); }
  };

const handleConfirmMatch = async (stationId) => {
  try {
    const match = matchData.stations[stationId];

    const res = await api.post("/Matches/EndMatch", {
      stationId,
      matchPrice: parseFloat(match.matchPrice) || 0,
      items: match.items.map(i => ({
        name: i.itemName,
        price: i.price,
        quantity: i.quantity
      }))
    }, { headers: { Authorization: `Bearer ${token}` } });

    toast.success("✅ Match ended successfully!");

    // تحديث الـ state عشان يتشال الماتش من الواجهة فورًا
    setMatchData(prev => ({
      ...prev,
      stations: {
        ...prev.stations,
        [stationId]: {
          ...prev.stations[stationId],
          started: false,
          confirmed: true,
          matchPrice: 0,
          itemsPrice: 0,
          items: []
        }
      }
    }));
  } catch (err) {
    console.error(err);
    toast.error("❌ Error confirming match");
  }
};


// const handlePauseClick = async (station) => {
//   const s = sessions[station.id]; // سيشن المحطة
//   if (!s?.id) {
//     toast.error("❌ No active session to pause!");
//     return;
//   }

//   try {
//     await api.post(`/Sessions/${s.id}/pause`, null, {
//       headers: { Authorization: `Bearer ${token}` }
//     });
//     toast.success("Session paused successfully");
    
//     // تحديث البيانات لو حابب
//     setSessions(prev => ({
//       ...prev,
//       [station.id]: {
//         ...prev[station.id],
//         paused: true,        // ممكن تستخدمه للـ UI
//         pauseTime: new Date() // تسجل وقت البوز
//       }
//     }));

//   } catch (error) {
//     console.error(error);
//     toast.error("Failed to pause session");
//   }
// };


// 1️⃣ عند الضغط على Pause
const handlePauseClick = async (station) => {
  const s = sessions[station.id];
  if (!s?.id) return toast.error("❌ No active session to pause!");

  try {
    await api.post(`/Sessions/${s.id}/pause`, null, { headers: { Authorization: `Bearer ${token}` } });

    const now = new Date();
    const durationMs = now - new Date(s.startTime);
    const hours = Math.floor(durationMs / 1000 / 60 / 60);
    const minutes = Math.floor((durationMs / 1000 / 60) % 60);
    const seconds = Math.floor((durationMs / 1000) % 60);
    const durationStr = `${hours}h ${minutes}m ${seconds}s`;

    setSessions(prev => ({
      ...prev,
      [station.id]: {
        ...prev[station.id],
        paused: true,
        pausedDuration: durationStr, // ✅ هنا نسجل الوقت عند البوز
      }
    }));

    toast.success("Session paused successfully");
  } catch (error) {
    console.error(error);
    toast.error("Failed to pause session");
  }
};

// 2️⃣ في interval اللي بيحدث الـ duration
useEffect(() => {
  const interval = setInterval(() => {
    setSessions(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(stationId => {
        const s = updated[stationId];

        if (s.startTime && !s.endTime && !s.paused) {
          const durationMs = new Date() - new Date(s.startTime);
          const hours = Math.floor(durationMs / 1000 / 60 / 60);
          const minutes = Math.floor((durationMs / 1000 / 60) % 60);
          const seconds = Math.floor((durationMs / 1000) % 60);
          updated[stationId].duration = `${hours}h ${minutes}m ${seconds}s`;
        } 
        // لو paused، ثبت الـ pausedDuration بدون تعديل
        else if (s.paused && s.pausedDuration) {
          updated[stationId].duration = s.pausedDuration;
        }
      });
      return updated;
    });
  }, 1000);

  return () => clearInterval(interval);
}, []);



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
  <div className="container py-4">
        <Button
            variant="outline-primary"
            className="matches-toggle-btn"
            onClick={() => setShowMatchesPanel(!showMatchesPanel)}
        >
            <BiFootball size={22} /> Matches
        </Button>
      <div className="row g-4">
        {stations.map(station => {
          const s = sessions[station.id] || {};

        let cardClass = "card text-center shadow w-100 h-100";

          const running = !!s.startTime && !s.endTime;

          // بعد ما transferMode يبقى false، نقلل الاعتماد على transferFrom
          const isOld = transferMode && transferFrom?.id === station.id;
          const isBusy = running;
          const isFree = !isBusy;

          if (transferMode) {
            if (isBusy && !isOld) {
              cardClass += " opacity-25 not-allowed";
            } else if (isOld) {
              cardClass += " opacity-25 not-allowed";
            } else if (isFree) {
              if (!transferTo) {
                cardClass += " highlight-free";
              } else if (transferTo?.id === station.id) {
                cardClass += " highlight-selected";
              } else {
                cardClass += " opacity-25 not-allowed";
              }
            }
          }
          const stationReservations = reservations?.filter(r => r.stationId === station.id);
          const todayReservations = stationReservations.filter(r => 
            dayjs(r.date).isSame(dayjs(), "day")
          );
          const hasTodayReservation = todayReservations.length > 0;
          return (
            <div key={station.id} className="col-12 col-md-6 col-lg-4 d-flex"
            onClick={() => {
              if (transferMode && isFree) {
                setTransferTo(station); // تحديد المحطة الفاضية فقط
              }
            }}>
              <div className={`${cardClass} border-0 shadow-lg w-100 h-100 position-relative ${running ? "bg-dark text-light" : "bg-light"}`} style={{ borderRadius: "1rem" }}>
                {/* أيقونة الحجز لليوم بس */}
                {hasTodayReservation && !running && (
                  <div
                    onClick={() => {
                      setSelectedReservation(todayReservations);
                      setReservationModal(true);
                    }}
                    style={{
                      position: "absolute",
                      top: "10px",
                      right: "10px",
                      cursor: "pointer",
                    }}
                  >
                    <FaCalendarCheck size={24} color="#2ba896ff" title="فيه حجز اليوم" />
                  </div>
                )}
                {running && (
                  <>
                    {/* أيقونة info تبقى جنب الجرس */}
                    <BiInfoCircle
                      size={28}
                      color="#a6ae88ff"
                      className="position-absolute"
                      style={{ top: "10px", left: "10px", cursor: "pointer" }}
                      onClick={() => handleInfoClick(station.id)}
                    />
                    

                    {/* أيقونة calendar تتحرك مكان info السابقة */}
                    {hasTodayReservation && (
                      <div
                        onClick={() => {
                          setSelectedReservation(todayReservations);
                          setReservationModal(true);
                        }}
                        style={{
                          position: "absolute",
                          top: "10px",
                          right: "40px",
                          cursor: "pointer",
                        }}
                      >
                        <FaCalendarCheck className="me-2" size={24} color="#2ba896ff" title="فيه حجز اليوم" />
                      </div>
                    )}
                    {/* أيقونة plus */}
                    <BiPlusCircle
                      size={30}
                      color="#72e128ff"
                      className="position-absolute "
                      style={{ top: "10px", right: "10px", cursor: "pointer" }}
                      onClick={() => setAddItemModal({
                        show: true,
                        station,
                        sessionId: s?.id,
                        matchId:  null,
                        mode: "session"
                      })}
                    />
                  </>
                )}
                <div className="card-body"
                  style={{ cursor: transferMode && isFree ? "pointer" : "default" }}>
                  <h5 className="card-title fw-bold mb-2">🎮 {station.name}</h5>
                  {station.type === "Room" && <p>🏠 Room</p>}
                  {station.type === "Partition" && <p>🎮 {station.ps === "Both" ? s.psSelected || "--" : station.ps}</p>}

                    {!running && (
                      <>
                        <PSSelector
                          station={station}
                          values={transferMode && transferTo?.id === station.id ? transferValues : s}
                          setValues={
                            transferMode && transferTo?.id === station.id
                              ? setTransferValues
                              : (valueUpdater) =>
                                  handleChange(
                                    station.id,
                                    "psSelected",
                                    valueUpdater(s).psSelected
                                  )
                          }
                        />

                        <ModeSelector
                          values={transferMode && transferTo?.id === station.id ? transferValues : s}
                          setValues={
                            transferMode && transferTo?.id === station.id
                              ? setTransferValues
                              : (valueUpdater) =>
                                  handleChange(
                                    station.id,
                                    "mode",
                                    valueUpdater(s).mode
                                  )
                          }
                        />
                      </>
                    )}
                    {running && (
                      <>
                        <p className="mt-3">
                          🕐 Start: {s.startTime ? dayjs(s.startTime).format("hh:mm:ss A") : "--"} <br />
                          ⏳ Duration: {s.duration || "--"}<br />
                        </p>
                        
                        </>
                    )}

                  <div className="d-grid gap-2 mt-3">
                    {/* زر Pause */}
                    {running && (
                      <Button
                        variant={sessions[station.id]?.paused ? "warning" : "outline-warning"}
                        className="fw-bold d-flex align-items-center justify-content-center gap-2 btn-hover"
                        onClick={() => handlePauseClick(station)}
                      >
                        {sessions[station.id]?.paused ? (
                          <>
                            <PiPlayPauseDuotone size={20} /> Paused
                          </>
                        ) : (
                          <>
                            <FaPause size={20} /> Pause
                          </>
                        )}
                      </Button>
                    )}


                    {/* زر Switch Mode */}
                    {running && (
                      <Button
                        variant="primary"
                        className="fw-bold d-flex align-items-center justify-content-center gap-2 btn-hover"
                        onClick={() => handleSwitchClick(station)}
                      >
                        <MdChangeCircle size={20} /> Switch Mode
                      </Button>
                    )}

                    {/* زر Transfer */}
                    {running && !transferMode && (
                      <Button
                        variant="light"
                        className="fw-bold d-flex align-items-center justify-content-center gap-2 btn-hover"
                        onClick={() => handleTransfer(station)}
                      >
                        <BiTransfer size={20} /> Transfer
                      </Button>
                    )}

                    {/* زر Transfer Now */}
                    {transferMode && transferTo?.id === station.id && (
                      <Button
                        variant="dark"
                        className="fw-bold d-flex align-items-center justify-content-center gap-2 btn-hover"
                        onClick={handleTransferNow}
                      >
                        <BiTransfer size={20} /> Transfer Now
                      </Button>
                    )}

                    {/* زر Start / End */}
                    {(running || !running) && !transferMode && (
                      <Button
                      onClick={() => (running ? handleEndClick(station) : handleStart(station))}
                      variant={running ? "danger" : "success"}
                      className="fw-bold d-flex align-items-center justify-content-center gap-2 btn-hover"
                    >
                      {running ? <><FaStop /> End</> : <><FaPlay /> Start</>}
                    </Button>

                    )}
                    
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

{/* Modal عرض تفاصيل الحجز */}
<Modal
  show={reservationModal}
  onHide={() => setReservationModal(false)}
  centered
>
  <Modal.Header closeButton>
    <Modal.Title>📅 حجوزات اليوم</Modal.Title>
  </Modal.Header>

  <Modal.Body>
    {selectedReservation && selectedReservation.length > 0 ? (
      <div>
        {selectedReservation.map((res, index) => (
          <div
            key={res.id || index}
            style={{
              border: "1px solid #ddd",
              borderRadius: "10px",
              padding: "12px",
              marginBottom: "12px",
              backgroundColor: res.confirmed ? "#e6ffe6" : "#f9f9f9",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
            }}
          >
            <p className="m-0">
              <strong>👤 Name:</strong> {res.customerName}
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <p style={{ margin: 0 }}>
                <strong>📞 Phone:</strong> {res.phoneNumber}
              </p>
              {res.confirmed && (
                <span
                  style={{
                    color: "green",
                    fontSize: "22px",
                    marginLeft: "10px",
                  }}
                  title="Confirmed"
                >
                  ✅
                </span>
              )}
            </div>

            <p>
              <strong>🕒 Time:</strong>{" "}
              {res.startTime
                ? dayjs(`${res.date.split("T")[0]}T${res.startTime}`).format(
                    "hh:mm A"
                  )
                : "غير محدد"}
            </p>

            {res.endTime && (
              <p>
                <strong>🏁 End Time:</strong>{" "}
                {dayjs(`${res.date.split("T")[0]}T${res.endTime}`).format(
                  "hh:mm A"
                )}
              </p>
            )}
          </div>
        ))}
      </div>
    ) : (
      <p>لا توجد حجوزات اليوم لهذا الجهاز.</p>
    )}
  </Modal.Body>

  <Modal.Footer>
    <Button variant="secondary" onClick={() => setReservationModal(false)}>
      إغلاق
    </Button>
  </Modal.Footer>
</Modal>
{/* Modal تنبيه ان في حجز*/}
{alertReservationModal.show && (
  <Modal
    key={alertReservationModal.station?.id || "modal"}
    show={alertReservationModal.show}
    onHide={() =>
      setAlertReservationModal({ show: false, station: null, reservations: [] })
    }
    centered
  >
    <Modal.Header closeButton>
      <Modal.Title>⚠️ تنبيه</Modal.Title>
    </Modal.Header>

    <Modal.Body>
      {alertReservationModal.reservations?.length > 0 ? (
        <>
          <p>يوجد حجز اليوم في هذا الجهاز:</p>
          <ul>
            {alertReservationModal.reservations.map((r, i) => (
              <li key={i}>
                🧍‍♂️ <strong>{r.customerName || "غير معروف"}</strong> — 🕒{" "}
                {r.startTime
                  ? dayjs(`${r.date.split("T")[0]}T${r.startTime}`).format("hh:mm A")
                  : "غير محدد"}{" "}
                📞 {r.phoneNumber || "—"}
              </li>
            ))}
          </ul>
          <p>هل تريد البدء على أي حال؟</p>
        </>
      ) : (
        <p>لا توجد بيانات حجوزات</p>
      )}
    </Modal.Body>

    <Modal.Footer>
      <Button
        variant="secondary"
        onClick={() =>
          setAlertReservationModal({ show: false, station: null, reservations: [] })
        }
      >
        Cancel
      </Button>
      <Button
        variant="danger"
        onClick={async () => {
          const stationToStart = alertReservationModal.station;
          if (!stationToStart) return toast("❌ Station غير موجود!");
          setAlertReservationModal({ show: false, station: null, reservations: [] });
          await startSession(stationToStart);
        }}
      >
        Start Anyway
      </Button>
    </Modal.Footer>
  </Modal>
)}
      {/* Add Item Modal */}
      <AddItemModal
        addItemModal={addItemModal}
        setAddItemModal={setAddItemModal}
        stationItems={stationItems}
        setStationItems={setStationItems}
        token={token}
        sessions={sessions}
        setSessions={setSessions}
        matchData={matchData}
        setMatchData={setMatchData}
        items={items}
        categories={categories}   
      />

      {/* Switch, End, Details Modals remain unchanged */}
       {/* Switch Modal */}
      <Modal
         show={switchModal.show}
        onHide={() => setSwitchModal({ show: false, station: null, mode: "" })}
      >
        <Modal.Header closeButton>
          <Modal.Title>تغيير النظام</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <select
            className="form-select"
            value={switchModal.mode}
            onChange={(e) => setSwitchModal({ ...switchModal, mode: e.target.value })}
          >
            <option value="">اختر النظام</option>
            <option value="Single">Single</option>
            <option value="Multi">Multi</option>
          </select>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setSwitchModal({ show: false, station: null, mode: "" })}
          >
            إلغاء
          </Button>
          <Button variant="primary" onClick={handleConfirmSwitch}>
            تأكيد
          </Button>
        </Modal.Footer>
      </Modal>
      {/* End Confirmation */}
      <Modal show={confirmModal.show} onHide={handleCancelEnd}>
        <Modal.Header closeButton>
          <Modal.Title>تأكيد إنهاء السيشن</Modal.Title>
        </Modal.Header>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCancelEnd}>
            إلغاء
          </Button>
          <Button variant="danger" onClick={handleConfirmEnd}>
            تأكيد
          </Button>
        </Modal.Footer>
      </Modal>
      {/* Details Modal */}
     
      <Modal 
          show={detailsModal.show}
          onHide={() => {
            if (!detailsModal.fromEndSession) {
              setDetailsModal({ show: false, data: null, fromEndSession: false });
            }
          }}
          backdrop={detailsModal.fromEndSession ? "static" : true}
          keyboard={!detailsModal.fromEndSession}
        >
          <Modal.Header closeButton={!detailsModal.fromEndSession}>
            <Modal.Title>🧾 تفاصيل السيشن</Modal.Title>
          </Modal.Header>

                <Modal.Body>
                  {detailsModal.data && (
                    <>
                      <div className="text-center mb-3">
                        <p>
                          🕐 <strong>Start:</strong>{" "}
                          {dayjs(detailsModal.data.startTime).format("hh:mm:ss A")}
                        </p>
                        <p>
                          ⏳ <strong>Total Duration:</strong>{" "}
                          {detailsModal.data.totalDuration || "--"}
                        </p>
                      </div>

                      <hr />
                      {(detailsModal.data?.segments || []).length > 0 && (
                        <>
                          <h6 className="text-center mb-3">🎮 Sessions</h6>
                          {detailsModal.data.segments.map((seg, i) => (
                            <div
                              key={i}
                              className="border rounded-3 p-3 mb-3 shadow-sm bg-light"
                            >
                              <p>🖥 <strong>PS:</strong> {seg.ps || "--"}</p>
                              <p><strong>🎮 Mode:</strong> {seg.mode}</p>
                              <p>
                                🕐 Start:{" "}
                                {seg.startTime
                                  ? dayjs(seg.startTime).format("hh:mm:ss A")
                                  : "--"}
                              </p>
                              <p>
                                🕓 End:{" "}
                                {seg.endTime
                                  ? dayjs(seg.endTime).format("hh:mm:ss A")
                                  : "--"}
                              </p>
                              <p>⏳ Duration: {seg.duration || "--"}</p>
                              <p>💰 Price: {seg.price || 0} EGP</p>
                            </div>
                          ))}
                        </>
                      )}

                      <hr />
                      {(detailsModal.data?.items || []).length > 0 && (
                        <>
                          <h6 className="text-center mb-3">🥤 Items</h6>
                          {detailsModal.data.items.map((item, i) => (
                            <div
                              key={i}
                              className="border rounded-3 p-3 mb-3 shadow-sm bg-light"
                            >
                              <p><strong>📦 Item:</strong> {item.name}</p>
                              <p><strong>🔢 Quantity:</strong> {item.quantity}</p>
                              <p><strong>💵 Unit Price:</strong> {item.unitPrice} EGP</p>
                              <p><strong>💰 Total:</strong> {item.totalPrice} EGP</p>
                            </div>
                          ))}
                        </>
                      )}

                      <hr />

                {/* Matches */}

                {(detailsModal.data?.matches || []).length > 0 && (
          <>
            <h6 className="text-center mb-3">⚽ Matches</h6>

            {detailsModal.data.matches.map((match, i) => (
              <div
                key={i}
                className="border rounded-3 p-3 mb-3 shadow-sm bg-light"
              >
                <div className="text-center">
                  {/* <p>🖥 <strong>Station:</strong> {match.stationId}</p> */}
                  <p>💰 <strong>Match Price: {match.matchPrice.toFixed(2)} EGP</strong> </p>
                  <p>🛒 <strong>Items Price: {match.itemsPrice.toFixed(2)} EGP</strong> </p>
                  <p>💸 <strong>Total: {(match.matchPrice + match.itemsPrice).toFixed(2)} EGP</strong> </p>
                </div>

                {match.items?.length > 0 && (
                  <div className="mt-2">
                    <p><strong>Items:</strong></p> 

                    {match.items.map((item, j) => (
                      <React.Fragment key={j}>
                        <div className="ms-3">
                          <p>📦 {item.name || item.itemName}</p>
                          <p>🔢 Quantity: {item.quantity}</p>
                          <p>💵 Unit Price: {item.price || item.unitPrice} EGP</p>
                          <p>💰 Total: {item.total || item.totalPrice} EGP</p>
                        </div>

                        {j !== match.items.length - 1 && (
                          <hr className="my-2" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </>
        )}


                      {/* <hr /> */}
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
                        <hr className="border border-2 border-dark"/>
                      <h4 className="text-center mt-3 text-success fw-bolder fs-2">
                        🧾 Total: {detailsModal.data.grandTotal} EGP
                      </h4>
                    </>
                  )}
                </Modal.Body>
            
                <Modal.Footer>
          {!detailsModal.fromEndSession && detailsModal.data?.paid && (
            <Button variant="secondary" disabled>Paid</Button>
          )}

          {detailsModal.fromEndSession && (
            <Button 
              variant={detailsModal.data?.paid ? "secondary" : "success"}
              disabled={detailsModal.data?.paid}
              onClick={handleOpenPayment}
            >
              {detailsModal.data?.paid ? "Paid" : "Pay"}
            </Button>
            
          )}

          {/* ===== Extra Footer When Opened From Info ===== */}
        {!detailsModal.fromEndSession && (
            
            <Button 
              variant="secondary" 
              className="mt-2"
              onClick={() => setDetailsModal({ show: false, data: null, fromEndSession: false })}
            >
              Close
            </Button>
        )}

          
        </Modal.Footer>

      </Modal>

      <MatchesPanel
        stations={stations}
        matchData={matchData}
        setMatchData={setMatchData}
        setAddItemModal={setAddItemModal}
        token={token}
        handleConfirmMatch={handleConfirmMatch}
        showMatchesPanel={showMatchesPanel}
      />

     <PaymentModal
        show={paymentModalShow}
        onHide={handleClosePayment}
        totalAmount={paymentSession.total}
        entityType="session"
        entityId={paymentSession.id}
        // onPaymentDone={handlePaymentDone}   
        onPaymentDone={() => {
          handlePaymentDone();
          setDetailsModal({ show: false, data: null });
        }}   
      />
    </div>
  );
}
