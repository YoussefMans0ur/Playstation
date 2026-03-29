import React, { useState, useEffect } from "react";
import { Modal, Button } from "react-bootstrap";
import { toast } from "react-toastify";
import api from "../../api/axiosConfig";

export default function AddItemModal({
  addItemModal,
  setAddItemModal,
  stationItems,
  setStationItems,
  token,
  sessions,
  setSessions,
  matchData,
  setMatchData,
  updateShiftAfterConfirm,
  items = [],
  categories = []
}) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [confirmAddModal, setConfirmAddModal] = useState({ show: false });
  const [tempItems, setTempItems] = useState({});
  const [useSpecialPrice, setUseSpecialPrice] = useState(false);

  const stationId = addItemModal.station?.id;

  useEffect(() => {
    if (!addItemModal.show) return;

    setSelectedCategory("");
    setSelectedItem(null);
    setQuantity(1);

    if (addItemModal.mode === "session" || addItemModal.mode === "match") {
      const stationId = addItemModal.station?.id;
      setTempItems(prev => ({ ...prev, [stationId]: [] }));
    }

    if (addItemModal.mode === "shift" && addItemModal.shiftId) {
      setTempItems(prev => ({
        ...prev,
        [addItemModal.shiftId]: prev[addItemModal.shiftId] || []
      }));
    }

  }, [addItemModal.show]);

  const displayedItems = (() => {
    if (addItemModal.mode === "shift" && addItemModal.shiftId) {
      return tempItems[addItemModal.shiftId] || [];
    }

    const stationId = addItemModal.station?.id;
    if (!stationId) return [];

    if (addItemModal.mode === "match") {
      return tempItems[stationId]?.length > 0
        ? [...(matchData.stations?.[stationId]?.items || []), ...tempItems[stationId]]
        : (matchData.stations?.[stationId]?.items || []);
    }

    return stationItems[stationId] || [];
  })();

  const displayedItemsWithStock = displayedItems.map(it => {
    const totalStock = items.find(i => i.id === it.itemId)?.quantity || 0;
    const alreadyAddedQty = displayedItems
      .filter(x => x.itemId === it.itemId)
      .reduce((sum, x) => sum + x.quantity, 0);
    return {
      ...it,
      availableQuantity: totalStock - (alreadyAddedQty - it.quantity)
    };
  });

  const availableQty = selectedItem
    ? selectedItem.quantity - (displayedItems.find(it => it.itemId === selectedItem.id)?.quantity || 0)
    : 0;

  // ==================== Add Item Handler ====================
  const handleAddItem = async () => {
    if (!selectedItem || !stationId) return;

    const itemPrice = useSpecialPrice && selectedItem.specialPrice
      ? selectedItem.specialPrice
      : selectedItem.price;

    const newItem = {
      itemId: selectedItem.id,
      itemName: selectedItem.name,
      price: itemPrice,
      quantity,
      totalPrice: itemPrice * quantity,
      useSpecialPrice
    };

    if (addItemModal.mode === "match") {
      try {
        const res = await api.post("/PreMatchItems", { matchId: matchData.stations?.[stationId]?.id, ...newItem }, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const addedItem = res.data;

        setMatchData(prev => ({
          ...prev,
          stations: {
            ...prev.stations,
            [stationId]: {
              ...prev.stations?.[stationId],
              items: [...(prev.stations?.[stationId]?.items || []), addedItem]
            }
          }
        }));

        setSelectedItem(null);
        setSelectedCategory("");
        setQuantity(1);
        toast.success("Item added to match!");
      } catch (err) {
        console.error(err);
        toast.error("❌ Error adding item to match");
      }
      return;
    }

    // session
    try {
      const payload = {
        stationId,
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        price: itemPrice,
        quantity,
        totalPrice: quantity * itemPrice,
        useSpecialPrice
      };

      const res = await api.post("/PreSessionItems", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const addedItem = res.data;

      setStationItems(prev => {
        const current = prev[stationId] || [];
        const existing = current.find(i => i.itemId === addedItem.itemId);

        if (existing) {
          const updatedItem = { ...existing, quantity: existing.quantity + addedItem.quantity };
          api.put(`/PreSessionItems/${existing.id}`, updatedItem, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
              const newItem = res.data;
              setStationItems(prev => {
                const updated = [...prev[stationId]];
                const idx = updated.findIndex(i => i.itemId === newItem.itemId);
                updated[idx] = newItem;
                return { ...prev, [stationId]: updated };
              });
            }).catch(err => console.error(err));

          return prev;
        } else {
          return { ...prev, [stationId]: [...current, addedItem] };
        }
      });

      setSelectedItem(null);
      setSelectedCategory("");
      setQuantity(1);
    } catch (err) {
      console.error(err);
      toast.error("❌ Error adding item to session");
    }
  };

  const handleAddShiftItem = async () => {
    if (!selectedItem) return;

    const itemPrice = useSpecialPrice && selectedItem.specialPrice ? selectedItem.specialPrice : selectedItem.price;

    const payload = {
      ShiftId: addItemModal.shiftId,
      ItemId: selectedItem.id,
      ItemName: selectedItem.name,
      Price: itemPrice,
      Quantity: quantity
    };

    try {
      const res = await api.post("/PreShiftItems", payload);
      const newItem = res.data;

      setTempItems(prev => {
        const existing = prev[addItemModal.shiftId] || [];
        const found = existing.find(x => x.itemId === newItem.itemId);

        if (found) {
          const updatedList = existing.map(x =>
            x.itemId === newItem.itemId
              ? { ...x, quantity: x.quantity + newItem.quantity, totalPrice: (x.quantity + newItem.quantity) * x.price }
              : x
          );

          return { ...prev, [addItemModal.shiftId]: updatedList };
        }

        return { ...prev, [addItemModal.shiftId]: [...existing, newItem] };
      });

      toast.success("Item added to shift!");
    } catch (err) {
      console.log("ERROR:", err.response?.data);
      toast.error("Error adding item");
    }
  };

  const handleConfirmShiftItems = async () => {
    try {
      const res = await api.put(`/PreShiftItems/confirm?shiftId=${addItemModal.shiftId}`);
      const confirmedItems = res.data.shiftItems || [];
      const itemsTotal = res.data.itemsTotal || 0;
      const grandTotal = res.data.grandTotal || 0;

      if (updateShiftAfterConfirm) {
        updateShiftAfterConfirm(confirmedItems, itemsTotal, grandTotal);
      }

      setTempItems(prev => ({ ...prev, [addItemModal.shiftId]: [] }));
      toast.success(`✅ Shift items confirmed. Total: ${itemsTotal.toFixed(2)} EGP`);
      setAddItemModal({ show: false, station: null, mode: "shift", shiftId: null });
      setConfirmAddModal({ show: false });
      // window.location.reload();
    } catch (err) {
      console.error(err);
      toast.error("❌ Error confirming shift items");
    }
  };

  const handleConfirm = async () => {
    if (!stationId) return;

    if (addItemModal.mode === "match") {
      try {
        const matchId = matchData.stations?.[stationId]?.id;
        const res = await api.put(`/PreMatchItems/confirm-match-items?stationId=${stationId}&matchId=${matchId}`, null, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const { confirmedItems = [], totalPrice = 0, stationId: responseStationId } = res.data;

        setMatchData(prev => ({
          ...prev,
          stations: {
            ...prev.stations,
            [responseStationId]: {
              ...prev.stations?.[responseStationId],
              items: confirmedItems,
              itemsPrice: totalPrice
            }
          }
        }));

        setAddItemModal({ show: false, station: null, mode: "session" });
        setConfirmAddModal({ show: false });
        toast.success(`✅ Items confirmed for station ${responseStationId}. Total: ${totalPrice} EGP`);
      } catch (err) {
        console.error(err);
        toast.error("❌ Error confirming match items");
      }
      return;
    }

    // Session confirm
    try {
      const sessionId = sessions[stationId]?.id;
      const res = await api.put(`/PreSessionItems/confirm?stationId=${stationId}&sessionId=${sessionId}`, null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const confirmedItems = res.data.confirmedItems || [];
      setSessions(prev => ({
        ...prev,
        [stationId]: {
          ...prev[stationId],
          confirmedPreItems: confirmedItems,
          totalPrice: confirmedItems.reduce((sum, i) => sum + i.TotalPrice, 0)
        }
      }));
      setStationItems(prev => ({ ...prev, [stationId]: [] }));
      setAddItemModal({ show: false, station: null, mode: "session" });
      setConfirmAddModal({ show: false });
      toast.success("Items confirmed for session successfully!");
    } catch (err) {
      console.error(err);
      toast.error("❌ Error confirming session items");
    }
  };

  useEffect(() => {
    if (!addItemModal.show) return;

    const fetchMatchItems = async () => {
      if (addItemModal.mode === "match" && stationId) {
        try {
          const res = await api.get(`/PreMatchItems?matchId=${addItemModal.matchId}&stationId=${stationId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });

          const backendItems = res.data || [];

          setMatchData(prev => ({
            ...prev,
            stations: {
              ...prev.stations,
              [stationId]: {
                ...prev.stations?.[stationId],
                items: backendItems
              }
            }
          }));
        } catch (err) {
          console.error(err);
          toast.error("❌ Error fetching match items");
        }
      }
    };

    fetchMatchItems();
  }, [addItemModal.show]);

  useEffect(() => {
    if (!addItemModal.show) return;

    const fetchItems = async () => {
      if (addItemModal.mode === "shift" && addItemModal.shiftId) {
        try {
          const res = await api.get(`/PreShiftItems?shiftId=${addItemModal.shiftId}`);
          const backendItems = res.data || [];
          setTempItems(prev => ({
            ...prev,
            [addItemModal.shiftId]: backendItems
          }));
        } catch (err) {
          console.error(err);
          toast.error("❌ Error fetching shift items");
        }
      }
    };

    fetchItems();
  }, [addItemModal.show]);

  // ==================== Render ====================
  return (
    <>
      <Modal show={addItemModal.show} onHide={() => setAddItemModal({ show: false, station: null })}>
        <Modal.Header closeButton>
          <Modal.Title>➕ Add Items</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {/* UI for category and item selection */}
          <div className="mb-3">
            <label>Category</label>
            <select className="form-select" value={selectedCategory} onChange={e => { setSelectedCategory(e.target.value); setSelectedItem(null); }}>
              <option value="">Select Category</option>
              {categories.map((cat, idx) => <option key={idx} value={cat}>{cat}</option>)}
            </select>
          </div>

          <div className="mb-3">
            <label>Item</label>
            <select className="form-select"
              value={selectedItem?.id || ""}
              onChange={e => setSelectedItem(items.find(i => i.id === parseInt(e.target.value)))}
              disabled={!selectedCategory}
            >
              <option value="">Select Item</option>
              {items.filter(i => i.categoryName === selectedCategory).map(item => {
                const existingQty = displayedItems.find(it => it.itemId === item.id)?.quantity || 0;
                const availableQty = item.quantity - existingQty;
                const minQtyWarning = availableQty > 0 && availableQty < (item.minQuantity || 1);
                return (
                  <option key={item.id} value={item.id} disabled={availableQty <= 0}
                    style={{ color: availableQty <= 0 ? "red" : minQtyWarning ? "orange" : "black", cursor: availableQty <= 0 ? "not-allowed" : "pointer" }}
                  >
                    {item.name} — {item.price} EGP {availableQty <= 0 ? "❌ Out of stock" : minQtyWarning ? "⚠️ Low stock" : ""}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Quantity input and Add button */}
          {selectedItem && (
            <>
              <div className="form-check mb-3">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="specialPriceCheckbox"
                  checked={useSpecialPrice}
                  onChange={e => setUseSpecialPrice(e.target.checked)}
                />
                <label className="form-check-label" htmlFor="specialPriceCheckbox">
                  Use Special Price
                </label>
              </div>

              <div className="mb-3">
                <label>Quantity</label>
                {availableQty <= 0 && <div className="text-danger mt-1">⚠️ هذا العنصر غير متاح حالياً</div>}
                <input type="number" min="1" max={availableQty} className="form-control" value={quantity} onChange={e => {
                  let val = parseInt(e.target.value) || 1;
                  if (val > availableQty) val = availableQty;
                  setQuantity(val);
                }} />
                <Button className="mt-3" variant="success" onClick={() => {
                  if (addItemModal.mode === "shift") handleAddShiftItem();
                  else handleAddItem();
                }}>Add</Button>
              </div>
            </>
          )}

          {/* Shift / Session / Match item table */}
          {/* Shift */}
          {addItemModal.mode === "shift" && tempItems[addItemModal.shiftId]?.length > 0 && (
            <table className="table table-sm table-striped table-hover shadow-sm">
              <thead className="table-dark">
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tempItems[addItemModal.shiftId].map((it, idx) => (
                  <tr key={idx}>
                    <td>{it.itemName}</td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        max={it.availableQuantity}
                        value={it.quantity}
                        style={{ width: "60px" }}
                        onChange={async e => {
                          let qty = parseInt(e.target.value) || 1;

                          // clamp الرقم بين 1 وكمية الـ stock المتاحة
                          if (qty > it.availableQuantity) qty = it.availableQuantity;
                          if (qty < 1) qty = 1;

                          const updatedItem = { ...it, quantity: qty, totalPrice: qty * it.price, useSpecialPrice: it.useSpecialPrice };

                          setTempItems(prev => ({
                            ...prev,
                            [addItemModal.shiftId]: prev[addItemModal.shiftId].map(x => x.id === it.id ? updatedItem : x)
                          }));

                          try {
                            await api.put(`/PreShiftItems/${it.id}`, { quantity: qty });
                          } catch (err) {
                            console.error(err);
                            toast.error("❌ Error updating shift item");
                          }
                        }}
                      />
                    </td>
                    <td>{it.price} EGP</td>
                    <td>{it.totalPrice} EGP</td>
                    <td>
                      <Button variant="danger" onClick={async () => {
                        try { await api.delete(`/PreShiftItems/${it.id}`); } catch (err) { console.error(err); toast.error("❌ Error deleting shift item"); }
                        setTempItems(prev => ({ ...prev, [addItemModal.shiftId]: prev[addItemModal.shiftId].filter(x => x.id !== it.id) }));
                      }}>Delete</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Session / Match */}
          {addItemModal.mode !== "shift" && displayedItemsWithStock.length > 0 && (
            <table className="table table-sm table-striped table-hover shadow-sm">
              <thead className="table-dark">
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!matchData.stations?.[stationId]?.confirmed && displayedItemsWithStock.map((it, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? "table-light" : "table-secondary"}>
                    <td>{it.itemName}</td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        style={{ width: "60px" }}
                        onChange={async e => {
                          let qty = parseInt(e.target.value) || 1;

                          // clamp بين 1 و availableQuantity
                          if (qty < 1) qty = 1;
                          if (qty > it.availableQuantity) qty = it.availableQuantity;

                          const updatedItem = { ...it, quantity: qty, totalPrice: qty * it.price, useSpecialPrice: it.useSpecialPrice };

                          try {
                            if (addItemModal.mode === "match")
                              await api.put(`/PreMatchItems/${it.id}`, updatedItem, { headers: { Authorization: `Bearer ${token}` } });
                            else
                              await api.put(`/PreSessionItems/${it.id}`, updatedItem, { headers: { Authorization: `Bearer ${token}` } });
                          } catch (err) {
                            console.error(err);
                            toast.error("❌ Error updating item");
                          }

                          if (addItemModal.mode === "match") {
                            setMatchData(prev => ({
                              ...prev,
                              stations: {
                                ...prev.stations,
                                [stationId]: {
                                  ...prev.stations?.[stationId],
                                  items: prev.stations?.[stationId]?.items.map(x => x.id === it.id ? updatedItem : x)
                                }
                              }
                            }));
                          } else {
                            setStationItems(prev => ({
                              ...prev,
                              [stationId]: prev[stationId].map(x => x.id === it.id ? updatedItem : x)
                            }));
                          }
                        }}
                      />
                    </td>
                    <td>{it.price} EGP</td>
                    <td>{it.totalPrice} EGP</td>
                    <td>
                      <Button variant="danger" onClick={async () => {
                        try {
                          if (addItemModal.mode === "match") await api.delete(`/PreMatchItems/${it.id}`, { headers: { Authorization: `Bearer ${token}` } });
                          else await api.delete(`/PreSessionItems/${it.id}`, { headers: { Authorization: `Bearer ${token}` } });
                        } catch (err) { console.error(err); toast.error("❌ Error deleting item"); }

                        if (addItemModal.mode === "match") {
                          setMatchData(prev => ({
                            ...prev,
                            stations: {
                              ...prev.stations,
                              [stationId]: {
                                ...prev.stations?.[stationId],
                                items: prev.stations?.[stationId]?.items.filter(x => x.id !== it.id)
                              }
                            }
                          }));
                        } else {
                          setStationItems(prev => ({
                            ...prev,
                            [stationId]: prev[stationId].filter(x => x.id !== it.id)
                          }));
                        }
                      }}>Delete</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setAddItemModal({ show: false, station: null })}>Close</Button>
          {addItemModal.mode === "shift" ? (
            <Button variant="success" onClick={handleConfirmShiftItems}>Confirm Shift Items</Button>
          ) : (
            <Button variant="success" onClick={handleConfirm}>Confirm Items</Button>
          )}
        </Modal.Footer>
      </Modal>
    </>
  );
}
