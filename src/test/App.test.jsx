import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import quizData from '../../quiz.json'

vi.mock('../App.scss', () => ({}))

describe('informational code walkthrough', () => {
    beforeEach(() => {
        window.localStorage.clear()
    })

    it('starts on the overview and opens one walkthrough section at a time', () => {
        render(createElement(App))

        expect(screen.getByRole('heading', { name: quizData.background.title })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: quizData.sections[0].title })).not.toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))
        expect(screen.getByRole('heading', { name: quizData.sections[0].title })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: quizData.sections[1].title })).not.toBeInTheDocument()
    })

    it('does not render quiz responses or hints', () => {
        render(createElement(App))

        expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
        expect(screen.queryByText('Your response')).not.toBeInTheDocument()
        expect(screen.queryByText('Hints')).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /next question/i })).not.toBeInTheDocument()
    })

    it('shows all section diagrams in the open state', () => {
        render(createElement(App))
        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))

        expect(screen.getByRole('img', { name: quizData.sections[0].diagram.title })).toBeInTheDocument()
        expect(screen.getByText('Diagram').closest('details')).toHaveAttribute('open')
    })

    it('renders code excerpts for each walkthrough section', () => {
        render(createElement(App))
        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))
        quizData.sections.forEach((section, index) => {
            section.source.forEach((sourcePath) => {
                expect(screen.getAllByLabelText(`Code excerpt from ${sourcePath}`).length)
                    .toBeGreaterThan(0)
            })
            if (index < quizData.sections.length - 1) {
                fireEvent.click(screen.getByRole('button', { name: 'Next section' }))
            }
        })
    })

    it('does not expose inline-code backticks in the rendered text', () => {
        render(createElement(App))

        const inlineCodeText = [
            document.querySelector('.intro-description'),
            ...document.querySelectorAll('.section-summary'),
        ].filter(Boolean).map((element) => element.textContent).join('')
        expect(inlineCodeText).not.toContain('`')
        expect(document.querySelectorAll('.walkthrough-section')).toHaveLength(0)

        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))
        expect(document.querySelectorAll('.walkthrough-section')).toHaveLength(1)
    })
})
