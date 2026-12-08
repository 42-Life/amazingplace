// DISTANCE
// Straight-line distance between two points on the map, in meters (haversine formula).

type Point = {latitude: number, longitude: number}

const EARTH_RADIUS_M = 6371000;
const toRadians = (degrees: number) => degrees * Math.PI / 180;

// HAVERSINE FORMULA
// The Earth is (nearly) a sphere, so the distance between two points is an arc, not a straight
// line through a flat map. Working in radians:
//   h = sin²(Δlat/2) + cos(lat1)·cos(lat2)·sin²(Δlon/2)
//       how far apart the points are, as a value from 0 (same place) to 1 (opposite sides).
//       The cos terms shrink the longitude difference away from the equator, where lines of
//       longitude bunch together.
//   distance = 2·R·asin(√h)
//       turns that back into the angle between the points, times the Earth's radius.
// Treating the Earth as a perfect sphere is accurate to well under 1%, far finer than a
// phone's GPS, which is plenty for checking whether someone is inside a challenge's circle.
export function distanceInMeters(a: Point, b: Point): number {
    const dLat = toRadians(b.latitude - a.latitude);
    const dLon = toRadians(b.longitude - a.longitude);
    const h = Math.sin(dLat / 2) ** 2
        + Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}
