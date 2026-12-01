// CHALLENGE TAGS
// The fixed list of categories a challenge can be filed under, and the helpers for reading them.
//
// This list is the single source of truth. The picker, the coloured pills and the filters all
// read from it, so adding a category here is enough to make it appear everywhere.
// Each tag's colours live in theme.ts and are spread in below, so styling stays in one place.

// KEY IMPORTS
import {ChallengeTagDefinition, ChallengeTagId} from "@/constants/types";
import {theme} from "@/constants/theme";

// THE TAGS
// `icon` is an Ionicons name; `label` is what the user sees.
export const CHALLENGE_TAGS: readonly ChallengeTagDefinition[] = [
    {
        id: 'pranks_humor',
        label: 'Pranks & Humor',
        icon: 'happy-outline',
        ...theme.colors.challengeTags.pranksHumor,
    },
    {
        id: 'dares_skits',
        label: 'Dares & Skits',
        icon: 'ticket-outline',
        ...theme.colors.challengeTags.daresSkits,
    },
    {
        id: 'everyday_life',
        label: 'Everyday Life',
        icon: 'cafe-outline',
        ...theme.colors.challengeTags.everydayLife,
    },
    {
        id: 'nature_scenery',
        label: 'Nature & Scenery',
        icon: 'leaf-outline',
        ...theme.colors.challengeTags.natureScenery,
    },
    {
        id: 'art_music',
        label: 'Art & Music',
        icon: 'color-palette-outline',
        ...theme.colors.challengeTags.artMusic,
    },
    {
        id: 'sports_fitness',
        label: 'Sports & Fitness',
        icon: 'walk-outline',
        ...theme.colors.challengeTags.sportsFitness,
    },
    {
        id: 'photography',
        label: 'Photography',
        icon: 'camera-outline',
        ...theme.colors.challengeTags.photography,
    },
    {
        id: 'food_drink',
        label: 'Food & Drink',
        icon: 'restaurant-outline',
        ...theme.colors.challengeTags.foodDrink,
    },
    {
        id: 'animals_pets',
        label: 'Animals & Pets',
        icon: 'paw-outline',
        ...theme.colors.challengeTags.animalsPets,
    },
    {
        id: 'scavenger_hunt',
        label: 'Scavenger Hunt',
        icon: 'compass-outline',
        ...theme.colors.challengeTags.scavengerHunt,
    },
    {
        id: 'community_kindness',
        label: 'Community & Kindness',
        icon: 'heart-outline',
        ...theme.colors.challengeTags.communityKindness,
    },
    {
        id: 'other',
        label: 'Other',
        icon: 'ellipsis-horizontal-circle-outline',
        ...theme.colors.challengeTags.other,
    },
] as const;

// Just the ids, for quick checking
export const CHALLENGE_TAG_IDS = CHALLENGE_TAGS.map((tag) => tag.id) as ChallengeTagId[];

// IS THIS A REAL TAG?
// Checks a value against the list above. Written as a type guard (`value is ChallengeTagId`),
// which tells TypeScript that anything passing this check is safe to treat as a tag id.
export function isChallengeTagId(value: unknown): value is ChallengeTagId {
    return typeof value === 'string' && CHALLENGE_TAG_IDS.includes(value as ChallengeTagId);
}

// CLEAN UP A LIST OF TAGS
// Tags arrive from the database as plain JSON, so they can't be trusted as-is.
// STEP 1: anything that isn't a list becomes an empty one
// STEP 2: drop values that aren't real tag ids (e.g. a category that was renamed)
// STEP 3: `new Set` removes duplicates, and slice caps it at the 3 tags a challenge may have
export function normalizeChallengeTags(tags: unknown): ChallengeTagId[] {
    if (!Array.isArray(tags)) return [];
    return [...new Set(tags.filter(isChallengeTagId))].slice(0, 3);
}

// LOOK UP ONE TAG
// Returns the full definition (label, icon, colours), or undefined if the id is unknown.
export function getChallengeTag(id: string) {
    return CHALLENGE_TAGS.find((tag) => tag.id === id);
}