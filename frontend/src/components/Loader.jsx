function Loader({ label = "Loading arena…" }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader-ring" aria-hidden="true" />
      <p className="loader-label">{label}</p>
    </div>
  );
}

export default Loader;