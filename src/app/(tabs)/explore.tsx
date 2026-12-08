// EXPLORE SCREEN
// Map and list of challenge locations. Tap a pin to see the challenge's details, swipe those to see nearby ones,
// or long-press anywhere to create a new challenge on that spot.
// Challenges can be filtered by phase, submission and voting dates, photo/video, and distance from the user.

// KEY IMPORTS
import TextInput from '@/components/KeyboardTextInput';
// React/Expo
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { LocationAccuracy } from 'expo-location';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import MapView, { Marker, type LatLng, type LongPressEvent, type Region } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Internal Imports
import CreateChallengeForm from '@/components/CreateChallengeForm';
import ChallengeCardPager from '@/components/explore/ChallengeCardPager';
import ChallengeFilterModal from '@/components/explore/ChallengeFilterModal';
import ChallengeList from '@/components/explore/ChallengeList';
import { challengeMapMarkersStyles, challengeListStyles as styles } from "@/constants/styles";
import { theme } from "@/constants/theme";
import { ChallengeLocation, ChallengeSort } from "@/constants/types";
import { fetchChallenges } from "@/lib/challenges";
// Search stays in filter.ts; the combined filters (date + photo/video + distance) live in challenge-filters.ts
import { searchChallengesByName } from '@/lib/filter';
import { applyChallengeFilters, countActiveFilters, NO_FILTERS, type ChallengeFilters } from '@/lib/challenge-filters';
import { getChallengeDate, getChallengePhase } from '@/utils/challenge-dates';
import { buildChallengeRoute } from '@/utils/challenge-route';
import { distanceInMeters } from '@/utils/distance';
import {
    ActivityIndicator,
    Keyboard,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View
} from "react-native";

// Challenge Sort Imports
import { sortChallenges } from '@/lib/challenge-sort';
import { getPhaseSectionTitle, groupByPhase } from '@/lib/challenge-sections';

// CONSTANTS FOR MAP
// Initial Location: BU College of Arts and Sciences
const FALLBACK_LOCATION: Region = {
    latitude: 42.350294,
    longitude: -71.105765,
    latitudeDelta: 0.15,
    longitudeDelta: 0.15,
}

// Zoom level when we start on the user's location. The smaller the value, the more zoomed in. Can play around with this.
const USER_LOCATION_DELTA = 0.05

// How far above the middle of the map a swiped-to pin sits, as a share of the map's height
const CARD_PIN_OFFSET = 0.25

// MAIN FUNCTION
export default function ExploreScreen() {
    const {colors} = theme;
    const insets = useSafeAreaInsets();   // status bar height; floating controls sit below it while the map runs behind it
    const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
    const [reloadCount, setReloadCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchDraft, setSearchDraft] = useState('');
    const [filtersVisible, setFiltersVisible] = useState(false);
    const [sort, setSort] = useState<ChallengeSort | null>(null); // null means no sorting has been applied

    // FILTER STATE
    // STEP 1: the current filter settings (dates, photo/video, distance)
    const [filters, setFilters] = useState<ChallengeFilters>(NO_FILTERS);
    // STEP 2: a ref copy, so async code like loadChallenges always sees the latest filters
    const activeFilters = useRef(filters);
    // STEP 3: how many filters are on, for the filter button's label and the "no matches" message
    const activeFilterCount = countActiveFilters(filters);
    const hasActiveFilters = activeFilterCount > 0;
    // STEP 4: the user's live position (declared up here because the filters need it)
    const [userCoordinate, setUserCoordinate] = useState<LatLng | null>(null);   // null until the first update
    // STEP 5: ref copy of the position, for the same async reason as step 2
    const userCoordinateRef = useRef<LatLng | null>(null);
    useEffect(() => {userCoordinateRef.current = userCoordinate;}, [userCoordinate]);

    const mapRef = useRef<MapView>(null);   // lets code move the map (animateToRegion) instead of only the user

    // CACHE OF THE UNSEARCHED LIST
    //   The full list of challenges, kept after the first load so clearing a search can show it
    //   again instantly instead of fetching it a second time. It's stamped with the day it was
    //   loaded, because fetchChallenges only returns challenges whose voting hasn't ended: after
    //   midnight some of them may have closed, so a cache from yesterday is thrown away.
    //   Refs rather than state because changing them should never redraw the screen by itself.
    const defaultChallenges = useRef<ChallengeLocation[] | null>(null);
    const defaultChallengesDate = useRef<string | null>(null);

    // STALE RESPONSE GUARD
    //   Bumped every time a new search, refresh or clear starts. Each load remembers the number it
    //   started with and throws its result away if the number has moved on since. Without this, a
    //   slow first search could finish after a fast second one and overwrite the newer results.
    const searchVersion = useRef(0);

    // Where the map was last left, so switching to the list and back doesn't reset the view
    const [lastMapRegion, setLastMapRegion] = useState<Region | null>(null);

    // Location useStates
    const [selectedLocation, setSelectedLocation] = useState<ChallengeLocation | null>(null);
    const [locations, setLocations] = useState<ChallengeLocation[]>([]);   // every loaded challenge (or search result), before filters
    // STEP 6: the challenges actually shown, recalculated whenever the list, filters or user position change
    const visibleLocations = useMemo(
        () => applyChallengeFilters(locations, filters, userCoordinate),
        [locations, filters, userCoordinate],
    );
    // Visible locations, sorted and then split into the submission and voting sections. Used only on list view, not map.
    const sectionedLocations = useMemo(
        () => groupByPhase(sortChallenges(visibleLocations, sort)),
        [visibleLocations, sort],
    );
    // SWIPING ORDER for the map's cards: a fixed line through every loaded challenge, with nearby ones side by side.
    //   Built from the unfiltered list, then thinned to what's visible, so filtering (or walking around with
    //   a distance filter on) only skips challenges and never reorders them.
    const challengeRoute = useMemo(() => buildChallengeRoute(locations, distanceInMeters), [locations]);
    const visibleRoute = useMemo(() => {
        const visibleIds = new Set(visibleLocations.map((location) => location.id));
        return challengeRoute.filter((location) => visibleIds.has(location.id));
    }, [challengeRoute, visibleLocations]);
    const [initialRegion, setInitialRegion] = useState<Region | null>(null);   // null until we know where to start the map
    const [hasLocationPermission, setHasLocationPermission] = useState(false); // controls the blue "you are here" dot

    // Loading useStates:
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Draft challenge: set by long-pressing the map, cleared once saved or cancelled.
    //   While set, the create-challenge form is open with this spot already chosen.
    const [draftCoordinate, setDraftCoordinate] = useState<LatLng | null>(null);

    // FOCUS A CHALLENGE: select it and fly the map in close to its pin (or just clear the selection).
    //   useCallback keeps this the same function between renders, because the load effect below
    //   lists it as a dependency and would otherwise re-run (and re-fetch) on every render.
    const focusChallenge = useCallback((challenge: ChallengeLocation | null) => {
        setSelectedLocation(challenge);
        if (!challenge) return;
        const region: Region = {
            latitude: Number(challenge.latitude),
            longitude: Number(challenge.longitude),
            latitudeDelta: 0.005,
            longitudeDelta: 0.005,
        };
        setLastMapRegion(region);
        mapRef.current?.animateToRegion(region, 400);
    }, []);

    // APPLY FILTERS: runs when "Apply filters" (or "Reset filters") is pressed in the modal
    const applyFilters = (next: ChallengeFilters) => {
        // STEP 1: remember the new filters (state for the screen, ref for async code)
        activeFilters.current = next;
        setFilters(next);
        // STEP 2: close the modal and any half-made challenge
        setFiltersVisible(false);
        setDraftCoordinate(null);
        // STEP 3: jump the map to the first match, or clear the selection if nothing matches
        const matches = applyChallengeFilters(locations, next, userCoordinate);
        focusChallenge(matches[0] ?? null);
    };

    // useEffect to pick location
    useEffect(() => {
        let isMounted = true;

        async function chooseInitialRegion() {
            let region = FALLBACK_LOCATION; // starts here if all below fails

            try {
                // STEP 1: Ask user for location permission (or check if already provided)
                const {status} = await Location.requestForegroundPermissionsAsync()

                if (status === 'granted') {
                    if (isMounted) setHasLocationPermission(true);

                    // STEP 2: Check for cached location; otherwise get location for GPS
                    const position =
                        /*
                        * Checks if a position has been cached in the last 5 mins. If yes, we get this near-instantly.
                        * Adjust if needed (eg: if this causes issue for walking/moving user)
                        * If last location was cached > 5mins ago, this returns null, and then executes the next line
                        * Which gets the present location (slower)
                        * */
                        (await Location.getLastKnownPositionAsync({maxAge: 5*60*1000}))
                        ??
                        (await Location.getCurrentPositionAsync({accuracy: LocationAccuracy.Balanced})); // accuracy to 100m. Use High for 10m accuracy

                    // STEP 2b: save the position so distance filtering works straight away
                    if (isMounted) setUserCoordinate(position.coords);

                    // STEP 3: Define area for the map to start on, now centered on the user's location
                    region = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        latitudeDelta: USER_LOCATION_DELTA,
                        longitudeDelta: USER_LOCATION_DELTA,
                    };
                }
            } catch (err) {
                // The permission request or the GPS read failed. The map still opens, on the fallback spot.
                console.error("Could not get user location: ", err);
            }
            // STEP 4: Set the intial location to the region assigned
            if (isMounted) setInitialRegion(region);
        }
        chooseInitialRegion()
            .catch(err => console.error("Location choice error:", err));

        return () => {isMounted = false;};
    }, []);

    // useEffect to display the user's live location once they have granted permission
    // Re-runs only when permission changes
    // TODO: use this functionality to implement geofencing: ie obscure information depending on user proximity to challenges
    useEffect(() => {
        // Step 1: Check for permissions. Return if it hasn't been granted
        if (!hasLocationPermission) return

        // Step 2: set mounted flag (true) and initialise location subscripttion to null
        let isMounted = true;
        let subscription: Location.LocationSubscription | null = null;

        // Step 3: Watch for location
        async function startWatching() {
            try {
                const sub = await Location.watchPositionAsync(
                    {
                        accuracy: LocationAccuracy.High,    // 10m accuracy. High so we can accurately follor the usr
                                                            // Change to balanced if it causes the app to run slow
                        distanceInterval: 5,                // Updates only if user moved 5 metres or more
                        timeInterval: 2500,                 // and updates at most every 2.5 seconds
                    },
                    (position) => {
                        setUserCoordinate(position.coords);
                    }
                );

                if (isMounted) {
                    subscription = sub; // update subscription with new location info
                } else {
                    sub.remove();       // deleted new location info otherwise
                }
            } catch (err) {
                console.error("Could not watch user's location: ", err);
            }
        }

        // async Run function
        startWatching();

        // Cleanup step. Ensures GPS doesn't stay running
        return () => {
            isMounted = false;
            subscription?.remove();
        }
        // Re-run when permission changes. With [] this never started, because permission is false on first render.
    }, [hasLocationPermission]);

    // Load Challenge Pins from Supabase for Markers
    useEffect(() => {
        let isMounted = true;
        const version = searchVersion.current;

        async function loadChallenges() {
            try {
                // Step 1: loading state initiated
                setIsLoading(true);
                setErrorMessage(null);

                // Step 2: get challenges
                //   2a. Forget a cached list from an earlier day (see CACHE OF THE UNSEARCHED LIST above)
                const today = getChallengeDate();
                if (defaultChallengesDate.current !== today) defaultChallenges.current = null;
                //   2b. A search always asks the database. No search uses the cached list if there
                //       is one, and only fetches when there isn't.
                const challenges = searchQuery
                    ? await searchChallengesByName(searchQuery)
                    : defaultChallenges.current ?? await fetchChallenges();
                // Step 3: set challenges
                //   Drop the result if the screen has closed, or if a newer search/refresh started
                //   while this one was waiting (see STALE RESPONSE GUARD above)
                if (!isMounted || version !== searchVersion.current) return;
                //   Only the unsearched list is worth caching; search results change with the query
                if (!searchQuery) {
                    defaultChallenges.current = challenges;
                    defaultChallengesDate.current = today;
                }
                setLocations(challenges);

                // Step 3b: after loading, focus the first match under the current filters (search only)
                const matches = applyChallengeFilters(challenges, activeFilters.current, userCoordinateRef.current);
                if (searchQuery) focusChallenge(matches[0] ?? null);
            }
            catch (err) {
                // Log the details for developers, and show users a short message with a retry
                console.error("Could not load challenges from Supabase:", err);
                if (isMounted && version === searchVersion.current) setErrorMessage("Could not load challenges. Please try again.");
            } finally {
                if (isMounted && version === searchVersion.current) setIsLoading(false);
            }
        }

        // Step 4: Load the challenges & unmount
        loadChallenges();
        return () => { isMounted = false; };        // no longer mounted

    }, [reloadCount, searchQuery, focusChallenge]);

    // REFRESH BUTTON (and the list's "Try again")
    //   Empties the cache so the next load really goes to the database, bumps the version so any
    //   load still in flight is ignored, then bumps reloadCount, which is what re-runs the load effect.
    const refreshChallenges = () => {
        Keyboard.dismiss();
        defaultChallenges.current = null;
        searchVersion.current += 1;
        setSelectedLocation(null);
        setErrorMessage(null);
        setIsLoading(true);
        setReloadCount((count) => count + 1);
    };

    // SEARCH SUBMITTED (the keyboard's search key)
    //   Setting searchQuery re-runs the load effect, which asks the database for matches.
    //   reloadCount is bumped too, so searching the same text twice still runs a fresh search.
    const submitSearch = (text: string) => {
        searchVersion.current += 1;
        Keyboard.dismiss();
        setSearchQuery(text.trim());
        setReloadCount((count) => count + 1);
        setIsLoading(true);
        setSelectedLocation(null);
        setDraftCoordinate(null);
    };

    // CLEAR SEARCH: back to every challenge, keeping any filters that are on
    //   If today's full list is cached it's shown straight away with no spinner; otherwise
    //   clearing searchQuery re-runs the load effect, which fetches it. The map flies back to
    //   where it started.
    const clearSearchResults = () => {
        searchVersion.current += 1;
        Keyboard.dismiss();
        setSearchDraft('');
        setSearchQuery('');
        setSelectedLocation(null);
        setDraftCoordinate(null);
        setErrorMessage(null);
        if (defaultChallengesDate.current !== getChallengeDate()) defaultChallenges.current = null;
        if (defaultChallenges.current) {
            setLocations(defaultChallenges.current);
            setIsLoading(false);
        } else {
            setIsLoading(true);
        }
        setLastMapRegion(initialRegion);
        if (initialRegion) mapRef.current?.animateToRegion(initialRegion, 400);
    };

    // TAP A PIN: select that challenge, which shows its card at the bottom of the map
    const handleMarkerPress = (location: ChallengeLocation) => {
        setSelectedLocation(location);
    }

    // SWIPE THE CARD: select the next challenge along and slide the map over to its pin, keeping the zoom
    const handleCardSwipe = (location: ChallengeLocation) => {
        setSelectedLocation(location);
        const region = lastMapRegion ?? initialRegion;
        if (!region) return;
        // Center a little south of the pin, so the pin sits above the card instead of behind it
        const center = {
            latitude: location.latitude - region.latitudeDelta * CARD_PIN_OFFSET,
            longitude: location.longitude,
        };
        // Saved by hand because the map doesn't always report moves made by code
        setLastMapRegion({...region, ...center});
        mapRef.current?.animateCamera({center}, {duration: 400});
    }

    // LONG PRESS HANDLER: start a new challenge wherever the user held down
    const handleLongPress = (event: LongPressEvent) => {
        setSelectedLocation(null);          // hide any open challenge card so the popups can't overlap
        setDraftCoordinate(event.nativeEvent.coordinate);
    }

    // Closes the form and removes the dropped pin
    const cancelDraft = () => setDraftCoordinate(null);

    // KEY HANDLER: NEW CHALLENGE SAVED
    // The form saves the challenge and shows the confirmation; here we just put it on the map
    const handleChallengeCreated = (created: ChallengeLocation) => {
        if (!draftCoordinate) return;

        // Add the pin to the map straight away, so it shows without a reload
        //   Keep the coordinate we pressed: the markers need real numbers, and fetchChallenges
        //   is the only thing that coerces what the database sends back
        const newChallenge = {...created, ...draftCoordinate};
        setLocations((current) => [...current, newChallenge]);
        if (defaultChallenges.current) {
            defaultChallenges.current = [...defaultChallenges.current, newChallenge]
                .sort((a, b) => a.title.localeCompare(b.title));
        }
        setDraftCoordinate(null);
    }

    // MAP PINS: one dot per challenge, teal while it's in voting and orange otherwise. The selected one is darker and bigger
    //   SetMarkers and DisplayChallengeInfoCard below are called as plain functions ({SetMarkers(...)}),
    //   not rendered as components (<SetMarkers />). Because they're defined inside ExploreScreen, each
    //   render makes brand-new functions; used as components, React would treat every one as a
    //   different component type and rebuild all the markers from scratch on every redraw.
    //   tracksViewChanges keeps each marker redrawing its custom view, so the colour updates when
    //   the selection changes (at some cost in speed with many pins).
    //   stopPropagation stops the tap also reaching the map's onPress, which would deselect it again.
    function SetMarkers(locations:ChallengeLocation[], selectedLocation:ChallengeLocation|null) {
        return (locations.map((location:ChallengeLocation) =>
            {
                const isLocationSelected = selectedLocation?.id === location.id;
                const isVoting = getChallengePhase(location) === 'voting';
                const pinColor = isVoting
                    ? (isLocationSelected ? colors.challengeMarkerVotingSelected : colors.challengeMarkerVoting)
                    : (isLocationSelected ? colors.active : colors.challengeMarker);

                return(
                    <Marker
                        key={location.id}
                        coordinate={{latitude: location.latitude, longitude: location.longitude}}
                        anchor={{x: 0.5, y:0.5}}
                        tracksViewChanges
                        onPress={(e) => {
                            e.stopPropagation();
                            handleMarkerPress(location);
                        }}
                    >
                        <View
                            collapsable={false}
                            accessibilityLabel={location.title}   // without this the map is unusable with a screen reader
                            style={[
                                challengeMapMarkersStyles.dot,
                                {backgroundColor: pinColor},
                                isLocationSelected && challengeMapMarkersStyles.dotSelected
                            ]}
                        />
                    </Marker>
                );
            })
        )
    }

    // CHALLENGE CARD: the selected challenge's details, which swipe to the challenges nearby
    function DisplayChallengeInfoCard() {
        // Hidden while a new challenge is being written, so the two popups can't overlap
        if (!selectedLocation || draftCoordinate) return null;

        // The open challenge can drop out of the visible ones (e.g. walking away with a distance filter on).
        //   Its card stays up, with nothing to swipe to.
        const isOnRoute = visibleRoute.some((location) => location.id === selectedLocation.id);

        return(
            <ChallengeCardPager
                challenges={isOnRoute ? visibleRoute : [selectedLocation]}
                selectedId={selectedLocation.id}
                onSelect={handleCardSwipe}
            />
        )
    }

    // SCREEN LAYOUT
    return(
        <SafeAreaView style={styles.fill} edges={['left', 'right']}>
            <View style={styles.fill}>
                {/* STEP 1: list view, using the combined "any filter on" flag for its empty message */}
                {viewMode === 'list' && (
                    <ChallengeList
                        challenges={sectionedLocations}   // filtered, sorted, then split by phase (sorting only applies to the list)
                        getSectionTitle={getPhaseSectionTitle}
                        hasDateFilter={hasActiveFilters}       // despite the name, true when ANY filter is on: it picks the "no matches" wording
                        searchQuery={searchQuery}
                        isLoading={isLoading}
                        errorMessage={errorMessage}
                        onRetry={refreshChallenges}
                        sort={sort}
                        onSortChange={setSort}
                    />
                )}
                {/* STEP 2: map view */}
                {viewMode === 'map' && <GestureHandlerRootView style={styles.fill}>
                    {initialRegion ? (
                        <MapView
                            ref={mapRef}
                            style={StyleSheet.absoluteFill} // ensures MapView fills the full area of its parent container
                            initialRegion={lastMapRegion ?? initialRegion}
                            onRegionChangeComplete={setLastMapRegion}
                            mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'} // mutedStandard is IOS only; softer colours
                            onPress={() => {Keyboard.dismiss(); setSelectedLocation(null);}}
                            onLongPress={handleLongPress}
                            // Used to show the location of the user
                            showsUserLocation={hasLocationPermission}
                            showsMyLocationButton={hasLocationPermission}
                            mapPadding={{top: insets.top + 80, right: 0, bottom: 0, left: 0}}
                        >
                            {/* 2a: Show all location markers that pass the filters */}
                            {SetMarkers(visibleLocations, selectedLocation)}

                            {/* 2b: Pin dropped where the user long-pressed, until they save or cancel */}
                            {draftCoordinate && (
                                <Marker coordinate={draftCoordinate} anchor={{x: 0.5, y: 1}} tracksViewChanges>
                                    <View collapsable={false} accessibilityLabel="New challenge location">
                                        <Ionicons name="location" size={40} color={colors.active} />
                                    </View>
                                </Marker>
                            )}
                        </MapView>
                    ) : <ActivityIndicator style={styles.centered} color={colors.active} />}
                    {
                        DisplayChallengeInfoCard() // Displays Challenge information conditionally, ie if a location has been selected
                    }
                </GestureHandlerRootView>}

                {/* STEP 3: floating search bar */}
                <View style={[styles.searchBar, {top: insets.top + 16}]}>
                    <Ionicons name="search-outline" size={22} color={colors.inactive} />
                    <TextInput
                        style={styles.searchInput}
                        accessibilityLabel="Search"
                        placeholder="Search"
                        placeholderTextColor={colors.inactive}
                        value={searchDraft}
                        onChangeText={setSearchDraft}
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="search"
                        onSubmitEditing={(event) => submitSearch(event.nativeEvent.text)}
                        underlineColorAndroid="transparent"
                    />
                    {searchDraft.length > 0 && (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Clear search"
                            onPress={() => setSearchDraft('')}
                            style={styles.clearSearch}
                        >
                            <Ionicons name="close-circle" size={20} color={colors.inactive} />
                        </Pressable>
                    )}
                </View>

                {/* STEP 4: filter button, with the number of active filters in its label */}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={hasActiveFilters ? `Filters, ${activeFilterCount} applied` : 'Filters'}
                    accessibilityState={{expanded: filtersVisible}}
                    onPress={() => {Keyboard.dismiss(); setFiltersVisible(true);}}
                    style={({pressed}) => [styles.toggleButton, {top: insets.top + 16}, styles.filterButton, hasActiveFilters && styles.filterActive, pressed && styles.pressed]}
                >
                    <Ionicons name={hasActiveFilters ? 'funnel' : 'funnel-outline'} size={24} color={hasActiveFilters ? colors.background : colors.text} />
                </Pressable>

                {/* STEP 5: refresh button */}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Refresh challenges"
                    accessibilityState={{disabled: isLoading, busy: isLoading}}
                    disabled={isLoading}
                    onPress={refreshChallenges}
                    style={({pressed}) => [styles.toggleButton, styles.refreshButton, {top: insets.top + 16}, pressed && styles.pressed]}
                >
                    {isLoading
                        ? <ActivityIndicator color={colors.text} accessibilityLabel="Refreshing challenges" />
                        : <Ionicons name="refresh-outline" size={24} color={colors.text} />}
                </Pressable>

                {/* STEP 6: map/list toggle button */}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={viewMode === 'map' ? 'Switch to list view' : 'Switch to map view'}
                    onPress={() => {Keyboard.dismiss(); setViewMode((current) => current === 'map' ? 'list' : 'map');}}
                    style={({pressed}) => [styles.toggleButton, {top: insets.top + 16}, pressed && styles.pressed]}
                >
                    <Ionicons
                        name={viewMode === 'map' ? 'list-outline' : 'map-outline'}
                        size={24}
                        color={colors.text}
                    />
                </Pressable>

                {/* STEP 7: "Clear search" button, only while a search is active */}
                {searchQuery.length > 0 && (
                    <View pointerEvents="box-none" style={[styles.clearResultsRow, {top: insets.top + 80}]}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={hasActiveFilters ? 'Clear search and keep filters' : 'Clear search and show all challenges'}
                            onPress={clearSearchResults}
                            style={({pressed}) => [styles.clearResultsButton, pressed && styles.pressed]}
                        >
                            <Text style={styles.clearResultsText}>Clear search</Text>
                        </Pressable>
                    </View>
                )}
            </View>

            {/* STEP 8: CREATE CHALLENGE FORM: opened by a long press, with that spot already chosen */}
            {draftCoordinate && (
                <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={cancelDraft}>
                    <CreateChallengeForm
                        fixedCoordinate={draftCoordinate}
                        onCreated={handleChallengeCreated}
                        onCancel={cancelDraft}
                    />
                </Modal>
            )}

            {/* STEP 9: FILTER MODAL: told whether distance filtering is possible (needs the user's location) */}
            {filtersVisible && (
                <ChallengeFilterModal
                    filters={filters}
                    canFilterByDistance={userCoordinate !== null}
                    onApply={applyFilters}
                    onClose={() => setFiltersVisible(false)}
                />
            )}
        </SafeAreaView>
    )
}