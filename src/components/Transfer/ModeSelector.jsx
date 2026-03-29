export default function ModeSelector({ values, setValues }) {
  return (
    <select
      value={values.mode || ""}
      onChange={(e) => setValues(prev => ({ ...prev, mode: e.target.value }))}
      className="form-select form-select-sm"
    >
      <option value="">اختر النظام</option>
      <option value="Single">Single</option>
      <option value="Multi">Multi</option>
    </select>
  );
}
