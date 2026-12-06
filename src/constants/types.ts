// Necessary import for Icons
import { Ionicons } from '@expo/vector-icons'
import type { ComponentProps } from 'react'
import type { StyleProp, ViewStyle, TextStyle} from "react-native";

// wrapper for Icon type
type IconName = ComponentProps<typeof Ionicons>['name']

// Type for Bottom tab with icons for each section of the app
type TabConfig =  {
    name: string;           // needs to match EXACTLY with filename in src/app/(tabs)
    title: string;
    icon: IconName;         // Icon shown when unselected
    iconFocused: IconName;  // Icon shown when selected (ie we are on this page)
}

// These are the icons used for the bottom menu bar for the different app sections.
// If adding or removing a main section for the app, use this
export const TABS: TabConfig[] = [
    {name: 'explore', title: 'Explore', icon: 'map-outline', iconFocused: 'map'},               // Map/Explore section
    {name: 'joined', title: 'Joined', icon: 'trophy-outline', iconFocused: 'trophy'},           // Challenges the user has entered
    {name: 'challenges', title: 'Create', icon: 'add-circle-outline', iconFocused: 'add-circle'}, // Create and manage challenges
    {name: 'account', title: 'Account', icon: 'person-outline', iconFocused: 'person'},         // Account/Settings section
]

// What a challenge asks people to capture. Set when the challenge is created and can't change after.
export type MediaType = 'photo' | 'video'

// One challenge pin: where it is and what people are asked to photograph or film
export type ChallengeLocation = {
    id: string
    title: string
    description: string
    latitude: number
    longitude: number
    // TODO: Add created_at property and link it to Supabase. Allows for sort by newest/oldest (created)
    start_at: string
    end_at: string          // last day of the entry period, YYYY-MM-DD
    voting_end_at: string   // last day of the voting period, YYYY-MM-DD (voting starts the day after end_at)
    radius_m: number        // photos and videos must be taken within this many meters of the pin
    media_type: MediaType   // whether entries are photos or videos
    tags: ChallengeTagId[]
    price_cents: number     // entry fee in cents (0 = free). Stored in cents so no rounding can lose a penny
    preview_path: string | null   // optional preview photo, as its path in the "challenge-previews" bucket (null = none)
    location_name: string | null  // what the creator calls the spot, e.g. "The BU Beach" (null = show coordinates instead)
}

// Where a photo or video was taken
export type PhotoLocation = {
    latitude: number
    longitude: number
}

// for buttons used in photo screen
export type PhotoButtonProps = {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;                          // accessibility label
    onPress: () => void;
    corner?: 'left' | 'right';
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
};

// for buttons containing text to be used in photo screen
export type TextButtonProps = {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary';
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
};

export type Account = {
    id: string
    username: string
    email: string
}

// One account's vote in a challenge (each account gets one vote per challenge)
export type Vote = {
    id: string
    account_id: string
    submission_id: string
    challenge_id: string
    created_at: string
}

// One comment under a submission, ready to display
export type Comment = {
    id: string
    accountId: string
    submissionId: string
    body: string
    createdAt: string
    editedAt: string | null   // null if the text was never changed
    username: string          // who wrote it
    isOwn: boolean            // written by the signed-in user, so they may edit or delete it
}

// Challenge Tags
export type ChallengeTagId =
    | 'pranks_humor'
    | 'dares_skits'
    | 'everyday_life'
    | 'nature_scenery'
    | 'art_music'
    | 'sports_fitness'
    | 'photography'
    | 'food_drink'
    | 'animals_pets'
    | 'scavenger_hunt'
    | 'community_kindness'
    | 'other';

export type ChallengeTagProps = {
    tags: readonly string[] | null | undefined;
};

export type ChallengeTagDefinition = {
    id: ChallengeTagId;
    label: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    color: string;
    // Option C: very subtle category tint mixed into a neutral grey pill.
    backgroundColor: string;
    // Option A: stronger category-specific tinted background.
    optionABackgroundColor: string;
};

export type ChallengeTagPickerProps = {
    value: ChallengeTagId[];
    onChange: (next: ChallengeTagId[]) => void;
    disabled?: boolean;
};

// Challenge Sort Types
// CHALLENGE SORTING TYPES

// The fields that challenges can be sorted by
export type ChallengeSortField =
    // | 'added'
    // TODO: uncomment added once ChallengeLocation type & Supabase is updated to have a created_at field. Then implement sort by newest/oldest
    | 'ending'
    | 'duration'
    | 'price';

// The selected sorting field and direction
export type ChallengeSort = {
    field: ChallengeSortField;
    direction: 'asc' | 'desc';
};

// An option displayed in the "Sort By..." dropdown
export type ChallengeSortOption = {
    field: ChallengeSortField;
    direction: 'asc' | 'desc';
    fieldLabel: string;
    directionLabel: string;
};

// Expandable Text Types
export type ExpandableTextProps = {
    text: string;
    numberOfLines?: number;         // lines to show before cutting off (default 4)
    style?: StyleProp<TextStyle>;   // extra text styling
};

// Photo Lightbox Types
export type PhotoLightboxProps = {
    uri: string;          // the photo to show
    visible: boolean;     // true while it's open
    onClose: () => void;  // called when the X (or the Android back button) is pressed
};

// Range Slider Types
export type RangeSliderProps = {
    minIndex: number;                                         // the low handle's step number
    maxIndex: number;                                         // the high handle's step number
    stepCount: number;                                        // how many steps there are in total
    onChange: (minIndex: number, maxIndex: number) => void;
    getLabel: (index: number) => string;                      // the text for a step, read out by screen readers
    minThumbLabel: string;                                    // screen-reader name of the low handle
    maxThumbLabel: string;                                    // screen-reader name of the high handle
    disabled?: boolean;
};

// Account types
export type AppNotification = {
    id: string
    type: string                 // 'challenge_won', etc.
    title: string
    body: string
    challengeId: string | null
    createdAt: string
    readAt: string | null        // null = unread
}

export type AccountStats = {
    challengesEntered: number
    challengesWon: number
    moneyWonCents: number    // every prize share this account has been awarded, added up
}

// One prize this account has won. Recorded when voting closes, so the amount can't change
// afterwards even if votes or refunds do. 'pending' until someone actually sends the money.
export type Winning = {
    challengeId: string
    challengeTitle: string
    locationName: string | null
    amountCents: number       // this account's share of the pot
    potCents: number          // the whole pot, every paid entry fee for the challenge
    winnerCount: number       // how many accounts shared it (more than 1 when votes tied)
    status: 'pending' | 'paid'
    awardedAt: string
}