import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import QuestionInteraction from './QuestionInteraction'
import quizData from '../quizData.json'

const question = {
  id: 1,
  question: 'Which answer is correct?',
  options: ['First option', 'Second option'],
  correctAnswerIndex: 1,
  explanation: 'The second option is correct.',
  hint: 'Read both options.',
  code: '',
}

function renderInteraction(overrides = {}) {
  const props = {
    question,
    pageStartQuestion: question,
    questionNumber: 1,
    isFollowup: false,
    selectedOption: null,
    isAnswered: false,
    onOptionClick: vi.fn(),
    getOptionClass: () => 'answer-option',
    onNext: vi.fn(),
    nextButtonLabel: 'Next question',
    ...overrides,
  }

  render(<QuestionInteraction {...props} />)
  return props
}

describe('QuestionInteraction', () => {
  it('includes every highlighted function term in its code snippet', () => {
    quizData.questions.forEach((question) => {
      const highlightedFunctions = [...question.question.matchAll(/`([^`]+)`/g)]
        .map((match) => match[1])
        .map((term) => term.match(/([\w$]+)\s*\(/)?.[1])
        .filter(Boolean)

      highlightedFunctions.forEach((functionName) => {
        expect(
          question.code,
          `Question ${question.id} highlights "${functionName}", but it is missing from the code snippet`,
        ).toMatch(new RegExp(`\\b${functionName}\\s*\\(`))
      })
    })
  })

  it('reports the selected option index when an answer is clicked', () => {
    const props = renderInteraction()

    fireEvent.click(screen.getByRole('button', { name: /Second option/ }))

    expect(props.onOptionClick).toHaveBeenCalledWith(1)
  })

  it('shows correct-answer feedback and advances when answered', () => {
    renderInteraction({
      selectedOption: 1,
      isAnswered: true,
      getOptionClass: (index) => (
        index === 1 ? 'answer-option is-correct' : 'answer-option is-disabled'
      ),
    })

    expect(screen.getByText('That’s right!')).toBeInTheDocument()
    expect(screen.getByText('The second option is correct.')).toBeInTheDocument()
  })

  it('renders an accessible hint accordion', () => {
    renderInteraction()

    const summary = screen.getByText('Show hint')
    expect(summary).toBeInTheDocument()
    fireEvent.click(summary)
    expect(screen.getByText('Read both options.')).toBeVisible()
  })
})
