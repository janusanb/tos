import { Fragment } from 'react'
import ClauseCard from './ClauseCard.jsx'
import { findingFor } from '../data.js'

const verdictLabels = {
  favorable: 'Favorable',
  standard: 'Standard',
  concerning: 'Concerning',
  not_addressed: 'Not addressed',
}

function VerdictCell({ company, dimension, finding, isSelected, onSelect }) {
  if (!finding) {
    return (
      <td>
        <span className="verdict-cell verdict-cell--missing">Missing</span>
      </td>
    )
  }

  return (
    <td>
      <button
        className={`verdict-cell verdict-cell--${finding.verdict}`}
        type="button"
        aria-expanded={isSelected}
        aria-controls={isSelected ? 'clause-detail' : undefined}
        onClick={() => onSelect({ company, dimension, finding })}
      >
        <span className="verdict-cell__mark" aria-hidden="true" />
        <span>{verdictLabels[finding.verdict]}</span>
        <span className="verdict-cell__arrow" aria-hidden="true">↘</span>
      </button>
    </td>
  )
}

export default function ComparisonTable({
  companies,
  dimensions,
  selected,
  onSelect,
  onClose,
}) {
  return (
    <div className="comparison-shell">
      <div className="table-scroll" tabIndex="0" aria-label="Scrollable terms comparison">
        <table className="comparison-table">
          <caption className="sr-only">
            Terms of service verdicts by company and contract dimension
          </caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="table-kicker">The clause</span>
                Issue
              </th>
              {companies.map((company, index) => (
                <th scope="col" key={company.company}>
                  <span className="company-number">{String(index + 1).padStart(2, '0')}</span>
                  {company.company}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dimensions.map((dimension, index) => {
              const selectedInRow = selected?.dimension.key === dimension.key

              return (
                <Fragment key={dimension.key}>
                  <tr>
                    <th scope="row">
                      <span className="dimension-number">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{dimension.label}</span>
                    </th>
                    {companies.map((company) => {
                      const finding = findingFor(company, dimension.key)
                      const isSelected =
                        selected?.company.company === company.company &&
                        selected?.dimension.key === dimension.key

                      return (
                        <VerdictCell
                          key={company.company}
                          company={company}
                          dimension={dimension}
                          finding={finding}
                          isSelected={isSelected}
                          onSelect={onSelect}
                        />
                      )
                    })}
                  </tr>
                  {selectedInRow && (
                    <tr className="detail-row" key={`${dimension.key}-detail`}>
                      <td colSpan={companies.length + 1}>
                        <ClauseCard {...selected} onClose={onClose} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="scroll-hint">
        <span aria-hidden="true">←</span> Scroll to compare every company <span aria-hidden="true">→</span>
      </p>
    </div>
  )
}
