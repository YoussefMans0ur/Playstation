import React, { useState, useEffect } from "react";
import { Button, Modal, Form } from "react-bootstrap";
import dayjs from "dayjs";
import api from "../../api/axiosConfig";
import { BiCalendar, BiTime, BiMap, BiUser, BiInfoCircle } from "react-icons/bi";
import { FaCheckCircle, FaEdit, FaTrash, FaPlusCircle } from "react-icons/fa";
import { toast } from "react-toastify";

export default function Reservation() {
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [startTime, setStartTime] = useState("12:00");
  const [endTime, setEndTime] = useState("");
  const [stations, setStations] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [selectedStation, setSelectedStation] = useState(null);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showReservationDetails, setShowReservationDetails] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState("");
  const [customer, setCustomer] = useState({ name: "", phone: "" });
  const [useEndTimeModal, setUseEndTimeModal] = useState(false);

  const [useDate, setUseDate] = useState(true);
//   const [useStartTime, setUseStartTime] = useState(false);
//   const [useEndTime, setUseEndTime] = useState(false);

  const token = localStorage.getItem("token");

  // جلب البيانات
//   const fetchStations = async () => {
//     if (!useDate) return toast.warning("يرجى تحديد اليوم أولاً ✅");
//     try {
//       const stationsRes = await api.get("/Stations", { headers: { Authorization: `Bearer ${token}` } });
//       const reservationsRes = await api.get("/Reservations", { params: { date }, headers: { Authorization: `Bearer ${token}` } });
//       setStations(stationsRes.data);
//       setReservations(reservationsRes.data);
//     } catch (err) {
//       console.error(err);
//       toast.error("حدث خطأ أثناء التحميل ❌");
//     }
//   };

const fetchStations = async () => {
  try {
    const stationsRes = await api.get("/Stations", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const reservationsRes = await api.get("/Reservations", {
      params: { date },
      headers: { Authorization: `Bearer ${token}` },
    });
    setStations(stationsRes.data);
    setReservations(reservationsRes.data);
  } catch (err) {
    console.error(err);
    toast.error("حدث خطأ أثناء التحميل ❌");
  }
};


  const getReservationsByStation = (stationId) => {
    return reservations.filter(r => r.stationId === stationId);
  };

  // إنشاء حجز جديد
  const handleReserve = async () => {
    if (!customer.name.trim()) return toast.warning("أدخل اسم العميل أولاً");
    try {
      await api.post("/Reservations", {
        stationId: selectedStation.id,
        customerName: customer.name,
        phoneNumber: customer.phone,
        date,
        startTime,
        endTime: useEndTimeModal ? endTime : null,
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("✅ تم إنشاء الحجز بنجاح");
      setShowModal(false);
      setCustomer({ name: "", phone: "" });
      setUseEndTimeModal(false);
      setStartTime("12:00");
      setEndTime("13:00");
      fetchStations();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 400) toast.error("❌ لا يمكن الحجز في هذا الوقت، المحطة محجوزة بالفعل.");
      else toast.error("❌ فشل في إنشاء الحجز");
    }
  };

  // تعديل الحجز
  const handleEdit = (reservation) => {
    setSelectedReservation(reservation);
    setCustomer({ name: reservation.customerName, phone: reservation.phoneNumber });
    setShowEditModal(true);
    setUseEndTimeModal(!!reservation.endTime);
  };

  const submitEdit = async () => {
    try {
      await api.put(`/Reservations/${selectedReservation.id}`, {
        stationId: selectedReservation.stationId,
        customerName: customer.name,
        phoneNumber: customer.phone,
        date: selectedReservation.date,
        startTime: selectedReservation.startTime,
        endTime: selectedReservation.endTime,
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("تم تعديل الحجز");
      setShowEditModal(false);
      fetchStations();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 400) toast.error("❌ لا يمكن تعديل الحجز لهذا الوقت، المحطة محجوزة بالفعل.");
      else toast.error("فشل تعديل الحجز");
    }
  };

  // تأكيد الحجز
  const handleConfirm = (reservation) => {
    setSelectedReservation(reservation);
    setConfirmAction("confirm");
    setShowConfirmModal(true);
  };

  const submitConfirm = async () => {
    try {
      await api.put(`/Reservations/confirm/${selectedReservation.id}`, null, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("تم تأكيد الحجز");
      setShowConfirmModal(false);
      setShowEditModal(false);
      setShowReservationDetails(false);
      fetchStations();
    } catch (err) {
      console.error(err);
      toast.error("فشل تأكيد الحجز");
    }
  };

  // حذف الحجز
  const handleDelete = (reservation) => {
    setSelectedReservation(reservation);
    setConfirmAction("delete");
    setShowConfirmModal(true);
  };

  const submitDelete = async () => {
    try {
      await api.delete(`/Reservations/${selectedReservation.id}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("تم إلغاء الحجز");
      setShowConfirmModal(false);
      setShowEditModal(false);
      setShowReservationDetails(false);
      fetchStations();
    } catch (err) {
      console.error(err);
      toast.error("فشل إلغاء الحجز");
    }
  };

  const handleConfirmAction = () => {
    if (confirmAction === "confirm") submitConfirm();
    else if (confirmAction === "delete") submitDelete();
  };

  useEffect(() => { fetchStations(); }, [date]);

  return (
    <div className="container py-4">
      <h3 className="fw-bold text-info mb-4 text-center">📅 إدارة الحجوزات</h3>

      {/* Filters */}
      {/* Filters */}
<div className="card shadow-lg p-3 mb-4">
  <div className="row g-3 align-items-center">
    <div className="col-md-6 offset-md-3">
      <div className="d-flex align-items-center gap-2 justify-content-center">
        <label className="form-label fw-semibold mb-0">
          <BiCalendar /> اليوم
        </label>
      </div>
      <input
        type="date"
        className="form-control mt-1 text-center"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
    </div>
  </div>
</div>


      {/* Stations */}
      


      <div className="row g-3">
        {stations.map(station => {
            const stationReservations = getReservationsByStation(station.id);
            const isReserved = stationReservations && stationReservations.length > 0;

            return (
            <div key={station.id} className="col-12 col-md-6 col-lg-4 d-flex">
                <div className={`card text-center border-0 shadow-lg w-100 h-100 ${isReserved ? "bg-dark text-light" : "bg-light text-dark"}`} style={{ borderRadius: "1rem", position: "relative" }}>
                <div className="card-body d-flex flex-column justify-content-between">
                    <div>
                    <h5 className="card-title fw-bold mb-2"><BiMap /> {station.name}</h5>
                    <p className="text-muted">{station.type}</p>

                    {stationReservations.map(reservation => (
                        <div key={reservation.id} className="mb-2 p-2 border rounded-5 my-3">
                        <p className="m-0"><strong>{reservation.customerName}</strong> <br />
                            {dayjs(`${reservation.date.split('T')[0]} ${reservation.startTime}`).format("h:mm A")}
                            {reservation.endTime ? ` - ${dayjs(`${reservation.date.split('T')[0]} ${reservation.endTime}`).format("h:mm A")}` : ""}
                        </p>
                        <div className="d-flex justify-content-around mt-2">
                            <FaCheckCircle
                            size={20}
                            title="تأكيد الحجز"
                            style={{ cursor: reservation.confirmed ? "not-allowed" : "pointer", color: reservation.confirmed ? "green" : "gray" }}
                            onClick={() => { if (!reservation.confirmed) handleConfirm(reservation); }}
                            />
                            <FaEdit size={20} title="تعديل الحجز" color="orange" style={{ cursor: "pointer" }} onClick={() => handleEdit(reservation)} />
                            <FaTrash size={20} title="إلغاء الحجز" color="red" style={{ cursor: "pointer" }} onClick={() => handleDelete(reservation)} />
                            <BiInfoCircle size={20} title="تفاصيل الحجز" color="purple" style={{ cursor: "pointer" }} onClick={() => { setSelectedReservation(reservation); setShowReservationDetails(true); }} />
                        </div>
                        </div>
                    ))}
                    </div>

                    {/* زر/أيقونة إضافة حجز */}
                    <div className="mt-3 d-flex flex-column align-items-center justify-content-center">
                    {!isReserved ? (
                        <Button
                        variant="success"
                        className="w-50"
                        onClick={() => { setSelectedStation(station); setShowModal(true); setStartTime("12:00"); setEndTime("13:00"); setUseEndTimeModal(false); }}
                        >
                        حجز
                        </Button>
                    ) : (
                        <>
                        <FaPlusCircle
                            size={30}
                            title="إضافة حجز"
                            color="blue"
                            style={{ cursor: "pointer" }}
                            onClick={() => { setSelectedStation(station); setShowModal(true); setStartTime("12:00"); setEndTime("13:00"); setUseEndTimeModal(false); }}
                        />
                        </>
                    )}
                    </div>

                </div>
                </div>
            </div>
            );
        })}
        </div>


      {/* Modals: إنشاء، تعديل، تفاصيل، تأكيد */}
      {/* ... هنا نفس المودالات كما في كودك الحالي بدون أي تغيير في التصميم */}


      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>📝 تأكيد الحجز</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            
            <p className="mt-3 text-center">
              <strong>Station: </strong> {selectedStation?.name} <br />
              <strong>Day: </strong> {dayjs(date).format("DD/MM/YYYY")}
            </p>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label><BiUser /> اسم العميل</Form.Label>
              <Form.Control
                type="text"
                placeholder="أدخل الاسم"
                value={customer.name}
                onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>📞 رقم الهاتف (اختياري)</Form.Label>
              <Form.Control
                type="text"
                placeholder="0123456789"
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label><BiTime /> وقت الحجز</Form.Label>
              <div className="d-flex align-items-center gap-2">
                <Form.Control
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
                <Form.Check
                  type="checkbox"
                  label="End Time"
                  checked={useEndTimeModal}
                  onChange={(e) => setUseEndTimeModal(e.target.checked)}
                />
                <Form.Control
                  type="time"
                  value={endTime}
                  disabled={!useEndTimeModal}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </Form.Group>

          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>إلغاء</Button>
          <Button variant="primary" onClick={handleReserve}>تأكيد الحجز</Button>
        </Modal.Footer>
      </Modal>

      {/* Modal تفاصيل الحجز */}
      <Modal show={showReservationDetails} onHide={() => setShowReservationDetails(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>تفاصيل الحجز</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedReservation && (
            <div>
                    <p className="m-0 mb-2 text-center"><strong>Day: </strong> {dayjs(selectedReservation.date).format("DD/MM/YYYY")}</p>
                    <strong>👤 Name: </strong> {selectedReservation.customerName} <br />
                    <strong>📞 Phone: </strong> {selectedReservation.phoneNumber} <br />
                    {/* <p className="m-0"><strong>Day: </strong> {dayjs(selectedReservation.date).format("DD/MM/YYYY")}</p> */}
                    <strong>🕒 Time: </strong>
                    {selectedReservation.startTime ? ` ${dayjs(`${selectedReservation.date.split('T')[0]} ${selectedReservation.startTime}`, "YYYY-MM-DD HH:mm:ss").format("h:mm A")}` : ""}
                    {selectedReservation.endTime ? ` - ${dayjs(`${selectedReservation.date.split('T')[0]} ${selectedReservation.endTime}`, "YYYY-MM-DD HH:mm:ss").format("h:mm A")}` : ""}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowReservationDetails(false)}>إغلاق</Button>
        </Modal.Footer>
      </Modal>

      {/* Modal تعديل الحجز */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered>
  <Modal.Header closeButton>
    <Modal.Title>✏️ تعديل الحجز</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    {selectedReservation && (
        
      <Form>
        <p className="mt-3 text-center">
          <strong>Station: </strong> {stations.find(s => s.id === selectedReservation.stationId)?.name}
        </p>
        <Form.Group className="mb-3">
          <Form.Label>الاسم</Form.Label>
          <Form.Control
            type="text"
            value={customer.name}
            onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>الهاتف</Form.Label>
          <Form.Control
            type="text"
            value={customer.phone}
            onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label><BiCalendar /> اليوم</Form.Label>
          <Form.Control
            type="date"
            value={selectedReservation.date.split("T")[0]}
            onChange={(e) => setSelectedReservation({ ...selectedReservation, date: e.target.value })}
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label><BiTime /> وقت الحجز</Form.Label>
          <div className="d-flex align-items-center gap-2">
            <Form.Control
              type="time"
              value={selectedReservation.startTime}
              onChange={(e) => setSelectedReservation({ ...selectedReservation, startTime: e.target.value })}
            />
            <Form.Check
              type="checkbox"
              label="End Time"
              checked={useEndTimeModal}
              onChange={(e) => setUseEndTimeModal(e.target.checked)}
            />
            <Form.Control
              type="time"
              value={selectedReservation.endTime}
              disabled={!useEndTimeModal}
              onChange={(e) => setSelectedReservation({ ...selectedReservation, endTime: e.target.value })}
            />
          </div>
        </Form.Group>

        
      </Form>
    )}
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={() => setShowEditModal(false)}>إلغاء</Button>
    <Button variant="primary" onClick={submitEdit}>تأكيد</Button>
  </Modal.Footer>
      </Modal>



      {/* Modal Confirm */}
      <Modal show={showConfirmModal} onHide={() => setShowConfirmModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>تأكيد الإجراء</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {confirmAction === "confirm" && <p>هل تريد تأكيد الحجز فعلاً؟</p>}
          {confirmAction === "delete" && <p>هل تريد إلغاء الحجز فعلاً؟</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowConfirmModal(false)}>إلغاء</Button>
          <Button variant="danger" onClick={handleConfirmAction}>نعم</Button>
        </Modal.Footer>
      </Modal> 

    </div>
  );
}