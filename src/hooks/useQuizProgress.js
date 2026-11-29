import { useState } from 'react'

const PROGRESS_STORAGE_KEY = 'enrollee-portal-quiz-progress-v2'

function createEmptyProgress(questions) {
  return {
    currentIndex: 0,
    furthestIndex: 0,
    answers: questions.map(() => null),
    isFinished: false,
  }
}

function isValidProgress(progress, quizData) {
  const { questions } = quizData
  const furthestIndex = progress?.furthestIndex ?? progress?.currentIndex
  return (
    progress?.version === 2 &&
    progress.quizTitle === quizData.title &&
    Number.isInteger(progress.currentIndex) &&
    progress.currentIndex >= 0 &&
    progress.currentIndex < questions.length &&
    Number.isInteger(furthestIndex) &&
    furthestIndex >= progress.currentIndex &&
    furthestIndex < questions.length &&
    Array.isArray(progress.answers) &&
    progress.answers.length === questions.length &&
    progress.answers.every(
      (answer, index) =>
        answer === null ||
        (Number.isInteger(answer) &&
          answer >= 0 &&
          answer < questions[index].options.length),
    ) &&
    progress.answers.slice(0, furthestIndex).every((answer) => answer !== null) &&
    progress.answers.slice(furthestIndex + 1).every((answer) => answer === null) &&
    typeof progress.isFinished === 'boolean' &&
    (!progress.isFinished ||
      (progress.currentIndex === questions.length - 1 &&
        furthestIndex === questions.length - 1 &&
        progress.answers.every((answer) => answer !== null)))
  )
}

function readSavedProgress(quizData) {
  try {
    const savedProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY)
    if (savedProgress === null) {
      return { progress: createEmptyProgress(quizData.questions), error: null }
    }

    const parsedProgress = JSON.parse(savedProgress)
    if (isValidProgress(parsedProgress, quizData)) {
      return {
        progress: {
          currentIndex: parsedProgress.currentIndex,
          furthestIndex: parsedProgress.furthestIndex ?? parsedProgress.currentIndex,
          answers: parsedProgress.answers,
          isFinished: parsedProgress.isFinished,
        },
        error: null,
      }
    }

    console.warn('Saved quiz progress was invalid and has been cleared.')
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY)
    return { progress: createEmptyProgress(quizData.questions), error: null }
  } catch (error) {
    console.error('Unable to read saved quiz progress.', error)
    return {
      progress: createEmptyProgress(quizData.questions),
      error: 'Progress could not be loaded from this device.',
    }
  }
}

export default function useQuizProgress(quizData) {
  const [initialSavedProgress] = useState(() => readSavedProgress(quizData))
  const [progress, setProgress] = useState(initialSavedProgress.progress)
  const [persistenceError, setPersistenceError] = useState(initialSavedProgress.error)

  const updateProgress = (nextProgress) => {
    setProgress(nextProgress)
    try {
      window.localStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify({
          version: 2,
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

  return {
    progress,
    persistenceError,
    updateProgress,
    createEmptyProgress: () => createEmptyProgress(quizData.questions),
  }
}
