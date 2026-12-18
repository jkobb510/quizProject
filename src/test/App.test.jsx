import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import quizData from '../../quiz.json'

vi.mock('../App.scss', () => ({}))

const PROGRESS_STORAGE_KEY = 'enrollee-portal-quiz-progress-v3'

function getAdvanceButton() {
    return document.querySelector('.next-button')
}

function startQuiz() {
    fireEvent.click(screen.getByRole('button', { name: 'Start question 1' }))
}

describe('free-response quiz interactions', () => {
    beforeEach(() => {
        window.localStorage.clear()
    })

    it('renders inline code in the description on the briefing and question pages', () => {
        render(createElement(App))
        const codeSpans = Array.from(quizData.description.matchAll(/`([^`]+)`/g), (match) => match[1])
        expect(codeSpans.length).toBeGreaterThan(0)

        const expectFormattedDescription = () => {
            const description = document.querySelector('.intro-description')
            expect(description).toHaveTextContent(quizData.description.replace(/`/g, ''))
            expect(Array.from(description.querySelectorAll('code'), (code) => code.textContent))
                .toEqual(codeSpans)
        }

        expectFormattedDescription()
        startQuiz()
        expectFormattedDescription()
    })

    it('shows the background briefing before question 1', () => {
        render(createElement(App))

        const bannerContext = document.querySelector('.banner-context')
        const backgroundTitle = screen.getByRole('heading', { name: quizData.background.title })
        expect(screen.getByText('BANNER + SERVER FLOW')).toBeVisible()
        expect(bannerContext).toHaveTextContent(quizData.background.bannerContext.replace(/`/g, ''))
        expect(bannerContext.compareDocumentPosition(backgroundTitle) & Node.DOCUMENT_POSITION_FOLLOWING)
            .toBeTruthy()
        expect(screen.getByRole('heading', { name: quizData.background.title })).toBeVisible()
        expect(screen.getByLabelText('Quiz details')).toHaveTextContent('00')
        expect(screen.getByRole('img', { name: quizData.background.diagram.title })).toBeInTheDocument()
        const backgroundCodeSections = Array.from(
            document.querySelectorAll('.primer-card .code-section'),
        )
        expect(backgroundCodeSections).toHaveLength(
            quizData.background.codeSectionExplanations.length,
        )
        quizData.background.codeSectionExplanations.forEach((explanation, index) => {
            expect(backgroundCodeSections[index].querySelector('.code-sample code'))
                .not.toHaveTextContent('Teaching note')
            if (quizData.background.codeSectionComments?.[index]) {
                expect(backgroundCodeSections[index].querySelector('.code-sample'))
                    .toHaveTextContent(quizData.background.codeSectionComments[index].replace(/`/g, ''))
            }
            expect(backgroundCodeSections[index].querySelector('.code-section-explanation'))
                .toHaveTextContent(explanation.replace(/`/g, ''))
        })
        quizData.background.source.forEach((sourcePath) => {
            expect(screen.getByLabelText(`Code excerpt from ${sourcePath}`)).toBeVisible()
        })
        expect(screen.queryByRole('textbox', { name: 'Your response' })).not.toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: 'Start question 1' }))

        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
            quizData.questions[0].question.replace(/`/g, ''),
        )
        expect(JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).currentIndex).toBe(0)
    })

    it('formats inline code in background prose and diagram text without exposing backticks', () => {
        const background = quizData.background
        const original = {
            title: background.title,
            diagram: background.diagram,
            comments: background.codeSectionComments,
        }
        background.title = 'About `AppStore`'
        background.diagram = {
            ...background.diagram,
            title: 'Flow through `AppStore`',
            description: '`AppStore` holds the value.',
            nodes: [
                { id: 'one', label: 'Value: `isSkygenExperienceEnabled`', type: 'input' },
                { id: 'two', label: 'Banner decision' },
            ],
            edges: [{ from: 'one', to: 'two', label: 'reads `appStore`' }],
        }
        background.codeSectionComments = ['The `AppStore` holds this value.']
        try {
            render(createElement(App))
            expect(document.querySelector('#background-title code')).toHaveTextContent('AppStore')
            expect(document.querySelectorAll('.primer-summary code'))
                .toContainEqual(expect.objectContaining({ textContent: 'isSkygenExperienceEnabled' }))
            expect(document.querySelector('.code-sample .hljs-comment code')).toHaveTextContent('AppStore')
            const diagram = document.querySelector('.primer-diagram')
            expect(diagram.querySelector('figcaption code')).toHaveTextContent('AppStore')
            expect(diagram.querySelector('p code')).toHaveTextContent('AppStore')
            expect(diagram.querySelector('svg')).toHaveAccessibleName('Flow through AppStore')
            const codeSpans = Array.from(diagram.querySelectorAll('.diagram-inline-code'))
            expect(codeSpans.map((span) => span.textContent).join('')).toContain('isSkygenExperienceEnabled')
            expect(codeSpans.map((span) => span.textContent).join('')).toContain('appStore')
            expect(diagram.textContent).not.toContain('`')
        } finally {
            background.title = original.title
            background.diagram = original.diagram
            background.codeSectionComments = original.comments
        }
    })

    it('returns from question 1 to page 0 without clearing the saved response', () => {
        render(createElement(App))
        startQuiz()
        fireEvent.change(screen.getByRole('textbox', { name: 'Your response' }), {
            target: { value: 'The session has no selected contract.' },
        })

        fireEvent.click(screen.getByRole('button', { name: 'Background information' }))

        expect(screen.getByRole('heading', { name: quizData.background.title })).toBeVisible()
        expect(JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY))).toMatchObject({
            currentIndex: 0,
            hasStarted: false,
            answers: ['The session has no selected contract.', ...Array(quizData.questions.length - 1).fill('')],
        })

        startQuiz()

        expect(screen.getByRole('textbox', { name: 'Your response' })).toHaveValue(
            'The session has no selected contract.',
        )
    })

    it('saves a learner response as it is entered', () => {
        render(createElement(App))
        startQuiz()
        const response = screen.getByRole('textbox', { name: 'Your response' })

        fireEvent.change(response, { target: { value: 'Trace the policy request.' } })

        const progress = JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY))
        expect(progress.answers[0]).toBe('Trace the policy request.')
        expect(getAdvanceButton()).toBeEnabled()
    })

    it('restores saved responses and the current question after remounting', () => {
        const { unmount } = render(createElement(App))
        startQuiz()
        fireEvent.change(screen.getByRole('textbox', { name: 'Your response' }), {
            target: { value: 'The session provides the policy ID.' },
        })
        fireEvent.click(getAdvanceButton())
        unmount()

        render(createElement(App))

        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
            quizData.questions[1].question.replace(/`/g, ''),
        )
        fireEvent.click(screen.getByRole('button', { name: 'Previous question' }))
        expect(screen.getByRole('textbox', { name: 'Your response' })).toHaveValue(
            'The session provides the policy ID.',
        )
    })

    it('requires an answer before advancing', () => {
        render(createElement(App))
        startQuiz()

        expect(getAdvanceButton()).toBeDisabled()
        fireEvent.change(screen.getByRole('textbox', { name: 'Your response' }), {
            target: { value: 'A response' },
        })
        expect(getAdvanceButton()).toBeEnabled()
    })

    it('reviews every response with its source files and accepted answers', () => {
        render(createElement(App))
        startQuiz()

        quizData.questions.forEach((question, index) => {
            fireEvent.change(screen.getByRole('textbox', { name: 'Your response' }), {
                target: { value: `Learner response ${index + 1}` },
            })
            fireEvent.click(getAdvanceButton())
        })

        expect(screen.getByRole('heading', { name: 'Review your answers.' })).toBeInTheDocument()
        const reviewItems = document.querySelectorAll('.review-item')
        expect(reviewItems).toHaveLength(quizData.questions.length)

        quizData.questions.forEach((question, index) => {
            expect(reviewItems[index].textContent).toContain(`Learner response ${index + 1}`)
            question.source.forEach((path) => {
                expect(reviewItems[index].textContent).toContain(path)
            })
            question.acceptedAnswers.forEach((answer) => {
                const answerText = answer
                    .split('\n')
                    .map((line) => line.replace(/^- /, '').replace(/`/g, ''))
                    .join('')
                expect(reviewItems[index].textContent).toContain(answerText)
            })
        })

        const submittedProgress = JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY))
        expect(submittedProgress.isFinished).toBe(true)
        expect(submittedProgress.answers).toEqual(
            quizData.questions.map((question, index) => `Learner response ${index + 1}`),
        )
        expect(submittedProgress.submittedAnswers).toEqual(submittedProgress.answers)
    })

    it('shows all hint sentences together in a collapsible list', () => {
        render(createElement(App))
        startQuiz()

        expect(screen.getByLabelText(`Code excerpt from ${quizData.questions[0].source[0]}`))
            .toBeInTheDocument()
        const hintsSummary = screen.getByText('Hints')
        const hintList = hintsSummary.closest('details').querySelector('ul')
        expect(hintList).not.toBeVisible()
        fireEvent.click(hintsSummary)
        expect(hintList).toBeVisible()
        const items = Array.from(hintList.children)
        expect(items).toHaveLength(quizData.questions[0].hints.length)
        quizData.questions[0].hints.forEach(({ text }, index) => {
            expect(items[index]).toBeVisible()
            expect(items[index]).toHaveTextContent(text.replace(/^- /gm, '').replace(/`/g, ''))
        })
        expect(hintList.querySelector('details')).not.toBeInTheDocument()
        fireEvent.click(hintsSummary)
        expect(hintList).not.toBeVisible()
    })

    it('keeps the first two code excerpts visible and collapses the rest', () => {
        render(createElement(App))
        startQuiz()

        const firstQuestion = quizData.questions[0]
        const codeSamples = Array.from(document.querySelectorAll('.code-sample'))
        expect(codeSamples).toHaveLength(firstQuestion.source.length)
        firstQuestion.source.slice(0, 2).forEach((sourcePath) => {
            expect(screen.getByLabelText(`Code excerpt from ${sourcePath}`)).toBeVisible()
        })

        const additionalCount = firstQuestion.source.length - 2
        const expandSummary = screen.getByText(`Show ${additionalCount} more code snippets`)
        const accordion = expandSummary.closest('details')
        expect(accordion).not.toHaveAttribute('open')
        firstQuestion.source.slice(2).forEach((sourcePath) => {
            expect(screen.getByLabelText(`Code excerpt from ${sourcePath}`)).not.toBeVisible()
        })

        fireEvent.click(expandSummary)
        firstQuestion.source.slice(2).forEach((sourcePath) => {
            expect(screen.getByLabelText(`Code excerpt from ${sourcePath}`)).toBeVisible()
        })
        expect(screen.queryByRole('button', { name: 'Previous code snippet' })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Next code snippet' })).not.toBeInTheDocument()
    })

    it('opens the corresponding diagram and hints for each question', () => {
        render(createElement(App))
        startQuiz()

        quizData.questions.forEach((question) => {
            const diagramSummary = screen.getByText('Diagram', { exact: true })
            const codeSnippets = screen.getByRole('group', { name: 'Code snippets' })
            expect(diagramSummary.compareDocumentPosition(codeSnippets) & Node.DOCUMENT_POSITION_FOLLOWING)
                .toBeTruthy()
            expect(diagramSummary.closest('.quiz-card')).not.toBe(codeSnippets.closest('.quiz-card'))
            const response = screen.getByRole('textbox', { name: 'Your response' })
            const hintsSummary = screen.getByText('Hints')
            expect(diagramSummary.closest('.quiz-card')).toContainElement(response)
            expect(codeSnippets.closest('.quiz-card')).not.toContainElement(response)
            expect(hintsSummary.compareDocumentPosition(response) & Node.DOCUMENT_POSITION_FOLLOWING)
                .toBeTruthy()
            const diagram = diagramSummary.closest('details').querySelector('figure')
            expect(diagram).not.toBeVisible()
            fireEvent.click(diagramSummary)
            expect(screen.getByRole('img', { name: question.diagram.title })).toBeInTheDocument()
            expect(diagram.querySelector('p'))
                .toHaveTextContent(question.diagram.description.replace(/`/g, ''))
            const hintList = hintsSummary.closest('details').querySelector('ul')
            expect(hintList).not.toBeVisible()
            fireEvent.click(hintsSummary)
            const hintItems = Array.from(hintList.children)
            expect(hintItems).toHaveLength(question.hints.length)
            question.hints.forEach(({ text }, index) => {
                expect(text.trim()).not.toBe('')
                expect(hintItems[index]).toBeVisible()
                expect(hintItems[index]).toHaveTextContent(text.replace(/^- /gm, '').replace(/`/g, ''))
            })
            fireEvent.change(screen.getByRole('textbox', { name: 'Your response' }), {
                target: { value: 'A response' },
            })
            fireEvent.click(getAdvanceButton())
        })

        expect(screen.getByRole('heading', { name: 'Review your answers.' })).toBeInTheDocument()
    })
})
