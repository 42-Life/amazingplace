// Tests for src/utils/location-name.ts (what a creator calls the spot they picked).
// Node loads the TypeScript file directly, since it has no imports.
const test = require('node:test');
const assert = require('node:assert/strict');
const {normalizeLocationName, MAX_LOCATION_NAME_LENGTH} = require('../src/utils/location-name.ts');

test('a typed nickname comes back trimmed', () => {
    assert.deepEqual(normalizeLocationName('The BU Beach'), {name: 'The BU Beach'});
    assert.deepEqual(normalizeLocationName('  The BU Beach  '), {name: 'The BU Beach'});
});

test('an empty field means no nickname, never an empty string', () => {
    // The database rejects '', so '' must never reach it: all of these are the same "none"
    assert.deepEqual(normalizeLocationName(''), {name: null});
    assert.deepEqual(normalizeLocationName('   '), {name: null});
    assert.deepEqual(normalizeLocationName(null), {name: null});
    assert.deepEqual(normalizeLocationName(undefined), {name: null});
});

test('the longest allowed nickname is accepted', () => {
    const longest = 'a'.repeat(MAX_LOCATION_NAME_LENGTH);
    assert.deepEqual(normalizeLocationName(longest), {name: longest});
});

test('a nickname over the limit is refused with a reason', () => {
    const tooLong = 'a'.repeat(MAX_LOCATION_NAME_LENGTH + 1);
    const result = normalizeLocationName(tooLong);
    assert.ok('error' in result);
    assert.match(result.error, /60 characters/);
});

test('length is measured after trimming, so padding alone cannot fail', () => {
    // 60 real characters inside 20 spaces: the database sees 60, so this has to pass
    const padded = `          ${'a'.repeat(MAX_LOCATION_NAME_LENGTH)}          `;
    assert.deepEqual(normalizeLocationName(padded), {name: 'a'.repeat(MAX_LOCATION_NAME_LENGTH)});
});

test('the limit matches the database constraint', () => {
    assert.equal(MAX_LOCATION_NAME_LENGTH, 60);
});
