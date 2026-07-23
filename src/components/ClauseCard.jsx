const verdictLabels = {
  favorable: 'Favorable',
  standard: 'Standard',
  concerning: 'Concerning',
  not_addressed: 'Not addressed',
}

export default function ClauseCard({ company, dimension, finding, onClose }) {
  return (
    <article className="clause-card" id="clause-detail" aria-live="polite">
      <div className="clause-card__rail" aria-hidden="true">
        <span>{dimension.shortLabel}</span>
        <span>{company.company}</span>
      </div>

      <div className="clause-card__body">
        <header className="clause-card__header">
          <div>
            <p className="eyebrow">What the contract says</p>
            <h3>{dimension.label}</h3>
          </div>
          <button className="close-button" type="button" onClick={onClose}>
            <span aria-hidden="true">×</span>
            <span className="sr-only">Close clause detail</span>
          </button>
        </header>

        <div className="finding-summary">
          <span className={`verdict-badge verdict-badge--${finding.verdict}`}>
            {verdictLabels[finding.verdict]}
          </span>
          <p>{finding.explanation}</p>
        </div>

        {finding.quote ? (
          <blockquote>
            <span className="quote-mark" aria-hidden="true">“</span>
            {finding.quote}
          </blockquote>
        ) : (
          <p className="no-clause">
            No clause in this document directly addresses this issue.
          </p>
        )}

        <footer className="clause-card__footer">
          <p>
            Confidence: <strong>{finding.confidence}</strong>
            <span aria-hidden="true"> · </span>
            Retrieved <time dateTime={company.retrieved_date}>{company.retrieved_date}</time>
          </p>
          <a href={company.document_url} target="_blank" rel="noreferrer">
            Read the source terms
            <span aria-hidden="true"> ↗</span>
          </a>
        </footer>
      </div>
    </article>
  )
}
