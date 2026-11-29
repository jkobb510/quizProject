import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ResultsScreen from './ResultsScreen'

describe('ResultsScreen', () => {
  it('shows a perfect score and outstanding result message', () => {
    const { container } = render(
      <ResultsScreen
        score={8}
        questionCount={8}
        persistenceError={null}
        onRestart={() => {}}
      />,
    )

    expect(container.querySelector('.score-number')).toHaveTextContent('8/8')
    expect(screen.getByText('100%')).toBeInTheDocument()
    expect(screen.getByText('Outstanding work. You got every question right.')).toBeInTheDocument()
  })

  it('calls onRestart when Retake quiz is selected', () => {
    const onRestart = vi.fn()
    render(
      <ResultsScreen
        score={3}
        questionCount={8}
        persistenceError={null}
        onRestart={onRestart}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Retake quiz' }))
    expect(onRestart).toHaveBeenCalledOnce()
  })

  it('displays a persistence error in the footer', () => {
    render(
      <ResultsScreen
        score={3}
        questionCount={8}
        persistenceError="Progress could not be saved on this device."
        onRestart={() => {}}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Progress could not be saved on this device.',
    )
  })
})
