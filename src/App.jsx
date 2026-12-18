import { useId, useState } from 'react'
import { defaultTheme, layoutDiagram, validateDiagram } from 'react-svg-diagrams'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import scss from 'highlight.js/lib/languages/scss'
import xml from 'highlight.js/lib/languages/xml'
import quizData from '../quiz.json'
import './App.scss'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('scss', scss)
hljs.registerLanguage('xml', xml)

const PROGRESS_STORAGE_KEY = 'enrollee-portal-quiz-progress-v3'

function createEmptyProgress() {
  return {
    currentIndex: 0,
    furthestIndex: 0,
    answers: quizData.questions.map(() => ''),
    submittedAnswers: null,
    hasStarted: false,
    isFinished: false,
  }
}

function isValidProgress(progress) {
  const { questions } = quizData
  const furthestIndex = progress?.furthestIndex ?? progress?.currentIndex
  return (
    progress?.version === 3 &&
    progress.quizTitle === quizData.title &&
    Number.isInteger(progress.currentIndex) &&
    progress.currentIndex >= 0 &&
    progress.currentIndex < questions.length &&
    Number.isInteger(furthestIndex) &&
    furthestIndex >= progress.currentIndex &&
    furthestIndex < questions.length &&
    Array.isArray(progress.answers) &&
    progress.answers.length === questions.length &&
    progress.answers.every((answer) => typeof answer === 'string') &&
    progress.answers.slice(furthestIndex + 1).every((answer) => answer === '') &&
    (progress.submittedAnswers === undefined ||
      progress.submittedAnswers === null ||
      (Array.isArray(progress.submittedAnswers) &&
        progress.submittedAnswers.length === questions.length &&
        progress.submittedAnswers.every((answer) => typeof answer === 'string'))) &&
    (progress.hasStarted === undefined || typeof progress.hasStarted === 'boolean') &&
    typeof progress.isFinished === 'boolean' &&
    (!progress.isFinished ||
      (progress.currentIndex === questions.length - 1 &&
        furthestIndex === questions.length - 1 &&
        progress.answers.every((answer) => answer.trim().length > 0) &&
        (progress.submittedAnswers === undefined ||
          progress.submittedAnswers === null ||
          progress.submittedAnswers.every((answer) => answer.trim().length > 0))))
  )
}

function readSavedProgress() {
  try {
    const savedProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY)
    if (savedProgress === null) {
      return { progress: createEmptyProgress(), error: null }
    }

    const parsedProgress = JSON.parse(savedProgress)
    if (isValidProgress(parsedProgress)) {
      return {
        progress: {
          currentIndex: parsedProgress.currentIndex,
          furthestIndex: parsedProgress.furthestIndex ?? parsedProgress.currentIndex,
          answers: parsedProgress.answers,
          hasStarted: parsedProgress.hasStarted ?? (
            parsedProgress.currentIndex > 0 ||
            (parsedProgress.furthestIndex ?? parsedProgress.currentIndex) > 0 ||
            parsedProgress.answers.some((answer) => answer.trim().length > 0) ||
            parsedProgress.isFinished
          ),
          submittedAnswers: parsedProgress.submittedAnswers ??
            (parsedProgress.isFinished ? parsedProgress.answers : null),
          isFinished: parsedProgress.isFinished,
        },
        error: null,
      }
    }

    console.warn('Saved quiz progress was invalid and has been cleared.')
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY)
    return { progress: createEmptyProgress(), error: null }
  } catch (error) {
    console.error('Unable to read saved quiz progress.', error)
    return {
      progress: createEmptyProgress(),
      error: 'Progress could not be loaded from this device.',
    }
  }
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 12 4 4L19 6" />
    </svg>
  )
}

function renderInlineCode(text) {
  return text.split(/(`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>
    }
    return part
  })
}

function plainText(text) {
  return text.replace(/`([^`]+)`/g, '$1')
}

function svgTextLines(text) {
  const words = text.split(/(`[^`]+`|\s+)/).filter(Boolean)
  const lines = [[]]
  let length = 0

  words.forEach((word) => {
    const isCode = word.startsWith('`') && word.endsWith('`')
    const value = isCode ? word.slice(1, -1) : word
    const chunks = value.match(/\s+|[^\s]{1,25}/g) ?? []
    chunks.forEach((chunk) => {
      if (length + chunk.length > 25 && length > 0) {
        lines.push([])
        length = 0
      }
      if (length === 0 && /^\s+$/.test(chunk)) return
      lines[lines.length - 1].push({ text: chunk, isCode })
      length += chunk.length
    })
  })
  return lines
}

function Diagram({ data, className }) {
  const markerId = `arrow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  validateDiagram(data)
  const { positions, width, height } = layoutDiagram(data.nodes, data.edges)

  return (
    <figure className={className}>
      {data.title && <figcaption>{renderInlineCode(data.title)}</figcaption>}
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img"
        aria-label={data.title ? plainText(data.title) : 'Flow diagram'}>
        {data.description && <desc>{plainText(data.description)}</desc>}
        <defs>
          <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5"
            markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 Z" fill="currentColor" />
          </marker>
        </defs>
        {data.edges.map((edge, index) => {
          const from = positions.get(edge.from)
          const to = positions.get(edge.to)
          const x1 = from.x + from.w / 2
          const y1 = from.y + from.h
          const x2 = to.x + to.w / 2
          const y2 = to.y
          const mid = (y1 + y2) / 2
          return (
            <g key={`${edge.from}-${edge.to}-${index}`}>
              <path d={`M ${x1} ${y1} V ${mid} H ${x2} V ${y2 - 3}`} fill="none"
                stroke="currentColor" strokeOpacity=".65" strokeWidth="1.5"
                strokeDasharray={edge.dashed ? '5 5' : undefined} markerEnd={`url(#${markerId})`} />
              {edge.label && (
                <text x={x2 + 8} y={y2 - 13} fontSize="12" fill="currentColor" xmlSpace="preserve">
                  {edge.label.split(/(`[^`]+`)/g).map((part, partIndex) => (
                    <tspan key={partIndex} className={part.startsWith('`') && part.endsWith('`') ? 'diagram-inline-code' : undefined}>
                      {plainText(part)}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          )
        })}
        {[...positions.values()].map((node) => {
          const lines = svgTextLines(node.label)
          const lineHeight = Math.min(18, (node.h - 12) / lines.length)
          const color = defaultTheme[node.type ?? 'process']
          return (
            <g key={node.id} transform={`translate(${node.x},${node.y})`}>
              <title>{plainText(node.label)}</title>
              <rect width={node.w} height={node.h} rx={node.type === 'input' ? 20 : 8}
                fill={color} fillOpacity=".1" stroke={color} strokeWidth="1.4" />
              <text x={node.w / 2} y={(node.h - (lines.length - 1) * lineHeight) / 2 + lineHeight / 3}
                textAnchor="middle" fill="currentColor" fontSize={Math.min(14, lineHeight * 0.8)}
                xmlSpace="preserve">
                {lines.map((line, lineIndex) => (
                  <tspan key={lineIndex} x={node.w / 2} dy={lineIndex ? lineHeight : 0}>
                    {line.map((part, partIndex) => (
                      <tspan key={partIndex} className={part.isCode ? 'diagram-inline-code' : undefined}>
                        {part.text}
                      </tspan>
                    ))}
                  </tspan>
                ))}
              </text>
            </g>
          )
        })}
      </svg>
      {data.description && <p>{renderInlineCode(data.description)}</p>}
    </figure>
  )
}

function renderBulletContent(text) {
  const lines = text.split('\n')
  if (!lines.every((line) => line.startsWith('- '))) return renderInlineCode(text)

  return (
    <ul className="content-bullets">
      {lines.map((line, index) => (
        <li key={`${index}-${line}`}>{renderInlineCode(line.slice(2))}</li>
      ))}
    </ul>
  )
}

function getCodeLanguage(question) {
  if (question.language === 'scss') return 'scss'

  const source = question.source?.[0] ?? ''
  return source.endsWith('.scss') ? 'scss' : 'javascript'
}

function getCodeSections(code) {
  const lines = code.split('\n')
  const sectionStarts = lines.reduce((starts, line, index) => {
    const comment = line.trim().match(/^\/\*\s*(.+?)\s*\*\/$/)
    if (comment && comment[1].includes('/')) {
      starts.push({ index, path: comment[1] })
    }
    return starts
  }, [])

  if (sectionStarts.length === 0) {
    return [{ code, path: null }]
  }

  return sectionStarts.map(({ index, path }, sectionIndex) => ({
    path,
    code: lines
      .slice(index, sectionStarts[sectionIndex + 1]?.index ?? lines.length)
      .join('\n')
      .trim(),
  }))
}

function HighlightedCode({ code, language, sectionPath, comment }) {
  const highlightedCode = hljs.highlight(code, { language }).value

  return (
    <pre
      className={`code-sample language-${language}`}
      aria-label={sectionPath ? `Code excerpt from ${sectionPath}` : 'Code excerpt'}
    >
      {comment && <span className="hljs-comment">{'// '}{renderInlineCode(comment)}{'\n'}</span>}
      <code dangerouslySetInnerHTML={{ __html: highlightedCode }} />
    </pre>
  )
}

function CodeSections({ question }) {
  const sections = getCodeSections(question.code)
  const sectionComments = question.codeSectionComments ?? []
  const sectionExplanations = question.codeSectionExplanations ?? []
  const renderSection = (section, index) => (
    <div className="code-section" key={`${section.path ?? section.code}-${index}`}>
      <HighlightedCode
        code={section.code}
        comment={sectionComments[index]}
        language={getCodeLanguage({
          ...question,
          source: section.path ? [section.path] : question.source,
        })}
        sectionPath={section.path}
      />
      {sectionExplanations[index] && (
        <p className="code-section-explanation">
          {renderInlineCode(sectionExplanations[index])}
        </p>
      )}
    </div>
  )
  const additionalSections = sections.slice(2)

  return (
    <div className="code-sections" role="group" aria-label="Code snippets">
      {sections.slice(0, 2).map(renderSection)}
      {additionalSections.length > 0 && (
        <details className="code-section-accordion">
          <summary>
            <span className="code-section-accordion-expand">
              Show {additionalSections.length} more code snippets
            </span>
            <span className="code-section-accordion-collapse">
              Hide additional code snippets
            </span>
          </summary>
          <div className="code-section-accordion-content">
            {additionalSections.map((section, index) => renderSection(section, index + 2))}
          </div>
        </details>
      )}
    </div>
  )
}

function QuestionSources({ source }) {
  return (
    <div className="question-sources">
      <span>Files:</span>
      <ul>
        {source.map((path) => (
          <li key={path}><code>{path}</code></li>
        ))}
      </ul>
    </div>
  )
}

function AnswerReview({ question, answer, index }) {
  return (
    <article className="review-item">
      <p className="question-kicker">QUESTION {String(index + 1).padStart(2, '0')}</p>
      <h2 className="review-question">{renderInlineCode(question.question)}</h2>
      <QuestionSources source={question.source} />
      <h3>Your response</h3>
      <p className="review-response">{answer}</p>
      <h3>Accepted answers</h3>
      <ul className="accepted-answers">
        {question.acceptedAnswers.map((acceptedAnswer, answerIndex) => (
          <li key={`${answerIndex}-${acceptedAnswer}`}>{renderBulletContent(acceptedAnswer)}</li>
        ))}
      </ul>
      <h3>Explanation</h3>
      <div className="review-explanation">{renderBulletContent(question.explanation)}</div>
    </article>
  )
}

function BackgroundBriefing({ background, onStart, persistenceError }) {
  return (
    <main className="page-shell quiz-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Enrollee, home">
          <span className="brand-mark"><CheckIcon /></span>
          <span>enrollee<span className="brand-dot">.</span></span>
        </a>
        <span className="header-label">KNOWLEDGE CHECK</span>
      </header>

      <section className="intro">
        <div className="intro-copy">
          <p className="eyebrow"><span className="eyebrow-line" />BEFORE THE QUESTIONS</p>
          <h1>Understand the<br /><span>request flow.</span></h1>
          <p className="intro-description">{renderInlineCode(quizData.description)}</p>
        </div>
        <div className="intro-aside" aria-label="Quiz details">
          <span className="aside-number">00</span>
          <span className="aside-caption">BACKGROUND<br />PAGE</span>
        </div>
      </section>

      <div className="primer-layout">
        <section className="quiz-card primer-card" aria-labelledby="background-title">
          <div className="quiz-topline">
            <div className="quiz-name">
              <span className="quiz-name-icon"><CheckIcon /></span>
              <span>Background briefing</span>
            </div>
            <span className="primer-label">BANNER + SERVER FLOW</span>
          </div>
          <div className="primer-content">
            {background.bannerContext && (
              <p className="primer-summary banner-context">
                {renderInlineCode(background.bannerContext)}
              </p>
            )}
            <h2 id="background-title">{renderInlineCode(background.title)}</h2>
            <p className="primer-summary">{renderInlineCode(background.introduction)}</p>

            <section className="primer-section" aria-labelledby="flow-title">
              <h3 id="flow-title">Request flow</h3>
              <Diagram className="question-diagram primer-diagram" data={background.diagram} />
              <ul className="primer-points">
                {background.diagramExplanation.map((point) => (
                  <li key={point}>{renderInlineCode(point)}</li>
                ))}
              </ul>
            </section>

            <section className="primer-section" aria-labelledby="code-title">
              <h3 id="code-title">Code excerpts</h3>
              <p className="primer-summary">{renderInlineCode(background.codeIntroduction)}</p>
              <CodeSections question={background} />
            </section>

            <button type="button" className="primary-button start-button" onClick={onStart}>
              <span>Start question 1</span>
              <span className="button-arrow" aria-hidden="true">↗</span>
            </button>
          </div>
        </section>
      </div>

      <footer className={`page-footer ${persistenceError ? 'save-error' : ''}`} role="status" aria-live="polite">
        {persistenceError ?? 'YOUR PROGRESS SAVES ON THIS DEVICE'}
      </footer>
    </main>
  )
}

function App() {
  const { questions } = quizData
  const [initialSavedProgress] = useState(readSavedProgress)
  const [progress, setProgress] = useState(initialSavedProgress.progress)
  const [persistenceError, setPersistenceError] = useState(initialSavedProgress.error)
  const { currentIndex, furthestIndex, answers, isFinished } = progress
  const currentQuestion = questions[currentIndex]
  const currentAnswer = answers[currentIndex]
  const progressPercentage = ((currentIndex + 1) / questions.length) * 100
  const canAdvance = currentAnswer.trim().length > 0

  const updateProgress = (nextProgress) => {
    setProgress(nextProgress)
    try {
      window.localStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify({
          version: 3,
          quizTitle: quizData.title,
          ...nextProgress,
        }),
      )
      setPersistenceError(null)
    } catch (error) {
      console.error('Unable to save quiz progress.', error)
      setPersistenceError('Progress could not be saved on this device.')
    }
  }

  const handleAnswerChange = (event) => {
    const updatedAnswers = [...answers]
    updatedAnswers[currentIndex] = event.target.value
    updateProgress({ ...progress, answers: updatedAnswers })
  }

  const handleNext = () => {
    if (!canAdvance) return

    if (currentIndex === questions.length - 1) {
      updateProgress({
        ...progress,
        answers,
        submittedAnswers: [...answers],
        isFinished: true,
      })
      return
    }

    const nextIndex = currentIndex + 1
    updateProgress({
      ...progress,
      currentIndex: nextIndex,
      furthestIndex: Math.max(furthestIndex, nextIndex),
    })
  }

  const handlePreviousQuestion = () => {
    if (currentIndex > 0) {
      updateProgress({ ...progress, currentIndex: currentIndex - 1 })
    } else {
      updateProgress({ ...progress, hasStarted: false })
    }
  }

  const handleNextQuestion = () => {
    if (currentIndex < furthestIndex) {
      updateProgress({ ...progress, currentIndex: currentIndex + 1 })
    }
  }

  const handleRestart = () => {
    updateProgress(createEmptyProgress())
  }

  const handleStartQuiz = () => {
    updateProgress({ ...progress, hasStarted: true })
  }

  if (isFinished) {
    return (
      <main className="page-shell">
        <header className="site-header">
          <a className="brand" href="/" aria-label="Enrollee, home">
            <span className="brand-mark"><CheckIcon /></span>
            <span>enrollee<span className="brand-dot">.</span></span>
          </a>
          <span className="header-label">KNOWLEDGE CHECK</span>
        </header>

        <section className="review-card" aria-labelledby="review-title">
          <p className="eyebrow"><span className="eyebrow-line" />ASSESSMENT COMPLETE</p>
          <h1 id="review-title">Review your answers.</h1>
          <p className="review-intro">
            Compare each response with the accepted answers and the code paths behind the question.
          </p>
          <div className="review-list">
            {questions.map((question, index) => (
              <AnswerReview
                key={question.id}
                question={question}
                answer={answers[index]}
                index={index}
              />
            ))}
          </div>
          <button className="primary-button result-button" onClick={handleRestart}>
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

  if (!progress.hasStarted) {
    return (
      <BackgroundBriefing
        background={quizData.background}
        onStart={handleStartQuiz}
        persistenceError={persistenceError}
      />
    )
  }

  return (
    <main className="page-shell quiz-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Enrollee, home">
          <span className="brand-mark"><CheckIcon /></span>
          <span>enrollee<span className="brand-dot">.</span></span>
        </a>
        <span className="header-label">KNOWLEDGE CHECK</span>
      </header>

      <section className="intro">
        <div className="intro-copy">
          <p className="eyebrow"><span className="eyebrow-line" />A LITTLE PRACTICE GOES A LONG WAY</p>
          <h1>Let’s see what<br />you <span>know.</span></h1>
          <p className="intro-description">{renderInlineCode(quizData.description)}</p>
        </div>
        <div className="intro-aside" aria-label="Quiz details">
          <span className="aside-number">{String(questions.length).padStart(2, '0')}</span>
          <span className="aside-caption">QUESTIONS<br />ONE AT A TIME</span>
        </div>
      </section>

      <div className="quiz-layout">
        <section className="quiz-card question-card" aria-label={plainText(quizData.title)}>
          <div className="quiz-topline">
            <div className="quiz-name">
              <span className="quiz-name-icon"><CheckIcon /></span>
              <span>{renderInlineCode(quizData.title)}</span>
            </div>
            <div className="question-controls">
              <span className="question-count">
                <strong>{String(currentIndex + 1).padStart(2, '0')}</strong>
                <span> / {String(questions.length).padStart(2, '0')}</span>
              </span>
              <div className="question-navigation" aria-label="Question navigation">
                <button
                  type="button"
                  className="question-navigation-button"
                  onClick={handlePreviousQuestion}
                  aria-label={currentIndex === 0 ? 'Background information' : 'Previous question'}
                >
                  &lt;
                </button>
                <button
                  type="button"
                  className="question-navigation-button"
                  onClick={handleNextQuestion}
                  disabled={currentIndex === furthestIndex}
                  aria-label="Next question"
                >
                  &gt;
                </button>
              </div>
            </div>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={currentIndex + 1}
          >
            <div className="progress-fill" style={{ width: `${progressPercentage}%` }} />
          </div>

          <div className="question-body" key={currentQuestion.id}>
            <p className="question-kicker">QUESTION {String(currentIndex + 1).padStart(2, '0')}</p>
            <h2 className="question-text">{renderInlineCode(currentQuestion.question)}</h2>
            {currentQuestion.diagram && (
              <details className="question-disclosure">
                <summary>Diagram</summary>
                <Diagram className="question-diagram" data={currentQuestion.diagram} />
              </details>
            )}
            {currentQuestion.hints?.length > 0 && (
              <details className="question-disclosure">
                <summary>Hints</summary>
                <ul className="hint-list">
                  {currentQuestion.hints.map((hint) => (
                    <li key={hint.title}>
                      {renderBulletContent(hint.text)}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <div className="response-section">
              <label className="response-label" htmlFor="question-response">Your response</label>
              <textarea
                id="question-response"
                className="answer-field"
                value={currentAnswer}
                onChange={handleAnswerChange}
                placeholder="Explain how you would trace this behavior..."
                rows={5}
              />
              <button
                type="button"
                className="primary-button next-button"
                onClick={handleNext}
                disabled={!canAdvance}
              >
                <span>{currentIndex === questions.length - 1 ? 'Review your answers' : 'Next question'}</span>
                <span className="button-arrow" aria-hidden="true">↗</span>
              </button>
            </div>
          </div>
        </section>
        <section className="quiz-card code-card" aria-label="Code excerpts">
          <div className="question-body" key={currentQuestion.id}>
            {currentQuestion.code && <CodeSections question={currentQuestion} />}
          </div>
        </section>
      </div>

      <footer className={`page-footer ${persistenceError ? 'save-error' : ''}`} role="status" aria-live="polite">
        {persistenceError ?? 'YOUR PROGRESS SAVES ON THIS DEVICE'}
      </footer>
    </main>
  )
}

export default App
