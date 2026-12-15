import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeQuiz, UX_QUIZ_QUESTIONS } from '../src/features/assignments/data/quizData.ts';

test('blank quiz does not award points', () => {
  const result = gradeQuiz({}, [], 0);
  assert.equal(result.score, 0);
  assert.equal(result.skippedCount, UX_QUIZ_QUESTIONS.length);
});
