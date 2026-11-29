import CheckIcon from './components/CheckIcon'
import QuestionInteraction from './components/QuestionInteraction'
import ResultsScreen from './components/ResultsScreen'
import useQuizProgress from './hooks/useQuizProgress'
import quizData from './quizData.json'
import './App.css'

function getPageStartIndex(questions, questionIndex) {
  let pageStartIndex = questionIndex
  while (pageStartIndex > 0 && questions[pageStartIndex].followup === 'Y') {
    pageStartIndex -= 1
  }
  return pageStartIndex
}

function App() {
  const { questions } = quizData
  const pageQuestions = questions.filter((question) => question.followup !== 'Y')
  const { progress, persistenceError, updateProgress, createEmptyProgress } =
    useQuizProgress(quizData)
  const { currentIndex, furthestIndex, answers, isFinished } = progress
  const selectedOption = answers[currentIndex]
  const score = answers.reduce(
    (total, answer, index) =>
      total + (answer === questions[index].correctAnswerIndex ? 1 : 0),
    0,
  )
  const currentQuestion = questions[currentIndex]
  const currentPageIndex =
    questions.slice(0, currentIndex + 1).filter((question) => question.followup !== 'Y').length - 1
  const pageStartIndex = getPageStartIndex(questions, currentIndex)
  const codeQuestion = questions[pageStartIndex]
  const isFollowup = currentQuestion.followup === 'Y'
  const isAnswered = selectedOption !== null
  const progressPercentage = ((currentPageIndex + 1) / pageQuestions.length) * 100

  const handleOptionClick = (index) => {
    if (isAnswered) return

    const updatedAnswers = [...answers]
    updatedAnswers[currentIndex] = index
    updateProgress({ ...progress, answers: updatedAnswers })
  }

  const handleNext = () => {
    if (currentIndex < furthestIndex) {
      updateProgress({ ...progress, currentIndex: currentIndex + 1 })
    } else if (currentIndex + 1 < questions.length) {
      updateProgress({
        ...progress,
        currentIndex: currentIndex + 1,
        furthestIndex: currentIndex + 1,
      })
    } else {
      updateProgress({ ...progress, isFinished: true })
    }
  }

  const handlePreviousQuestion = () => {
    if (currentIndex > 0) {
      updateProgress({ ...progress, currentIndex: currentIndex - 1 })
    }
  }

  const handleNextQuestion = () => {
    if (currentIndex < furthestIndex) {
      updateProgress({ ...progress, currentIndex: currentIndex + 1 })
    }
  }

  const getNextButtonLabel = () => {
    if (currentIndex === furthestIndex && currentIndex + 1 === questions.length) {
      return 'See your results'
    }
    return questions[currentIndex + 1].followup === 'Y' ? 'Next follow-up' : 'Next question'
  }

  const handleRestart = () => {
    updateProgress(createEmptyProgress())
  }

  const getOptionClass = (index) => {
    if (!isAnswered) return 'answer-option'
    if (index === currentQuestion.correctAnswerIndex) {
      return 'answer-option is-correct'
    }
    if (index === selectedOption) return 'answer-option is-incorrect'
    return 'answer-option is-disabled'
  }

  if (isFinished) {
    return (
      <ResultsScreen
        score={score}
        questionCount={questions.length}
        persistenceError={persistenceError}
        onRestart={handleRestart}
      />
    )
  }

  return (
    <main className="page-shell">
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
          <p className="intro-description">{quizData.description}</p>
        </div>
        <div className="intro-aside" aria-label="Quiz details">
          <span className="aside-number">{String(pageQuestions.length).padStart(2, '0')}</span>
          <span className="aside-caption">PAGES<br />ONE AT A TIME</span>
        </div>
      </section>

      <section className="quiz-card" aria-label={quizData.title}>
        <div className="quiz-topline">
          <div className="quiz-name">
            <span className="quiz-name-icon"><CheckIcon /></span>
            <span>{quizData.title}</span>
          </div>
          <div className="question-controls">
            <span className="question-count">
              <strong>{String(currentPageIndex + 1).padStart(2, '0')}</strong>
              <span> / {String(pageQuestions.length).padStart(2, '0')}</span>
            </span>
            <div className="question-navigation" aria-label="Question navigation">
              <button
                type="button"
                className="question-navigation-button"
                onClick={handlePreviousQuestion}
                disabled={currentIndex === 0}
                aria-label="Previous question"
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
          aria-valuemax={pageQuestions.length}
          aria-valuenow={currentPageIndex + 1}
        >
          <div className="progress-fill" style={{ width: `${progressPercentage}%` }} />
        </div>

        <QuestionInteraction
          key={currentQuestion.id}
          question={currentQuestion}
          pageStartQuestion={codeQuestion}
          questionNumber={currentPageIndex + 1}
          isFollowup={isFollowup}
          selectedOption={selectedOption}
          isAnswered={isAnswered}
          onOptionClick={handleOptionClick}
          getOptionClass={getOptionClass}
          onNext={handleNext}
          nextButtonLabel={getNextButtonLabel()}
        />
      </section>

      <footer className={`page-footer ${persistenceError ? 'save-error' : ''}`} role="status" aria-live="polite">
        {persistenceError ?? 'YOUR PROGRESS SAVES ON THIS DEVICE'}
      </footer>
    </main>
  )
}

export default App
