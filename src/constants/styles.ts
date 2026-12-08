// STYLES
// The app's shared styles, one StyleSheet per screen or component (e.g. challengeListStyles,
// accountStyles), all built from the colours and sizes in theme.ts. A few small components keep
// their styles in their own file instead.
// StyleSheet.create checks the styles once and lets React Native pass them around by reference,
// rather than rebuilding style objects on every render.

import { StyleSheet } from "react-native"
import {theme} from "@/constants/theme";

export const screenShellStyles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    container: {
        flex: 1,
        alignItems: "center", justifyContent: "center",
    },
    title: {
        fontSize: 24, fontWeight: '700',
        color: theme.colors.text,
    },
})

const {colors} = theme;

// TODO: Participation tag shouldn't be hard coded, should reference themes
export const challengeListStyles = StyleSheet.create({
    fill: {flex: 1, backgroundColor: colors.background},
    searchBar: {
        position: 'absolute', top: 16, left: 16, right: 196, zIndex: 1,
        height: 48, borderRadius: 24, paddingLeft: 14, paddingRight: 4,
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: colors.background,
        borderWidth: 1, borderColor: colors.tabBarBorder,
        shadowColor: colors.shadow, shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.15, shadowRadius: 4, elevation: 4,
    },
    searchInput: {flex: 1, minWidth: 0, height: '100%', paddingVertical: 0, fontSize: 16, color: colors.text},
    clearSearch: {width: 40, height: 44, alignItems: 'center', justifyContent: 'center'},
    toggleButton: {
        position: 'absolute', top: 16, right: 16, zIndex: 1,
        width: 48, height: 48, borderRadius: 24,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.background,
        borderWidth: 1, borderColor: colors.tabBarBorder,
        shadowColor: colors.shadow, shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.15, shadowRadius: 4, elevation: 4,
    },
    filterButton: {right: 136},
    refreshButton: {right: 76},
    filterActive: {backgroundColor: colors.text, borderColor: colors.text},
    clearResultsRow: {
        position: 'absolute', top: 80, left: 16, right: 16, zIndex: 1,
        alignItems: 'center',
    },
    clearResultsButton: {
        minHeight: 44, paddingHorizontal: 18, borderRadius: 22,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
        backgroundColor: colors.background,
        borderWidth: 1, borderColor: colors.tabBarBorder,
        shadowColor: colors.shadow, shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.15, shadowRadius: 4, elevation: 4,
    },
    clearResultsText: {fontSize: 15, fontWeight: '600', color: colors.text},
    content: {flexGrow: 1, padding: 16, paddingTop: 80, gap: 12},
    centered: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12},
    message: {fontSize: 15, color: colors.inactive, textAlign: 'center'},
    retry: {minHeight: 44, padding: 12},
    retryText: {fontSize: 16, fontWeight: '600', color: colors.text},
    card: {
        padding: 16, borderWidth: 1, borderColor: colors.tabBarBorder, borderRadius: 16,
        flexDirection: 'row', alignItems: 'center', gap: 12,
    },
    cardBody: {flex: 1, gap: 6},
    rowsContent: {gap: 0},
    row: {paddingVertical: 16, flexDirection: 'row'},
    // Title with the row layout's arrow beside it; the title wraps before reaching the arrow
    titleRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
    titleText: {flex: 1},
    sectionTitle: {fontSize: 13, fontWeight: '700', color: colors.inactive, textTransform: 'uppercase', letterSpacing: 0.5, paddingTop: 20},
    cardsSectionTitle: {paddingTop: 8, paddingBottom: 12},   // cards have borders, so the heading needs space below it
    separator: {height: StyleSheet.hairlineWidth, backgroundColor: colors.inactive},
    title: {fontSize: 18, fontWeight: '700', color: colors.text},
    description: {fontSize: 15, lineHeight: 22, color: colors.inactive},
    participationTags: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4},
    participationTag: {fontSize: 12, lineHeight: 18, color: colors.inactive, backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6},
    pressed: {opacity: 0.6},
});

export const challengeFilterStyles = StyleSheet.create({
    backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)'},
    dismissArea: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0},
    safe: {flex: 1},
    container: {flexGrow: 1, justifyContent: 'center', padding: 24},
    sheet: {width: '100%', maxWidth: 420, alignSelf: 'center', padding: 20, borderRadius: 24, backgroundColor: colors.background, gap: 10},
    header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
    title: {flex: 1, fontSize: 22, fontWeight: '700', color: colors.text},
    close: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
    label: {fontSize: 17, fontWeight: '600', color: colors.text},
    fieldLabel: {fontSize: 15, fontWeight: '600', color: colors.text, marginTop: 6},
    hint: {fontSize: 14, lineHeight: 20, color: colors.inactive},
    input: {minHeight: 48, borderWidth: 1, borderColor: colors.tabBarBorder, borderRadius: 12, padding: 12, fontSize: 16, color: colors.text},
    dateField: {gap: 8},
    dateRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
    dateButton: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10},
    dateText: {flex: 1, fontSize: 16, color: colors.text},
    dateDone: {alignSelf: 'flex-end', minHeight: 44, paddingHorizontal: 16, justifyContent: 'center'},

    chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
    chip: {minHeight: 40, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: colors.tabBarBorder},
    chipSelected: {backgroundColor: colors.activePressed, borderColor: colors.activePressed},
    chipDisabled: {opacity: 0.4},
    chipText: {fontSize: 15, fontWeight: '600', color: colors.text},
    chipTextSelected: {color: colors.whiteText},

    radioRow: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 20},
    radio: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6},
    radioText: {fontSize: 15, color: colors.text},

    // switchRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44},
    switchRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        minHeight: 52, paddingHorizontal: 14, borderRadius: 10,
        borderWidth: 1, borderColor: theme.colors.tabBarBorder,
    },
    switchLabel: {flex: 1, fontSize: 15, color: colors.text},
    sliderEnds: {flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8},
    priceSummary: {fontSize: 15, fontWeight: '600', color: colors.text},

    error: {fontSize: 14, color: colors.danger},
    actions: {flexDirection: 'row', gap: 12, marginTop: 12},
    reset: {flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.tabBarBorder},
    resetText: {fontSize: 15, fontWeight: '600', color: colors.text},
    apply: {flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.active},
    applyText: {fontSize: 15, fontWeight: '600', color: colors.whiteText},
});

export const challengeMapMarkersStyles = StyleSheet.create({
    dot: {
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 3,
        borderColor: colors.background,
    },

    dotSelected: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderColor: colors.background,
    },

    card: {
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 16,
        padding: 16,
        borderRadius: 16,
        gap: 6, // space between the card's children
    },
    cardTitle: {fontSize: 18, fontWeight: '700'},
    cardBody: {fontSize: 14},
    // The challenge's preview photo, when it has one. Full card width, above the title.
    cardImage: {
        width: '100%',
        height: 140,
        borderRadius: 12,
        backgroundColor: colors.surfaceMuted,   // fills the frame while the photo loads
    },

    button: {
        marginTop: 8,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
    },
    buttonText: {color: colors.background, fontWeight: '600'},
})

export const photoCaptureStyles = StyleSheet.create({
    fill: {flex: 1, backgroundColor: colors.shadow},
    center: {alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16},
    message: {color: colors.background, fontSize: 16, textAlign: 'center'},

    // Row of three controls along the bottom, evenly spaced.
    controls: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
    },

    // Semi-transparent circle behind small icon buttons so they read on any image.
    roundButton: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: 'rgba(0,0,0,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    shutterRing: {
        width: 76,
        height: 76,
        borderRadius: 38,
        borderWidth: 4,
        borderColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },
    shutterCenter: {width: 58, height: 58, borderRadius: 29, backgroundColor: colors.background},

    previewButtons: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 24,
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    textButton: {paddingVertical: 12, paddingHorizontal: 24, borderRadius: 24},
    secondary: {backgroundColor: 'rgba(0,0,0,0.55)'},
    textButtonLabel: {color: colors.background, fontWeight: '600', fontSize: 16},

    // Sheet that slides up from the bottom to choose which challenge to submit to
    chooserSheet: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        maxHeight: '60%',
        padding: 20,
        paddingBottom: 32,
        gap: 10,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        backgroundColor: theme.colors.background,
    },
    chooserTitle: {fontSize: 18, fontWeight: '700', color: theme.colors.text},
    chooserItem: {
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: theme.colors.tabBarBorder,
        marginBottom: 8,
    },
    chooserItemTitle: {fontSize: 15, fontWeight: '600', color: theme.colors.text},
    chooserMessage: {fontSize: 14, color: theme.colors.inactive},
    chooserCancel: {alignItems: 'center', paddingVertical: 10},
    chooserCancelText: {fontSize: 15, fontWeight: '600', color: theme.colors.inactive},

    // Video camera: red record button (a dot that becomes a stop square while recording)
    recordDot: {width: 58, height: 58, borderRadius: 29, backgroundColor: colors.record},
    recordStop: {width: 28, height: 28, borderRadius: 6, backgroundColor: colors.record},

    // Video camera: pill at the top, with the time limit before recording and the video's length after
    timer: {
        position: 'absolute',
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.55)',
    },
    timerText: {color: colors.record, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums']},

    // Video camera: small note above the controls (e.g. recording without sound)
    notice: {
        position: 'absolute',
        left: 24,
        right: 24,
        bottom: 120,
        color: colors.background,
        fontSize: 14,
        textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.8)',
        textShadowRadius: 4,
    },

    // Dark overlay with a spinner shown while a photo is uploading
    uploadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
});
export const galleryStyles = StyleSheet.create({
    // Spinner / messages sit in the middle of the screen
    centered: {flex: 1, textAlign: 'center', textAlignVertical: 'center', marginTop: 40},
    message: {fontSize: 15, color: colors.inactive, paddingHorizontal: 32},

    // Two-column photo grid
    grid: {padding: 12, gap: 12},
    row: {gap: 12},
    tile: {flex: 1, gap: 6},
    image: {width: '100%', aspectRatio: 1, borderRadius: 12, backgroundColor: colors.tabBarBorder},
    caption: {fontSize: 13, fontWeight: '600', color: colors.text},
})


export const createChallengeStyles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: colors.background,
    },

    // Top bar: title, step counter and progress bar
    header: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 12,
        gap: 4,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.text,
    },
    stepLabel: {
        fontSize: 14,
        color: colors.inactive,
    },
    progressTrack: {
        flexDirection: 'row',
        gap: 6,
        marginTop: 8,
    },
    progressSegment: {
        flex: 1,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.tabBarBorder,
    },
    progressSegmentDone: {
        backgroundColor: colors.active,
    },

    // Middle section that changes with each step
    body: {
        flex: 1,
    },
    formContent: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        gap: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginTop: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
        color: colors.text,
    },
    inputMultiline: {
        minHeight: 120,
        textAlignVertical: 'top',
    },
    hint: {
        fontSize: 13,
        color: colors.inactive,
    },
    // Same line as the hint, in red, when what was typed can't be used
    errorHint: {
        color: colors.danger,
    },


    // Step 1: photo or video choice (see src/components/MediaTypePicker.tsx)
    mediaTypeRow: {
        flexDirection: 'row',
        gap: 12,
    },
    mediaTypeOption: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: 48,
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
        borderRadius: 10,
    },
    mediaTypeOptionSelected: {
        borderWidth: 2,
        borderColor: colors.active,
    },
    mediaTypeText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    mediaTypeTextSelected: {
        color: colors.active,
    },


    // Step 1: optional preview photo (shown again on the review step)
    previewPicker: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: 48,
        borderWidth: 1,
        borderStyle: 'dashed',   // dashed, so an empty picker doesn't read as a text field
        borderColor: colors.tabBarBorder,
        borderRadius: 10,
    },
    previewPickerText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    previewImage: {
        width: '100%',
        height: 180,
        borderRadius: 10,
        backgroundColor: colors.surfaceMuted,   // fills the frame while the photo loads
    },
    previewActions: {
        flexDirection: 'row',
        gap: 12,
    },
    previewAction: {
        flex: 1,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
        borderRadius: 10,
    },
    previewActionText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    previewActionRemove: {
        color: colors.danger,
    },

    // Step 2: map with a pin locked to the centre
    mapWrapper: {
        flex: 1,
    },
    pinCentered: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        marginLeft: -20,
        marginTop: -40,         // lifts the icon so its tip (not its middle) sits on the map's centre
    },
    coordinateBadge: {
        position: 'absolute',
        bottom: 16,
        alignSelf: 'center',
        backgroundColor: colors.background,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
    },
    coordinateBadgeText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
    },
    radiusPanel: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        gap: 8,
    },

    // Step 3: review
    reviewValue: {
        fontSize: 16,
        color: colors.text,
    },
    reviewMap: {
        flex: 0,
        height: 180,
        borderRadius: 12,
        overflow: 'hidden',
        marginTop: 4,
    },

    // Step 3: review
    reviewContent: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 18},
    reviewSection: {gap: 4},
    reviewTitleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
    reviewTitle: {flex: 1, fontSize: 26, fontWeight: '700', color: colors.text},
    // The location nickname, under the review title. Negative marginTop pulls it up against
    // the title, since reviewContent puts an 18pt gap between every child.
    reviewSpotRow: {flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: -14},
    reviewSpotName: {flex: 1, fontSize: 15, fontWeight: '600', color: colors.active},
    reviewMapFrame: {borderRadius: 16, overflow: 'hidden'},
    reviewMapView: {flex: 0, height: 150},
    reviewMapBanner: {position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center', backgroundColor: colors.active},
    reviewMapBannerText: {fontSize: 14, fontWeight: '600', color: colors.whiteText},
    reviewLabel: {fontSize: 14, fontWeight: '700', color: colors.text},
    reviewText: {fontSize: 14, lineHeight: 20, color: colors.text},
    reviewInfoRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 16},
    reviewInfoLeft: {flex: 3, gap: 14},
    reviewInfoRight: {flex: 2, gap: 14},
    reviewPreviewRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
    reviewPreviewThumb: {width: 44, height: 44, borderRadius: 8, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.tabBarBorder},
    reviewBottomRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 12},
    reviewPeriods: {flex: 1, gap: 10},
    reviewPeriodCard: {borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surfaceMuted},
    reviewPeriodHeader: {paddingVertical: 6, textAlign: 'center', fontSize: 13, fontWeight: '700', letterSpacing: 0.5, color: colors.whiteText, backgroundColor: colors.active},
    reviewPeriodDates: {paddingVertical: 10, paddingHorizontal: 8, textAlign: 'center', fontSize: 13, fontWeight: '600', color: colors.text},
    reviewCategoriesColumn: {flexShrink: 0, gap: 6},
    reviewCategories: {gap: 6, alignItems: 'flex-start'},

    // Bottom buttons
    footer: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: colors.tabBarBorder,
        backgroundColor: colors.background,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: colors.active,
    },
    buttonSecondary: {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
    },

    buttonEdit: {
        backgroundColor: colors.inactive
    },   // the review step's Edit button

    buttonDisabled: {
        opacity: 0.4,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.whiteText,
    },
    buttonTextSecondary: {
        color: colors.text,
    },
})

export const authStyles = StyleSheet.create({
    content: {
        paddingHorizontal: 20,
        paddingVertical: 24,
        gap: 8,
    },
    title: {fontSize: 28, fontWeight: '700', color: colors.text},
    subtitle: {fontSize: 15, color: colors.inactive, marginBottom: 8},
    label: {fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 8},
    input: {
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
        color: colors.text,
    },
    error: {color: '#B91C1C', fontSize: 14, marginTop: 8},
    notice: {color: colors.text, fontSize: 14, marginTop: 8},
    button: {
        marginTop: 16,
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
        backgroundColor: colors.active,
    },
    buttonText: {color: colors.whiteText, fontWeight: '600', fontSize: 16},
    switchText: {color: colors.active, fontWeight: '600', textAlign: 'center', marginTop: 16},
    accountName: {fontSize: 24, fontWeight: '700', color: colors.text},
    accountEmail: {fontSize: 15, color: colors.inactive},
    secondaryButton: {
        marginTop: 24,
        paddingVertical: 14,
        paddingHorizontal: 32,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
    },
    secondaryButtonText: {color: colors.text, fontWeight: '600', fontSize: 16},
    signOutButton: {
        marginTop: 24,
        paddingVertical: 14,
        paddingHorizontal: 32,
        alignItems: 'center',
        backgroundColor: colors.surfaceMuted,

        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
    },
    signOutButtonText: {
        color: colors.text,
        fontWeight: '600', fontSize: 16},
})


export const challengeDetailStyles = StyleSheet.create({
    safe: {flex: 1, backgroundColor: colors.background},
    footer: {paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.tabBarBorder, gap: 8},
    enterButton: {minHeight: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.active, borderRadius: 12},
    changeButton: {backgroundColor: colors.inactive},   // grey, once the user has entered
    enterButtonPressed: {opacity: 0.8},
    enterButtonDisabled: {opacity: 0.6},
    enterButtonText: {fontSize: 16, fontWeight: '700', color: colors.buttonIconColor},

    // Entry fee: the tag beside "Photo challenge", and the lines under the button
    priceTag: {backgroundColor: colors.active, color: colors.buttonIconColor},
    paymentError: {fontSize: 14, color: '#B91C1C'},
    paymentNote: {fontSize: 13, color: colors.inactive, textAlign: 'center'},

    // Shown in place of the enter button outside the entry period (e.g. "Entries are closed. Voting ends Dec 10")
    phaseNote: {fontSize: 15, lineHeight: 21, color: colors.text, textAlign: 'center', paddingVertical: 8},

    // Back button row across the top
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.tabBarBorder,
    },

    // The challenge itself
    details: {gap: 12},
    radiusRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap'},
    submissionTag: {fontSize: 13, fontWeight: '600', color: colors.text, backgroundColor: colors.tabBarBorder, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16},
    // Holds the "Photo challenge" tag and, on paid challenges, the price beside it.
    // The row is what keeps the tags from stretching the full width.
    tagRow: {flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap'},
    title: {fontSize: 26, fontWeight: '700', color: colors.text},
    // The creator's name for the spot, under the title. marginTop pulls it up against the
    // title, since `details` puts a 12pt gap between every child.
    spotRow: {flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: -8},
    spotName: {flex: 1, fontSize: 15, fontWeight: '600', color: colors.active},
    description: {fontSize: 16, color: colors.text},
    area: {gap: 8},
    areaTitle: {fontSize: 16, fontWeight: '600', color: colors.text},
    areaMap: {flex: 0, width: '100%', aspectRatio: 1.5, borderRadius: 12, overflow: 'hidden'},

    // Spinner / messages sit in the middle of the screen
    centered: {flex: 1, textAlign: 'center', textAlignVertical: 'center', marginTop: 40},
    message: {fontSize: 15, color: colors.inactive, paddingHorizontal: 32},
})

export const userLocationMarkerStyles = {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.userLocationColor,
    borderWidth: 3,
    borderColor: colors.whiteText,

    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: {width: 0, height: 1},
    elevation: 4,
}

//  Sorting styling
export const sortStyles = StyleSheet.create({
    // One row of equally wide buttons: sort and filter at 50% each, or sort alone at full width
    container: {
        marginBottom: 12,
        flexDirection: 'row',
        gap: 8,
    },
    dropdown: {
        flex: 1,
        minHeight: 48,
        paddingHorizontal: 14,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme.colors.tabBarBorder,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: theme.colors.tabBarBorder,
        gap: 10,
    },
    dropdownText: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: theme.colors.inactive,
    },
    activeText: {
        color: theme.colors.text,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        justifyContent: 'center',
        padding: 24,
    },
    modalContent: {
        backgroundColor: theme.colors.background,
        borderRadius: 16,
        padding: 16,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 12,
        marginBottom: 4,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: theme.colors.inactive,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.colors.text,
    },
    option: {
        minHeight: 48,
        paddingVertical: 12,
        paddingHorizontal: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderRadius: 8,
    },
    selectedOption: {
        backgroundColor: theme.colors.surfaceMuted,
    },
    optionText: {
        fontSize: 15,
        color: theme.colors.text,
    },
    selectedOptionText: {
        fontWeight: '700',
        color: theme.colors.active,
    },
});


export const photoLightboxStyles = StyleSheet.create({
    backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.92)'},
    safe: {flex: 1},
    close: {alignSelf: 'flex-end', width: 44, height: 44, margin: 12, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)'},
    image: {flex: 1, marginHorizontal: 12, marginBottom: 12},
    pressed: {opacity: 0.6},
});

export const expandableTextStyles = StyleSheet.create({
    text: {fontSize: 15, lineHeight: 22, color: colors.text},
    measure: {position: 'absolute', left: 0, right: 0, top: 0, opacity: 0},   // hidden copy, only used to count lines
    toggle: {alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center'},
    toggleText: {fontSize: 15, fontWeight: '600', color: colors.secondary},
});

export const rangeSliderStyles = StyleSheet.create({
    container: {height: 44, justifyContent: 'center'},
    // left and right of 22 is half the 44 touch size used in RangeSlider.tsx, so the handles never hang off the ends
    track: {position: 'absolute', top: 19, left: 22, right: 22, height: 6, borderRadius: 3, backgroundColor: colors.tabBarBorder},
    range: {position: 'absolute', top: 19, height: 6, borderRadius: 3, backgroundColor: colors.active},
    thumbHit: {position: 'absolute', top: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
    thumb: {width: 26, height: 26, borderRadius: 13, backgroundColor: colors.background, borderWidth: 3, borderColor: colors.active, shadowColor: colors.shadow, shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.2, shadowRadius: 2, elevation: 2},
    disabled: {opacity: 0.4},
});

export const accountStyles = StyleSheet.create({
    // Red dot on the Account tab icon
    tabDot: {
        position: 'absolute', top: -2, right: -5,
        width: 11, height: 11, borderRadius: 6,
        backgroundColor: colors.danger,
        borderWidth: 2, borderColor: colors.background,
    },

    // Top of the account screen
    profileHeader: {flexDirection: 'row', alignItems: 'center', gap: 14},
    avatar: {width: 56, height: 56, borderRadius: 28, backgroundColor: colors.active, alignItems: 'center', justifyContent: 'center'},
    avatarText: {fontSize: 24, fontWeight: '700', color: colors.whiteText},
    profileText: {flex: 1, gap: 2},

    // Section headings, cards and rows
    sectionTitle: {fontSize: 13, fontWeight: '700', color: colors.inactive, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 24},
    card: {borderWidth: 1, borderColor: colors.tabBarBorder, borderRadius: 12, overflow: 'hidden'},
    row: {minHeight: 56, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12},
    rowDivider: {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.tabBarBorder},
    rowBody: {flex: 1, gap: 2},
    rowTitle: {fontSize: 16, fontWeight: '600', color: colors.text},
    rowSubtitle: {fontSize: 13, color: colors.inactive},
    rowAction: {
        minHeight: 36, paddingHorizontal: 14, justifyContent: 'center',
        borderRadius: 18, borderWidth: 0,
        backgroundColor: colors.active,
    },
    rowActionText: {
        fontSize: 14, fontWeight: '600',
        color: colors.buttonIconColor,
    },
    secondaryAction: {
        minHeight: 36, paddingHorizontal: 14, justifyContent: 'center',
        borderRadius: 18, borderWidth: 0,
        backgroundColor: colors.danger,
    },
    hint: {fontSize: 13, color: colors.inactive, marginTop: 6},

    // Profile settings
    profileField: {
        padding: 14,
        gap: 8,
    },
    profileFieldDivider: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: colors.tabBarBorder,
    },
    profileLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.inactive,
    },
    profileInput: {
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 11,
        fontSize: 15,
        color: colors.text,
    },
    profileSaveButton: {
        alignSelf: 'flex-end',
        minHeight: 36,
        minWidth: 100,
        paddingHorizontal: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.tabBarBorder,
    },
    profileSaveButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.active,
    },
    profileError: {
        fontSize: 13,
        color: '#B91C1C',
    },
    profileNotice: {
        fontSize: 13,
        color: colors.active,
    },
    // Inline profile editor
    profileEditor: {
        paddingLeft: 48,
        paddingRight: 14,
        paddingBottom: 14,
        gap: 8,
    },
    profileEditorActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
    },

    // Stats
    statsRow: {flexDirection: 'row'},
    statCell: {flex: 1, alignItems: 'center', paddingVertical: 16, gap: 2},
    statCellDivider: {borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.tabBarBorder},
    statValue: {fontSize: 28, fontWeight: '700', color: colors.text},
    statLabel: {fontSize: 13, color: colors.inactive},

    // Unread count pill on the Notifications row
    badge: {minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.danger},
    badgeText: {fontSize: 12, fontWeight: '700', color: colors.whiteText},

    // Notifications screen
    inboxHeader: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.tabBarBorder},
    inboxBack: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
    inboxTitle: {flex: 1, fontSize: 22, fontWeight: '700', color: colors.text},
    inboxMarkAll: {minHeight: 44, paddingHorizontal: 8, justifyContent: 'center'},
    inboxMarkAllDisabled: {opacity: 0.4},
    inboxMarkAllText: {fontSize: 15, fontWeight: '600', color: colors.active},
    inboxList: {flexGrow: 1},
    inboxItem: {flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 16, paddingVertical: 14},
    inboxItemUnread: {backgroundColor: colors.surfaceMuted},
    inboxIcon: {width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tabBarBorder},
    inboxItemBody: {flex: 1, gap: 3},
    inboxItemTitle: {fontSize: 16, fontWeight: '600', color: colors.text},
    inboxItemTitleUnread: {fontWeight: '700'},
    inboxItemText: {fontSize: 14, lineHeight: 20, color: colors.text},
    inboxItemDate: {fontSize: 12, color: colors.inactive},
    unreadDot: {width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger, marginTop: 6},
    inboxSeparator: {height: StyleSheet.hairlineWidth, backgroundColor: colors.tabBarBorder},
    inboxEmpty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10},
    inboxEmptyText: {fontSize: 15, color: colors.inactive, textAlign: 'center'},
});

// WINNER POPUP
// The congratulations shown over the app on launch (src/components/WinnerPopup.tsx)
export const winnerPopupStyles = StyleSheet.create({
    backdrop: {
        flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
    },
    card: {
        width: '100%', maxWidth: 360,
        alignItems: 'center', gap: 8,
        paddingHorizontal: 24, paddingTop: 28, paddingBottom: 20,
        borderRadius: 20,
        backgroundColor: colors.background,
    },
    trophy: {
        width: 76, height: 76, borderRadius: 38,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.active,
    },
    title: {fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 4},
    challengeTitle: {fontSize: 16, fontWeight: '600', color: colors.text, textAlign: 'center'},
    spotRow: {flexDirection: 'row', alignItems: 'center', gap: 4},
    spotName: {fontSize: 14, fontWeight: '600', color: colors.active},
    amount: {fontSize: 40, fontWeight: '800', color: colors.success, marginTop: 4},
    note: {fontSize: 14, lineHeight: 20, color: colors.inactive, textAlign: 'center'},

    // "Pending payout": nothing has been transferred yet, and the popup says so
    pendingPill: {
        flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2,
        paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14,
        backgroundColor: colors.warningSoft,
    },
    pendingText: {fontSize: 12, fontWeight: '700', color: colors.warning},

    actions: {alignSelf: 'stretch', gap: 8, marginTop: 14},
    primaryButton: {minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.active},
    primaryButtonText: {fontSize: 16, fontWeight: '700', color: colors.whiteText},
    secondaryButton: {minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12},
    secondaryButtonText: {fontSize: 15, fontWeight: '600', color: colors.inactive},
});


// WINNINGS SCREEN
// Every prize this user has been awarded (src/app/winnings.tsx)
export const winningsStyles = StyleSheet.create({
    // Total won across the top, above the list
    summary: {
        flexDirection: 'row',
        marginHorizontal: 16, marginTop: 12,
        borderWidth: 1, borderColor: colors.tabBarBorder, borderRadius: 12,
    },
    summaryCell: {flex: 1, alignItems: 'center', paddingVertical: 16, gap: 2},
    summaryCellDivider: {borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.tabBarBorder},
    summaryValue: {fontSize: 28, fontWeight: '700', color: colors.text},
    summaryLabel: {fontSize: 13, color: colors.inactive},

    // Explains, once, that nothing has been transferred yet
    disclaimer: {fontSize: 13, lineHeight: 19, color: colors.inactive, paddingHorizontal: 16, paddingTop: 12},

    list: {flexGrow: 1, paddingBottom: 24},
    item: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14},
    itemIcon: {
        width: 40, height: 40, borderRadius: 20,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.warningSoft,
    },
    itemBody: {flex: 1, gap: 3},
    itemTitle: {fontSize: 16, fontWeight: '600', color: colors.text},
    itemMeta: {fontSize: 13, color: colors.inactive},
    itemAmount: {fontSize: 17, fontWeight: '700', color: colors.success},
    itemAmountFree: {color: colors.inactive},
    statusPaid: {color: colors.success, fontWeight: '600'},

    empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10},
    emptyText: {fontSize: 15, color: colors.inactive, textAlign: 'center'},
});


// ONBOARDING
// The first-time tutorial cards (src/components/onboarding/OnboardingCarousel.tsx)
export const onboardingStyles = StyleSheet.create({
    safe: {flex: 1, backgroundColor: colors.background},

    // Skip, top right
    header: {flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12},
    skip: {minHeight: 44, paddingHorizontal: 12, justifyContent: 'center'},
    skipText: {fontSize: 16, fontWeight: '600', color: colors.inactive},
    hidden: {opacity: 0},

    // One card
    pager: {flex: 1},
    slide: {flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 24, gap: 16},
    iconCircle: {width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: 8},
    title: {fontSize: 26, fontWeight: '700', color: colors.text, textAlign: 'center'},
    body: {fontSize: 16, lineHeight: 23, color: colors.inactive, textAlign: 'center'},
    permissions: {alignSelf: 'stretch', marginTop: 8},

    // Dots and the main button
    footer: {paddingHorizontal: 20, paddingBottom: 16, gap: 20},
    dots: {flexDirection: 'row', justifyContent: 'center', gap: 8},
    dot: {width: 8, height: 8, borderRadius: 4, backgroundColor: colors.tabBarBorder},
    dotActive: {width: 24, backgroundColor: colors.active},
    button: {paddingVertical: 16, borderRadius: 12, alignItems: 'center', backgroundColor: colors.active},
    buttonPressed: {backgroundColor: colors.activePressed},
    buttonText: {color: colors.whiteText, fontWeight: '700', fontSize: 17},
});
