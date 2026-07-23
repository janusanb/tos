import { useState } from 'react'
import ComparisonTable from './components/ComparisonTable.jsx'
import Disclaimer from './components/Disclaimer.jsx'
import { companies, dimensions } from './data.js'

const legend = [
  ['favorable', 'Favorable'],
  ['standard', 'Standard'],
  ['concerning', 'Concerning'],
  ['not_addressed', 'Not addressed'],
]

function EmptyState() {
  return (
    <section className="empty-state">
      <span className="empty-state__index">00</span>
      <div>
        <p className="eyebrow">Analysis pending</p>
        <h2>The source documents are ready.</h2>
        <p>
          Add your Gemini API key to <code>.env.local</code>, then run{' '}
          <code>npm run generate</code> to fetch and analyze the terms.
        </p>
      </div>
    </section>
  )
}

export default function App() {
  const [selected, setSelected] = useState(null)

  const latestRetrieval = companies
    .map(({ retrieved_date: date }) => date)
    .sort()
    .at(-1)

  function selectFinding(nextSelection) {
    const isSame =
      selected?.company.company === nextSelection.company.company &&
      selected?.dimension.key === nextSelection.dimension.key

    setSelected(isSame ? null : nextSelection)
  }

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="Terms, Compared home">
          T<span>/</span>C
        </a>
        <nav aria-label="Page navigation">
          <a href="#comparison">Comparison</a>
          <a href="#method">Method</a>
        </nav>
        <p>Independent contract reading</p>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero__issue">
            <span>Issue № 01</span>
            <span>Password managers</span>
          </div>
          <div className="hero__title">
            <h1>
              Terms,
              <br />
              <em>Compared.</em>
            </h1>
          </div>
          <div className="hero__aside">
            <p>
              Seven contract questions. Six password managers. Every finding tied
              back to the words that support it.
            </p>
            <a href="#comparison">Start reading <span aria-hidden="true">↓</span></a>
          </div>
        </section>

        <Disclaimer />

        <section className="comparison-section" id="comparison">
          <header className="section-heading">
            <div>
              <p className="eyebrow">Side-by-side / seven dimensions</p>
              <h2>Where the contracts differ</h2>
            </div>
            <p className="section-heading__note">
              Select any verdict to see the explanation and exact source clause.
            </p>
          </header>

          <div className="legend" aria-label="Verdict key">
            <span className="legend__title">Verdict key</span>
            {legend.map(([verdict, label]) => (
              <span className="legend__item" key={verdict}>
                <span className={`legend__dot legend__dot--${verdict}`} aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>

          {companies.length > 0 ? (
            <ComparisonTable
              companies={companies}
              dimensions={dimensions}
              selected={selected}
              onSelect={selectFinding}
              onClose={() => setSelected(null)}
            />
          ) : (
            <EmptyState />
          )}
        </section>

        <section className="method" id="method">
          <div className="method__index" aria-hidden="true">07</div>
          <div className="method__intro">
            <p className="eyebrow">How to read this</p>
            <h2>A verdict is a flag,<br />not a final answer.</h2>
          </div>
          <div className="method__copy">
            <p>
              Each document is evaluated against the same seven-question rubric.
              Quotes are programmatically checked against the downloaded source,
              character for character after whitespace normalization.
            </p>
            <p>
              “Concerning” means a clause is materially restrictive or unusually
              broad—not merely that it sounds legal. “Not addressed” is intentional:
              silence is reported as silence, never filled with a guess.
            </p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p>Terms, Compared.</p>
        <p>
          {companies.length} companies / {dimensions.length} questions
          {latestRetrieval ? ` / updated ${latestRetrieval}` : ''}
        </p>
        <a href="#top">Back to top ↑</a>
      </footer>
    </>
  )
}
