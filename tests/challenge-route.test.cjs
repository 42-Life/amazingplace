// Tests for src/utils/challenge-route.ts (the order the map's cards swipe in).
// Node loads the TypeScript files directly, since they have no imports.
const test = require('node:test');
const assert = require('node:assert/strict');
const {buildChallengeRoute} = require('../src/utils/challenge-route.ts');
const {distanceInMeters} = require('../src/utils/distance.ts');

const place = (id, latitude, longitude) => ({id, latitude, longitude});
const route = (challenges) => buildChallengeRoute(challenges, distanceInMeters);
const ids = (challenges) => challenges.map((challenge) => challenge.id);
const length = (stops) => stops.slice(1).reduce((sum, stop, i) => sum + distanceInMeters(stops[i], stop), 0);

// Random-looking numbers that are the same on every run, so a failure can be repeated
function randomFrom(seed) {
    let state = seed;
    return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
// Challenges scattered over roughly the size of Boston
function scatter(count, seed) {
    const random = randomFrom(seed);
    return Array.from({length: count}, (_, i) => place(`c${i}`, 42.3 + random() * 0.1, -71.15 + random() * 0.1));
}
function shuffle(list, seed) {
    const random = randomFrom(seed);
    return list.map((item) => ({item, key: random()})).sort((a, b) => a.key - b.key).map(({item}) => item);
}
function permutations(list) {
    if (list.length <= 1) return [list];
    return list.flatMap((item, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [item, ...rest]));
}

test('no challenges, one, or two', () => {
    assert.deepEqual(route([]), []);
    assert.deepEqual(ids(route([place('a', 42, -71)])), ['a']);
    assert.deepEqual(ids(route([place('east', 42, -71), place('west', 42, -72)])), ['west', 'east']);
});

test('challenges along a street come out in street order', () => {
    const street = [place('a', 42, -71.4), place('b', 42, -71.3), place('c', 42, -71.2), place('d', 42, -71.1)];
    assert.deepEqual(ids(route(shuffle(street, 7))), ['a', 'b', 'c', 'd']);
});

test('finishes one group of challenges before moving to the next', () => {
    const near = (id, lat, lon) => [0, 1, 2].map((i) => place(`${id}${i}`, lat + i * 0.001, lon + (i % 2) * 0.001));
    const groups = [...near('fenway', 42.34, -71.1), ...near('harvard', 42.37, -71.12), ...near('seaport', 42.35, -71.04)];
    const order = ids(route(shuffle(groups, 3))).map((id) => id.slice(0, -1));
    const groupChanges = order.slice(1).filter((group, i) => group !== order[i]).length;
    assert.equal(groupChanges, 2);
});

test('every challenge appears exactly once, so there are no cycles', () => {
    for (let seed = 1; seed <= 20; seed++) {
        const challenges = scatter(40, seed);
        assert.deepEqual(ids(route(challenges)).sort(), ids(challenges).sort());
    }
});

test('the order is the same whatever order the challenges load in', () => {
    for (let seed = 1; seed <= 20; seed++) {
        const challenges = scatter(30, seed);
        const expected = ids(route(challenges));
        for (let i = 1; i <= 5; i++) assert.deepEqual(ids(route(shuffle(challenges, seed * 100 + i))), expected);
    }
});

test('challenges in the exact same spot still have a fixed order', () => {
    const stacked = ['b', 'a', 'd', 'c'].map((id) => place(id, 42.35, -71.1));
    const expected = ids(route(stacked));
    assert.equal(new Set(expected).size, 4);
    for (let i = 1; i <= 10; i++) assert.deepEqual(ids(route(shuffle(stacked, i))), expected);
});

test('the route is close to the shortest one possible', () => {
    for (let seed = 1; seed <= 10; seed++) {
        const challenges = scatter(7, seed);
        const shortest = Math.min(...permutations(challenges).map(length));
        assert.ok(length(route(challenges)) <= shortest * 1.25, `seed ${seed}`);
    }
});

test('the list passed in is left alone', () => {
    const challenges = scatter(10, 5);
    const before = ids(challenges);
    route(challenges);
    assert.deepEqual(ids(challenges), before);
});
