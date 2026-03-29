export default function PSSelector({ station, isTransferTarget, values, setValues }) {
  // لو Room → مفيش اختيار PS
  if (station.type === "Room") return null;

  if (station.type === "Partition" && station.ps !== "Both") {
    return null;
  }

  return (
    <select
      value={values.psSelected || ""}
      onChange={(e) => setValues(prev => ({ ...prev, psSelected: e.target.value }))}
      className="form-select form-select-sm mb-2"
    >
      <option value="">اختر الجهاز</option>
      <option value="PS4">PS4</option>
      <option value="PS5">PS5</option>
    </select>
  );
}
