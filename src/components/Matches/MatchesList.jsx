import React, { useEffect, useState } from "react";
import api from "../../api/axiosConfig";
import { Button, Modal, Badge, Spinner } from "react-bootstrap";
import dayjs from "dayjs";
import { BiInfoCircle } from "react-icons/bi";

export default function MatchesList() {
  const [matches, setMatches] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailsModal, setDetailsModal] = useState({ show: false, data: null });
  const [totalModal, setTotalModal] = useState(false);

  // filters
  const [selectedStation, setSelectedStation] = useState(""); // "" means All
  const [selectedDate, setSelectedDate] = useState(""); // YYYY-MM-DD

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [matchesRes, stationsRes] = await Promise.all([
        api.get("/Matches"),
        api.get("/Stations")
      ]);
      setMatches(matchesRes.data || []);
      setStations(stationsRes.data || []);
    } catch (err) {
      console.error("Error fetching matches or stations:", err);
    } finally {
      setLoading(false);
    }
  };

  // Helper: get station display name and robust type check
  const isRoomStation = (st) => {
    if (!st) return false;
    const t = (st.type || st.stationType || st.Type || "").toString().toLowerCase();
    return t === "room" || t === "rooms";
  };

  // Filter stations dropdown to only type "Room" if such property exists; otherwise show all
  const roomStations = stations.filter(st => isRoomStation(st) || !stations.some(s => s.type));

  // Filtering matches by selectedStation and selectedDate
  const filteredMatches = matches.filter(m => {
    // station filter
    const matchesStation = selectedStation
      ? (m.station?.id?.toString() === selectedStation || m.stationId?.toString() === selectedStation)
      : true;

    // date filter (compare YYYY-MM-DD)
    const matchesDate = selectedDate
      ? (() => {
          const created = m.createdAt || m.createdOn || m.date || m.created_at;
          if (!created) return false;
          const d = dayjs(created).format("YYYY-MM-DD");
          return d === dayjs(selectedDate).format("YYYY-MM-DD");
        })()
      : true;

    return matchesStation && matchesDate;
  });

  // Totals (for filtered list)
  const totalItemsPriceFiltered = filteredMatches.reduce((acc, m) => {
    const items = m.matchItems || m.matchItems || [];
    const itemsTotal = items.reduce((s, it) => {
      const price = parseFloat(it.price ?? it.unitPrice ?? it.totalPrice ?? 0) || 0;
      const qty = parseInt(it.quantity ?? it.qty ?? 1, 10) || 0;
      return s + price * qty;
    }, 0);
    return acc + itemsTotal;
  }, 0);

  const totalMatchPriceFiltered = filteredMatches.reduce((acc, m) => {
    const matchPrice = parseFloat(m.matchPrice ?? m.MatchPrice ?? m.match_price ?? 0) || 0;
    return acc + matchPrice;
  }, 0);

  const grandTotalFiltered = totalItemsPriceFiltered + totalMatchPriceFiltered;

  const handleShowDetails = (match) => {
    setDetailsModal({ show: true, data: match });
  };

  const handleCloseDetails = () => setDetailsModal({ show: false, data: null });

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
    <div className="p-4 bg-light" style={{ borderRadius: "12px", boxShadow: "0 4px 10px rgba(0,0,0,0.06)" }}>
      <h3 className="mb-4" style={{ color: "#2C3E50" }}>Matches</h3>

      {/* Filters row */}
      <div className="d-flex gap-3 mb-3 flex-wrap">
        <select
          className="form-select"
          style={{ maxWidth: 260 }}
          value={selectedStation}
          onChange={(e) => setSelectedStation(e.target.value)}
        >
          <option value="">All Stations</option>
          {/* prefer showing roomStations if available, fallback to all stations */}
          {(roomStations.length ? roomStations : stations).map(st => (
            <option key={st.id} value={st.id}>
              {st.name || st.stationName || `Station ${st.id}`}
            </option>
          ))}
        </select>

        <input
          type="date"
          className="form-control"
          style={{ maxWidth: 200 }}
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />

        {/* <Button variant="secondary" onClick={() => { setSelectedStation(""); setSelectedDate(""); }}>
          Reset Filters
        </Button> */}

        <div className="ms-auto d-flex align-items-center gap-2" style={{cursor: "pointer"}} onClick={() => setTotalModal(true)}>
          <div style={{ minWidth: 220 }} className="border rounded p-2 text-center shadow-sm bg-white">
            <div className="small text-muted">Total</div>
            <div className="fw-bold fs-5 text-success">{grandTotalFiltered.toFixed(2)} EGP</div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="table-responsive shadow-sm rounded">
        <table className="table table-hover align-middle mb-0 text-center">
          <thead style={{ backgroundColor: "#34495E", color: "#ECF0F1" }}>
            <tr>
              <th>ID</th>
              <th>Station</th>
              <th>Date</th>
              <th>Items Count</th>
              <th>Match Price</th>
              <th>Items Total</th>
              <th>Total</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {filteredMatches.map(match => {
              const items = match.matchItems || [];
              const itemsTotal = items.reduce((s, it) => {
                const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
                const qty = parseInt(it.quantity ?? it.qty ?? 1, 10) || 0;
                return s + price * qty;
              }, 0);
              const matchPrice = parseFloat(match.matchPrice ?? match.MatchPrice ?? 0) || 0;
              const grand = matchPrice + itemsTotal;

              return (
                <tr key={match.id}>
                  <td>{match.id}</td>
                  <td>
                    <Badge bg="primary" className="px-3 py-2">
                      {match.station?.name || match.stationName || `#${match.stationId ?? ""}`}
                    </Badge>
                  </td>
                  <td>{dayjs(match.createdAt).format("YYYY-MM-DD HH:mm")}</td>
                  <td><Badge bg="info">{items.length}</Badge></td>
                  <td className="fw-bold">{matchPrice.toFixed(2)} EGP</td>
                  <td className="fw-bold text-success">{itemsTotal.toFixed(2)} EGP</td>
                  <td className="fw-bold">{grand.toFixed(2)} EGP</td>
                  <td>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleShowDetails(match)}
                    >
                      <BiInfoCircle />
                    </Button>
                  </td>
                </tr>
              );
            })}

            {filteredMatches.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-muted py-4">No matches found for selected filters</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Details Modal */}
      <Modal show={detailsModal.show} onHide={handleCloseDetails} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Match Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {detailsModal.data ? (
            <>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h5 className="mb-1">Station: <Badge bg="primary">{detailsModal.data.station?.name || detailsModal.data.stationName}</Badge></h5>
                  <div className="text-muted">Match ID: #{detailsModal.data.id} • {dayjs(detailsModal.data.createdAt).format("YYYY-MM-DD HH:mm")}</div>
                </div>

                <div style={{ minWidth: 200 }} className="text-end">
                  <div className="fw-bold">Match Price: <span className="text-success">{(parseFloat(detailsModal.data.matchPrice ?? 0)).toFixed(2)} EGP</span></div>
                  <div className="text-muted">Items subtotal will be shown below</div>
                </div>
              </div>

              <h6>Items</h6>
              <div className="list-group mb-3">
                { (detailsModal.data.matchItems || []).length > 0 ? (
                  (detailsModal.data.matchItems || []).map(it => {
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

              {/* totals */}
              <div className="d-flex justify-content-end gap-3">
                <div className="p-3 border rounded text-end">
                  <div className="small text-muted">Items Subtotal</div>
                  <div className="fw-bold">
                    {((detailsModal.data.matchItems || []).reduce((s, it) => {
                      const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
                      const qty = parseInt(it.quantity ?? it.qty ?? 1, 10) || 0;
                      return s + price * qty;
                    }, 0)).toFixed(2)} EGP
                  </div>
                </div>

                <div className="p-3 border rounded text-end">
                  <div className="small text-muted">Match Price</div>
                  <div className="fw-bold">{(parseFloat(detailsModal.data.matchPrice ?? 0)).toFixed(2)} EGP</div>
                </div>

                <div className="p-3 border rounded text-end bg-light">
                  <div className="small text-muted">Total</div>
                  <div className="fw-bold fs-5 text-success">
                    {(
                      (parseFloat(detailsModal.data.matchPrice ?? 0)) +
                      (detailsModal.data.matchItems || []).reduce((s, it) => {
                        const price = parseFloat(it.price ?? it.unitPrice ?? 0) || 0;
                        const qty = parseInt(it.quantity ?? it.qty ?? 1, 10) || 0;
                        return s + price * qty;
                      }, 0)
                    ).toFixed(2)} EGP
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div>Loading...</div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseDetails}>Close</Button>
        </Modal.Footer>
      </Modal>

      {/* Totals Modal */}
      <Modal show={totalModal} onHide={() => setTotalModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>🧾 Totals for Matches</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="d-flex gap-2">
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Total Match Prices</div>
              <div className="fw-bold">{totalMatchPriceFiltered.toFixed(2)} EGP</div>
            </div>
            <div className="flex-fill border rounded p-3 text-center">
              <div className="small text-muted">Total Items Prices</div>
              <div className="fw-bold">{totalItemsPriceFiltered.toFixed(2)} EGP</div>
            </div>
            <div className="flex-fill border rounded p-3 text-center bg-light">
              <div className="small text-muted">Total</div>
              <div className="fw-bold text-success">{grandTotalFiltered.toFixed(2)} EGP</div>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setTotalModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
