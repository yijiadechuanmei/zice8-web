export default function DetailHeader({ title, onBack, backLabel = '返回' }) {
  return (
    <header className="trip-detail__header">
      <button type="button" onClick={onBack} aria-label={backLabel}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
      </button>
      <h1>{title}</h1>
    </header>
  )
}
