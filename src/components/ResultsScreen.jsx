import CheckIcon from './CheckIcon'

export default function ResultsScreen({ score, questionCount, persistenceError, onRestart }) {
  const percentage = Math.round((score / questionCount) * 100)
  const resultMessage =
    percentage === 100
      ? 'Outstanding work. You got every question right.'
      : percentage >= 60
        ? 'Nice work. You have a strong grasp of these concepts.'
        : 'Good start. A quick review will help these ideas stick.'

  return (
    <main className="page-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Enrollee, home">
          <span className="brand-mark"><CheckIcon /></span>
          <span>enrollee<span className="brand-dot">.</span></span>
        </a>
        <span className="header-label">KNOWLEDGE CHECK</span>
      </header>

      <section className="result-card" aria-live="polite">
        <div className="result-icon"><CheckIcon /></div>
        <p className="eyebrow">ASSESSMENT COMPLETE</p>
        <h1>That’s a wrap.</h1>
        <p className="result-copy">{resultMessage}</p>
        <div className="score-summary">
          <span className="score-number">{score}<span>/{questionCount}</span></span>
          <span className="score-divider" />
          <span className="score-percent">{percentage}%<small>YOUR SCORE</small></span>
        </div>
        <button className="primary-button result-button" onClick={onRestart}>
          <span>Retake quiz</span>
          <span className="button-arrow" aria-hidden="true">↗</span>
        </button>
      </section>
      <footer className={`page-footer ${persistenceError ? 'save-error' : ''}`} role="status" aria-live="polite">
        {persistenceError ?? 'YOUR PROGRESS SAVES ON THIS DEVICE'}
      </footer>
    </main>
  )
}
