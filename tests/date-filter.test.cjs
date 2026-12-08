// Tests for the filter sheet's dates, in src/utils/challenge-dates.ts.
// Node loads the TypeScript file directly, since it has no imports.
const test = require('node:test');
const assert = require('node:assert/strict');
const {matchesDateFilter, getDateFilterError} = require('../src/utils/challenge-dates.ts');

const NONE = {submissionsBegin: '', submissionsEnd: '', votingBegins: '', votingEnds: ''};
// Submissions Dec 5 to 10, so voting Dec 11 to 14
const challenge = {start_at: '2026-12-05', end_at: '2026-12-10', voting_end_at: '2026-12-14'};
const matches = (dates) => matchesDateFilter(challenge, {...NONE, ...dates});
const error = (dates) => getDateFilterError({...NONE, ...dates});

test('no dates picked matches everything', () => {
    assert.equal(matches({}), true);
    assert.equal(error({}), null);
});

test('each date includes the day itself and stops there', () => {
    assert.equal(matches({submissionsBegin: '2026-12-05'}), true);
    assert.equal(matches({submissionsBegin: '2026-12-06'}), false);
    assert.equal(matches({submissionsEnd: '2026-12-10'}), true);
    assert.equal(matches({submissionsEnd: '2026-12-09'}), false);
    assert.equal(matches({votingBegins: '2026-12-11'}), true);
    assert.equal(matches({votingBegins: '2026-12-12'}), false);
    assert.equal(matches({votingEnds: '2026-12-14'}), true);
    assert.equal(matches({votingEnds: '2026-12-13'}), false);
});

test('every date picked has to match', () => {
    assert.equal(matches({submissionsBegin: '2026-12-01', votingEnds: '2026-12-20'}), true);
    assert.equal(matches({submissionsBegin: '2026-12-01', votingEnds: '2026-12-12'}), false);
});

test('dates that could never match are explained', () => {
    assert.match(error({votingEnds: '2026-02-30'}), /valid dates/);
    assert.match(error({submissionsBegin: '2026-12-10', submissionsEnd: '2026-12-09'}), /Submissions must begin/);
    assert.match(error({votingBegins: '2026-12-10', votingEnds: '2026-12-09'}), /Voting must begin/);
    assert.match(error({submissionsEnd: '2026-12-10', votingBegins: '2026-12-12'}), /day after submissions end/);
    assert.match(error({submissionsBegin: '2026-12-10', votingEnds: '2026-12-10'}), /Voting must end after/);
});

test('dates that can match are accepted', () => {
    assert.equal(error({submissionsBegin: '2026-12-05', submissionsEnd: '2026-12-05'}), null);
    assert.equal(error({submissionsEnd: '2026-12-31', votingBegins: '2027-01-01'}), null);
    assert.equal(error({submissionsBegin: '2026-12-05', submissionsEnd: '2026-12-10', votingBegins: '2026-12-11', votingEnds: '2026-12-14'}), null);
});
