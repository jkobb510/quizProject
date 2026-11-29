import { useState } from 'react'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import scss from 'highlight.js/lib/languages/scss'
import xml from 'highlight.js/lib/languages/xml'

hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('scss', scss)
hljs.registerLanguage('xml', xml)

function getCodeLanguage(question) {
  if (question.language === 'scss' || question.language === 'javascript' || question.language === 'jsx') {
    return question.language
  }

  const source = question.source?.[0] ?? ''
  const extension = source.split('.').pop()
  if (extension === 'scss') return 'scss'
  if (extension === 'jsx') return 'jsx'
  return 'javascript'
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

  return sectionStarts.map(({ index, path }, sectionIndex) => {
    const nextIndex = sectionStarts[sectionIndex + 1]?.index ?? lines.length
    const codeLines = lines.slice(index + 1, nextIndex)

    return {
      path,
      code: codeLines.join('\n').trim(),
    }
  })
}

function HighlightedCode({ code, language, sectionPath, onEdit }) {
  const highlightedCode = hljs.highlight(code, { language }).value

  return (
    <pre
      className={`code-sample language-${language}`}
      aria-label={`${sectionPath ? `Code excerpt from ${sectionPath}` : 'Code excerpt'}. Click to edit.`}
      role="button"
      tabIndex={0}
      onClick={onEdit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onEdit()
        }
      }}
    >
      <code dangerouslySetInnerHTML={{ __html: highlightedCode }} />
    </pre>
  )
}

export default function CodeSnippet({ question }) {
  const codeStorageKey = `enrollee-portal-code-${question.id}`
  const [code, setCode] = useState(() => {
    try {
      return window.localStorage.getItem(codeStorageKey) ?? question.code
    } catch (error) {
      console.error('Unable to load edited code.', error)
      return question.code
    }
  })
  const [draftCode, setDraftCode] = useState(code)
  const [isEditing, setIsEditing] = useState(false)
  const [editStatus, setEditStatus] = useState('')
  const sections = getCodeSections(code)
  const [sectionIndex, setSectionIndex] = useState(0)
  const section = sections[Math.min(sectionIndex, sections.length - 1)]

  const handleEditCode = () => {
    setDraftCode(code)
    setEditStatus('')
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setDraftCode(code)
    setEditStatus('')
    setIsEditing(false)
  }

  const handleSaveCode = () => {
    setCode(draftCode)
    setSectionIndex(0)
    setIsEditing(false)
    try {
      window.localStorage.setItem(codeStorageKey, draftCode)
      setEditStatus('Code changes saved.')
    } catch (error) {
      console.error('Unable to save edited code.', error)
      setEditStatus('Code was updated, but could not be saved on this device.')
    }
  }

  const handleEditorKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      handleSaveCode()
    }
  }

  return (
    <div className="code-carousel" role="group" aria-label="Code snippets">
      <div className="code-carousel-toolbar">
        <span className="code-carousel-count" aria-live="polite" aria-atomic="true">
          {sections.length > 1
            ? `${sectionIndex + 1}/${sections.length} · ${section.path ?? question.source?.[0] ?? 'CODE SNIPPET'}`
            : section.path ?? question.source?.[0] ?? 'CODE SNIPPET'}
        </span>
        <div className="code-carousel-actions">
          {sections.length > 1 && (
            <div className="question-navigation" aria-label="Code snippet navigation">
              <button
                type="button"
                className="question-navigation-button"
                onClick={() => setSectionIndex((index) => index - 1)}
                disabled={sectionIndex === 0 || isEditing}
                aria-label="Previous code snippet"
              >
                &lt;
              </button>
              <button
                type="button"
                className="question-navigation-button"
                onClick={() => setSectionIndex((index) => index + 1)}
                disabled={sectionIndex === sections.length - 1 || isEditing}
                aria-label="Next code snippet"
              >
                &gt;
              </button>
            </div>
          )}
        </div>
      </div>
      {isEditing ? (
        <div className="code-editor">
          <textarea
            className="code-editor-input"
            value={draftCode}
            onChange={(event) => setDraftCode(event.target.value)}
            onKeyDown={handleEditorKeyDown}
            aria-label="Editable code snippet"
            spellCheck="false"
            autoFocus
          />
          <div className="code-editor-actions">
            <button type="button" className="code-editor-cancel" onClick={handleCancelEdit}>
              Cancel
            </button>
            <button type="button" className="code-editor-save" onClick={handleSaveCode}>
              Save
            </button>
          </div>
        </div>
      ) : (
        <HighlightedCode
          code={section.code}
          language={getCodeLanguage({ ...question, source: section.path ? [section.path] : question.source })}
          sectionPath={section.path}
          onEdit={handleEditCode}
        />
      )}
      {editStatus && <p className="code-edit-status" role="status">{editStatus}</p>}
    </div>
  )
}
