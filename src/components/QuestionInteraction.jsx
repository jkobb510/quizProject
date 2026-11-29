import CheckIcon from './CheckIcon'
import CodeSnippet from './CodeSnippet'

function renderInlineCode(text) {
  return text.split(/(`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>
    }
    return part
  })
}

export default function QuestionInteraction({
  question,
  pageStartQuestion,
  questionNumber,
  isFollowup,
  selectedOption,
  isAnswered,
  onOptionClick,
  getOptionClass,
  onNext,
  nextButtonLabel,
}) {
  return (
    <div className="question-body">
      <p className="question-kicker">
        {isFollowup ? 'FOLLOW-UP' : 'QUESTION'} {String(questionNumber).padStart(2, '0')}
      </p>
      <h4 className="question-text">{renderInlineCode(question.question)}</h4>
      {question.hint && (
        <details className="hint-accordion">
          <summary>Show hint</summary>
          <p className="hint-text">{renderInlineCode(question.hint)}</p>
        </details>
      )}
      {pageStartQuestion.code && (
        <CodeSnippet key={pageStartQuestion.id} question={pageStartQuestion} />
      )}
      <div className="options-list" role="group" aria-label="Answer choices">
        {question.options.map((option, index) => {
          const content = (
            <>
              <span className="option-letter">{String.fromCharCode(65 + index)}</span>
              <span className="option-label">{renderInlineCode(option)}</span>
              {isAnswered && index === question.correctAnswerIndex && (
                <span className="option-check" aria-label="Correct answer"><CheckIcon /></span>
              )}
            </>
          )

          return isAnswered ? (
            <div key={option} className={getOptionClass(index)}>
              {content}
            </div>
          ) : (
            <button
              key={option}
              type="button"
              className={getOptionClass(index)}
              onClick={() => onOptionClick(index)}
              aria-pressed={selectedOption === index}
            >
              {content}
            </button>
          )
        })}
      </div>

      {isAnswered && (
        <div className={`feedback-box ${selectedOption === question.correctAnswerIndex ? 'feedback-correct' : 'feedback-incorrect'}`} aria-live="polite">
          <div className="feedback-heading">
            <span className="feedback-symbol" aria-hidden="true">
              {selectedOption === question.correctAnswerIndex ? '✓' : '×'}
            </span>
            <p className="feedback-status">
              {selectedOption === question.correctAnswerIndex ? 'That’s right!' : 'Not quite.'}
            </p>
          </div>
          <p className="feedback-explanation">{renderInlineCode(question.explanation)}</p>
          <button className="primary-button next-button" onClick={onNext}>
            <span>{nextButtonLabel}</span>
            <span className="button-arrow" aria-hidden="true">↗</span>
          </button>
        </div>
      )}
    </div>
  )
}
