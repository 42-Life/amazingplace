// CHALLENGE ROUTE
// Puts challenges in one fixed line, with nearby ones next to each other, so swiping the map's
// card left or right moves to a challenge close by (see ChallengeCardPager).
// No imports, so the tests can load this file directly. The distance function is passed in instead.
//
// WHY NOT JUST "SWIPE TO THE NEAREST ONE"?
//   Two challenges are often each other's nearest, so swiping would bounce A -> B -> A -> B forever.
//   Here every challenge appears exactly once in a line with two ends, so a cycle is impossible.
//
// WHY IS IT STABLE?
//   The order depends only on the challenges' ids and coordinates. It doesn't matter what order they
//   were loaded in, where the user is or which pin they tapped: the same challenges always give the
//   same line.

type Stop = {id: string; latitude: number; longitude: number};

// Ignore improvements under a millimeter: they're rounding noise, and chasing them could loop forever
const MIN_IMPROVEMENT_M = 0.001;

// West to east. Two in the exact same spot go by id, so there's never a tie.
//   Plain < rather than localeCompare, which can differ between phones' languages.
function compareStops(a: Stop, b: Stop): number {
    if (a.longitude !== b.longitude) return a.longitude - b.longitude;
    if (a.latitude !== b.latitude) return a.latitude - b.latitude;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

// MAIN FUNCTION
// Returns a new list; the one passed in isn't changed.
export function buildChallengeRoute<T extends Stop>(
    challenges: readonly T[],
    distanceBetween: (a: Stop, b: Stop) => number,
): T[] {
    // STEP 1: Start from the same order every time, whatever order the challenges arrived in.
    //   From here on, challenges are referred to by their position in this list.
    const stops = [...challenges].sort(compareStops);
    const count = stops.length;
    if (count <= 2) return stops;

    // STEP 2: Measure every pair once, since the steps below compare the same distances many times
    const distances = stops.map((a) => stops.map((b) => distanceBetween(a, b)));

    // STEP 3: First draft. Begin at the westernmost challenge and keep walking to the nearest one
    //   not visited yet. Strictly closer (<), so a tie always goes to the earlier one in the list.
    const route = [0];
    const unvisited = new Set(stops.keys());
    unvisited.delete(0);
    while (unvisited.size > 0) {
        const here = route[route.length - 1];
        let nearest = -1;
        for (const candidate of unvisited) {
            if (nearest === -1 || distances[here][candidate] < distances[here][nearest]) nearest = candidate;
        }
        route.push(nearest);
        unvisited.delete(nearest);
    }

    // STEP 4: Fix the draft's long jumps. Always walking to the nearest one skips some challenges,
    //   then has to jump back across the map for them. So try flipping each stretch of the route
    //   end to end, and keep the flip whenever it makes the whole route shorter. Stop once none helps.
    //   (This is the "2-opt" method.) Only the two joins at the ends of the stretch change length;
    //   a stretch that touches the end of the route has no join on that side, which counts as 0.
    let improved = true;
    while (improved) {
        improved = false;
        for (let start = 0; start < count - 1; start++) {
            for (let end = start + 1; end < count; end++) {
                const first = route[start];
                const last = route[end];
                let saved = 0;
                if (start > 0) {
                    const before = route[start - 1];
                    saved += distances[before][first] - distances[before][last];
                }
                if (end < count - 1) {
                    const after = route[end + 1];
                    saved += distances[last][after] - distances[first][after];
                }
                if (saved > MIN_IMPROVEMENT_M) {
                    route.splice(start, end - start + 1, ...route.slice(start, end + 1).reverse());
                    improved = true;
                }
            }
        }
    }

    // STEP 5: Run the line from its western end, so swiping forward generally heads east
    if (route[0] > route[count - 1]) route.reverse();

    return route.map((index) => stops[index]);
}
