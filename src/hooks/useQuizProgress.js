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

function readSavedProgress(quizData) {
  try {
    const savedProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY)
    if (savedProgress === null) {
      return { progress: createEmptyProgress(quizData.questions), error: null }
    }

    const parsedProgress = JSON.parse(savedProgress)
    if (!parsedProgress || parsedProgress.version !== 2 || parsedProgress.quizTitle !== quizData.title) {
      console.warn('Saved quiz progress was invalid and has been cleared.')
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY)
      return { progress: createEmptyProgress(quizData.questions), error: null }
    }

    return {
      progress: {
        currentIndex: parsedProgress.currentIndex,
        furthestIndex: parsedProgress.furthestIndex ?? parsedProgress.currentIndex,
        answers: parsedProgress.answers,
        isFinished: parsedProgress.isFinished,
      },
      error: null,
    }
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
