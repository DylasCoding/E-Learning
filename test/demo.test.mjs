import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canEnter } from '../src/utils/access.ts';
import { parseLocalDate } from '../src/utils/date.ts';
import { useMockDbStore as db } from '../src/mocks/db.ts';
process.env.EXPO_PUBLIC_USE_MOCK_API = 'true';
test('invalid login and tokens fail', async () => {
  const { authService } = await import('../src/features/auth/services/authService.ts');
  const {email, password} = db.getState().users[0];
  await assert.rejects(authService.login({ email, password: 'badpassword' }), {status:401});
  await assert.rejects(authService.getCurrentUser('bad'),{status:401});
  assert.equal((await authService.login({email,password})).data.user.id,'stu-1');
});
test('student view isolation and retry', () => {
  const state=db.getState();
  state.submitAssignment('asg-1','essay');
  state.submitAssignment('asg-1','essay');
  const first=()=>db.getState().assignments[0];
  assert.equal(first().submittedCount,state.assignments[0].submittedCount+1);
  state.selectStudent('other');
  assert.equal(first().submissionText,undefined);
  assert.equal(db.getState().classes[0].enrollmentStatus,'not_joined');
  state.gradeAssignment('asg-1',9,'ok','graded','stu-1');
  assert.equal(first().score,undefined);
  state.selectStudent('stu-1');
  assert.equal(first().score,9);
  assert.equal(first().submissionText,'essay');
});
test('guards and date validation', () => {
  assert.equal(canEnter('student','lecturer'),false);
  assert.equal(canEnter(),false);
  assert.equal(canEnter('lecturer'),true);
  assert.equal(parseLocalDate('31/02/2026','01:00'),null);
  assert.equal(parseLocalDate('01/02/2026','24:00'),null);
  assert.equal(parseLocalDate('01/02/2026','07:00'),Date.UTC(2026,1,1));
});
