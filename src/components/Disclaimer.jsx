export default function Disclaimer() {
  return (
    <aside className="disclaimer" aria-label="Important disclaimer">
      <div className="disclaimer__stamp" aria-hidden="true">
        Read
        <br />
        this
      </div>
      <div className="disclaimer__copy">
        <p className="eyebrow">A note before you compare</p>
        <p>
          This is not legal advice. Findings are AI-generated and may not have been
          reviewed by a lawyer or researcher. Contracts change—verify every finding
          against the linked source and retrieval date.
        </p>
      </div>
    </aside>
  )
}
