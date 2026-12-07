export default function LoadingScreen() {
  return (
    <div className="route-loading" role="status">
      <img className="bit-boot" src="/bit/original-light.svg" alt="" width="112" height="112" />
      <strong className="wordmark">FN.SH</strong>
      <span className="eyebrow">Loading page…</span>
      <div className="loading-line" />
    </div>
  );
}
