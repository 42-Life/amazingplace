// DATE SELECTOR (phones)
// A button showing a chosen date, which opens the native calendar when tapped.
// Used by the explore filters to set "from" and "until" dates.
//
// There is a second version of this file, DateSelector.web.tsx, for the web build.
// Expo picks between them automatically by filename, so nothing here needs to check
// which platform it is on.
//
// Dates are passed around as plain "YYYY-MM-DD" text, never as Date objects, so that
// comparing or storing them can't shift a day across time zones.

// KEY IMPORTS
import {useState} from 'react';
import {Platform, Pressable, Text, View} from 'react-native';
import {DateTimePicker} from '@expo/ui/community/datetime-picker';
import {Ionicons} from '@expo/vector-icons';
import {getChallengeDate} from '@/utils/challenge-dates';
import {challengeFilterStyles as styles} from '@/constants/styles';
import {theme} from '@/constants/theme';

// PROPS
export type DateSelectorProps = {
    label: string;                        // what this date is for, read out by screen readers
    value: string;                        // the chosen date as "YYYY-MM-DD", or '' for none
    onChange: (value: string) => void;    // called with the new date, or '' when cleared
    minimumDate?: string;                 // earliest date the user may pick
    maximumDate?: string;                 // latest date the user may pick
};

// TURN "YYYY-MM-DD" INTO A DATE
// Midday is deliberate: the calendar needs a real Date, and starting at noon leaves
// half a day of room either side, so no time zone can roll it onto the wrong day.
const toLocalDate = (value: string) => new Date(`${value}T12:00:00`);

export default function DateSelector({label, value, onChange, minimumDate, maximumDate}: DateSelectorProps) {
    const [isOpen, setIsOpen] = useState(false);        // is the calendar showing?
    const [pickerDate, setPickerDate] = useState(new Date());   // where the calendar is scrolled to

    // OPEN THE CALENDAR
    function open() {
        // STEP 1: Start on the chosen date, or today if nothing is chosen yet
        let initial = value || getChallengeDate();

        // STEP 2: Pull that inside the allowed range, so the calendar never opens
        //   on a date the user isn't allowed to pick
        if (minimumDate && initial < minimumDate) initial = minimumDate;
        if (maximumDate && initial > maximumDate) initial = maximumDate;

        // STEP 3: Show it
        setPickerDate(toLocalDate(initial));
        setIsOpen(true);
    }

    return (
        <View style={styles.dateField}>
            {/* The button itself, plus a clear button once a date is chosen */}
            <View style={styles.dateRow}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${label}: ${value || 'No limit'}. Select date`}
                    accessibilityState={{expanded: isOpen}}
                    onPress={open}
                    style={[styles.input, styles.dateButton]}
                >
                    <Ionicons name="calendar-outline" size={20} color={theme.colors.inactive} />
                    <Text style={styles.dateText}>
                        {value ? toLocalDate(value).toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'}) : 'Select date'}
                    </Text>
                </Pressable>
                {value && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Clear ${label.toLowerCase()}`}
                        onPress={() => {onChange(''); setIsOpen(false);}}
                        style={styles.close}
                    >
                        <Ionicons name="close-circle-outline" size={22} color={theme.colors.inactive} />
                    </Pressable>
                )}
            </View>
            {/* The native calendar, only built once the user asks for it */}
            {isOpen && (
                <View>
                    <DateTimePicker
                        value={pickerDate}
                        mode="date"
                        display={Platform.OS === 'ios' ? 'inline' : 'default'}
                        presentation="dialog"
                        themeVariant="light"
                        accentColor={theme.colors.activePressed}
                        minimumDate={minimumDate ? toLocalDate(minimumDate) : undefined}
                        maximumDate={maximumDate ? toLocalDate(maximumDate) : undefined}
                        onValueChange={(_event, date) => {
                            setPickerDate(date);
                            onChange(getChallengeDate(date));
                            // Android's dialog closes itself on a pick; iOS stays open
                            // so the user can keep scrolling, and closes on Done below.
                            if (Platform.OS === 'android') setIsOpen(false);
                        }}
                        onDismiss={() => setIsOpen(false)}
                    />
                    {/* iOS only: the inline calendar has no close button of its own */}
                    {Platform.OS === 'ios' && (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Done selecting ${label.toLowerCase()}`}
                            style={styles.dateDone}
                            onPress={() => {onChange(getChallengeDate(pickerDate)); setIsOpen(false);}}
                        >
                            <Text style={styles.resetText}>Done</Text>
                        </Pressable>
                    )}
                </View>
            )}
        </View>
    );
}
