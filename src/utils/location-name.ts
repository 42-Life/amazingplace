// LOCATION NICKNAMES
// What a creator calls the spot they picked, e.g. "The BU Beach". Optional: a challenge with
// no nickname is shown by its coordinates instead.
// No imports here, so the tests can load this file directly (see tests/location-name.test.cjs).

// Mirrors the challenges_location_name_check constraint in the database.
export const MAX_LOCATION_NAME_LENGTH = 60;


// NORMALIZE A NICKNAME
// Turns what was typed into what the database should store: the trimmed name, or null for a
// blank field. Returns the reason instead when it's too long.
//
// Why null rather than '': both would mean "no nickname", and letting both reach the database
// would leave every screen checking for two things. The database rejects '' outright, so this
// is where the one stays the one.
export function normalizeLocationName(value: string | null | undefined): {name: string | null} | {error: string} {
    const trimmed = (value ?? '').trim();
    if (!trimmed) return {name: null};
    if (trimmed.length > MAX_LOCATION_NAME_LENGTH) {
        return {error: `A location nickname can't be longer than ${MAX_LOCATION_NAME_LENGTH} characters.`};
    }
    return {name: trimmed};
}
