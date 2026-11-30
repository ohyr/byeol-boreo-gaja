import { describe, expect, it } from 'vitest'
import { drawQuiz, QUIZ_LENGTH, QUIZ_POOL } from './quiz'

describe('quiz pool', () => {
  it('has enough questions for rounds to differ, with unique ids', () => {
    expect(QUIZ_POOL.length).toBeGreaterThanOrEqual(QUIZ_LENGTH * 3)
    expect(new Set(QUIZ_POOL.map((question) => question.id)).size).toBe(QUIZ_POOL.length)
  })

  it('asks every question as a statement to judge, and explains the answer', () => {
    for (const question of QUIZ_POOL) {
      expect(question.question.endsWith('?')).toBe(true)
      expect(question.explanation.length).toBeGreaterThan(10)
    }
  })

  it('mixes true and false answers', () => {
    const trues = QUIZ_POOL.filter((question) => question.answer).length
    expect(trues).toBeGreaterThan(2)
    expect(QUIZ_POOL.length - trues).toBeGreaterThan(2)
  })
})

describe('drawQuiz', () => {
  it('draws distinct questions', () => {
    for (let round = 0; round < 50; round++) {
      const quiz = drawQuiz()
      expect(quiz).toHaveLength(QUIZ_LENGTH)
      expect(new Set(quiz.map((question) => question.id)).size).toBe(QUIZ_LENGTH)
    }
  })

  it('follows the random source', () => {
    expect(drawQuiz(() => 0).map((question) => question.id)).toEqual(QUIZ_POOL.slice(0, QUIZ_LENGTH).map((question) => question.id))
  })

  it('never returns more than the pool holds', () => {
    expect(drawQuiz(Math.random, 100)).toHaveLength(QUIZ_POOL.length)
  })
})
