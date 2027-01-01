import { createElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import quizData from '../../data.json'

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

    it('keeps section diagrams closed until requested', () => {
        render(createElement(App))
        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))

        const disclosure = screen.getByText('Diagram').closest('details')
        expect(disclosure).not.toHaveAttribute('open')

        fireEvent.click(screen.getByText('Diagram'))
        expect(disclosure).toHaveAttribute('open')
        expect(screen.getByRole('img', { name: quizData.sections[0].diagram.title })).toBeInTheDocument()
    })

    it('shows node source paths in SVG tooltips instead of diagram labels', () => {
        render(createElement(App))

        const appNode = [...document.querySelectorAll('svg g > title')]
            .find((title) => title.textContent === 'src/shared/App.js')

        expect(appNode).toBeInTheDocument()
        expect(appNode.parentElement.querySelector('text')).toHaveTextContent('Maps filteredRoutes to Route elements')
    })

    it('compacts straight vertical links without compressing branch links', () => {
        const section = quizData.sections.find(({ title }) => title === 'Route and gather data')
        render(createElement(App))
        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))
        fireEvent.click(screen.getByRole('button', { name: 'Next section' }))

        const diagram = screen.getByRole('img', { name: section.diagram.title })
        const nodeY = (label) => {
            const node = [...diagram.querySelectorAll('g[transform]')]
                .find((element) => element.querySelector('text')?.textContent === label)
            return Number(node.getAttribute('transform').match(/,([^)]+)\)$/)[1])
        }

        expect(nodeY('Eligibility migration enabled?') - nodeY('generateEnrolleePortalPageData')).toBe(110)
        expect(nodeY('Restricted experience?') - nodeY('Load feature flags')).toBe(110)
        expect(nodeY('getAllCms only') - nodeY('Restricted experience?')).toBe(148)
    })

    it('uses the section summary without duplicate diagram or code explanations', () => {
        render(createElement(App))
        const overview = document.querySelector('.primer-card')
        expect(overview.querySelector('.primer-diagram').compareDocumentPosition(
            overview.querySelector('.code-sections'),
        ) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))

        const cards = document.querySelectorAll('.walkthrough-section .quiz-card')
        const card = cards[0]
        const summary = card.querySelector('.section-summary')
        const code = card.querySelector('.code-sections')
        const diagram = card.querySelector('.question-disclosure')

        expect(cards).toHaveLength(1)
        expect(summary).toBeInTheDocument()
        expect(code).toBeInTheDocument()
        expect(summary.compareDocumentPosition(code) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(code.compareDocumentPosition(diagram) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(card.querySelector('.question-diagram > p')).not.toBeInTheDocument()
        expect(card.querySelector('.code-sample > .hljs-comment')).not.toBeInTheDocument()
        expect(card.querySelector('.code-sample code .hljs-comment')).toHaveTextContent(
            quizData.sections[0].source[0],
        )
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

    it('shows every code excerpt after its explanation without an accordion', () => {
        render(createElement(App))
        const overviewCodeSections = [...document.querySelectorAll('.primer-card .code-section')]
        expect(overviewCodeSections).toHaveLength(quizData.background.codeDescriptions.length)
        overviewCodeSections.forEach((codeSection, index) => {
            const explanation = codeSection.querySelector('.code-section-explanation')
            const expected = quizData.background.codeDescriptions[index].replace(/`([^`]+)`/g, '$1')
            expect(explanation).toHaveTextContent(expected)
            expect(explanation.compareDocumentPosition(codeSection.querySelector('.code-sample'))
                & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        })

        fireEvent.click(screen.getByRole('button', { name: 'Section 1' }))

        quizData.sections.forEach((section, index) => {
            const codeSections = [...document.querySelectorAll('.walkthrough-section .code-section')]
            expect(codeSections).toHaveLength(section.codeDescriptions.length)
            expect(document.querySelector('.code-section-accordion')).not.toBeInTheDocument()
            codeSections.forEach((codeSection, codeIndex) => {
                const explanation = codeSection.querySelector('.code-section-explanation')
                const expected = section.codeDescriptions[codeIndex].replace(/`([^`]+)`/g, '$1')
                expect(explanation).toHaveTextContent(expected)
                expect(explanation.compareDocumentPosition(codeSection.querySelector('.code-sample'))
                    & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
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
