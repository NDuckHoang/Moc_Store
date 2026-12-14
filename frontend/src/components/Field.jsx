// Một ô nhập trong form: nhãn + ô nhập (children) + dòng báo lỗi ngay bên dưới.
export default function Field({ label, error, hint, children }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      {label && <label>{label}</label>}
      {children}
      {error ? <div className="field-error">{error}</div> : hint && <div className="field-hint">{hint}</div>}
    </div>
  );
}
