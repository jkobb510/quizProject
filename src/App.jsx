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

function App() {
  const { background, sections } = quizData
  const [currentPage, setCurrentPage] = useState(0)

  const showOverview = currentPage === 0
  const sectionIndex = currentPage - 1
  const section = sections[sectionIndex]

  const showPreviousPage = () => {
    setCurrentPage((page) => Math.max(0, page - 1))
  }

  const showNextPage = () => {
    setCurrentPage((page) => Math.min(sections.length, page + 1))
  }

  return (
    <main className="page-shell quiz-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Enrollee, home">
          <span className="brand-mark"><CheckIcon /></span>
          <span>enrollee<span className="brand-dot">.</span></span>
        </a>
        <span className="header-label">CODE GUIDE</span>
      </header>

      <section className="intro">
        <div className="intro-copy">
          <p className="eyebrow"><span className="eyebrow-line" />REQUEST FLOW REFERENCE</p>
          <h1>Understand the<br /><span>{plainText(quizData.title)}.</span></h1>
          <p className="intro-description">{renderInlineCode(quizData.description)}</p>
        </div>
      </section>

      {showOverview ? (
        <div className="primer-layout">
          <section className="quiz-card primer-card" aria-labelledby="background-title">
            <div className="quiz-topline">
              <div className="quiz-name">
                <span className="quiz-name-icon"><CheckIcon /></span>
                <span>System overview</span>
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
              </section>

              <section className="primer-section" aria-labelledby="code-title">
                <h3 id="code-title">Code excerpts</h3>
                <p className="primer-summary">{renderInlineCode(background.codeIntroduction)}</p>
                <CodeSections question={background} />
              </section>

              <button type="button" className="primary-button start-button" onClick={showNextPage}>
                <span>Section 1</span>
                <span className="button-arrow" aria-hidden="true">↗</span>
              </button>
            </div>
          </section>
        </div>
      ) : (
        <div className="quiz-layout walkthrough-section" key={section.id}>
            <section className="quiz-card question-card" aria-labelledby={`section-${section.id}-title`}>
              <div className="quiz-topline">
                <div className="quiz-name">
                  <span className="quiz-name-icon"><CheckIcon /></span>
                  <span>Section {String(sectionIndex + 1).padStart(2, '0')}</span>
                </div>
                <span className="primer-label">
                  {String(sectionIndex + 1).padStart(2, '0')} / {String(sections.length).padStart(2, '0')}
                </span>
              </div>
              <div className="question-body">
                <h2 id={`section-${section.id}-title`} className="question-text">
                  {renderInlineCode(section.title)}
                </h2>
                <p className="section-summary">{renderInlineCode(section.summary)}</p>
                {section.diagram && (
                  <details className="question-disclosure" open>
                    <summary>Diagram</summary>
                    <Diagram className="question-diagram" data={section.diagram} />
                  </details>
                )}
                <div className="section-explanation">
                  {renderBulletContent(section.explanation)}
                </div>
              </div>
            </section>

            <section className="quiz-card code-card" aria-label={`Code for ${plainText(section.title)}`}>
              <div className="question-body">
                <CodeSections question={section} />
              </div>
            </section>
          </div>
      )}

      {!showOverview && (
        <nav className="walkthrough-navigation" aria-label="Walkthrough pages">
          <button type="button" className="primary-button" onClick={showPreviousPage}>
            <span className="button-arrow" aria-hidden="true">↖</span>
            <span>{sectionIndex === 0 ? 'Overview' : 'Previous section'}</span>
          </button>
          {sectionIndex < sections.length - 1 && (
            <button type="button" className="primary-button next-button" onClick={showNextPage}>
              <span>Next section</span>
              <span className="button-arrow" aria-hidden="true">↗</span>
            </button>
          )}
        </nav>
      )}

      <footer className="page-footer">CODE WALKTHROUGH</footer>
    </main>
  )
}

export default App
