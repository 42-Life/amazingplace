// CHALLENGE AREA MAP
// A map showing where a challenge is and how far its area reaches, drawn as an orange circle.
//
// It works in two modes, decided by whether onCoordinateChange was passed in:
//   - editable  (the create and edit forms): the user drags the map to move the centre
//   - read-only (the review step, challenge pages): fixed, zoomed to fit the circle

// KEY IMPORTS
import {useState} from 'react';
import {Platform, Text, View, type StyleProp, type ViewStyle} from 'react-native';
import MapView, {Circle, type LatLng, type Region} from 'react-native-maps';
import {Ionicons} from '@expo/vector-icons';
import {createChallengeStyles as styles} from '@/constants/styles';
import {theme} from '@/constants/theme';

// Shown as "350 m", or "1 km" once the radius reaches 1000 meters
export const formatRadius = (meters: number) => meters >= 1000 ? `${meters / 1000} km` : `${meters} m`;

// WORK OUT THE ZOOM LEVEL THAT FITS THE CIRCLE
// A map region is described by how many degrees of latitude and longitude it covers, so the
// circle's size in meters has to be converted into degrees.
const regionForRadius = (center: LatLng, radiusM: number, aspectRatio: number): Region => {
    // STEP 1: Turn the circle's width into degrees of latitude.
    //   111195 is how many meters one degree of latitude is, near enough anywhere on Earth.
    //   The 1.08 leaves about 8% as a margin, so the circle isn't flush against the edges.
    const diameterDegrees = (radiusM * 2 * 1.08) / 111195;

    // STEP 2: On a map wider than it is tall, the height is the tighter fit, so scale to that
    const latitudeDelta = diameterDegrees / Math.min(aspectRatio, 1);

    // STEP 3: Lines of longitude crowd together towards the poles, so a degree of longitude
    //   covers less ground the further from the equator you are. cos(latitude) is that shrink
    //   factor. The floor of 0.01 stops a division by zero at the poles themselves.
    const longitudeScale = Math.max(Math.cos(center.latitude * Math.PI / 180), 0.01);

    // STEP 4: Clamp to the whole globe, which is as far out as a map can go
    return {
        ...center,
        latitudeDelta: Math.min(latitudeDelta, 180),
        longitudeDelta: Math.min(latitudeDelta * aspectRatio / longitudeScale, 360),
    };
};

// PROPS
type Props = {
    coordinate: LatLng;                                  // the middle of the challenge area
    radiusM: number;                                     // how far it reaches, in meters
    onCoordinateChange?: (coordinate: LatLng) => void;   // passing this makes the map draggable
    showCoordinates?: boolean;                           // show the lat/long badge in the corner
    style?: StyleProp<ViewStyle>;                        // lets the parent set the map's size
};

export default function ChallengeAreaMap({coordinate, radiusM, onCoordinateChange, showCoordinates = true, style}: Props) {
    const {colors} = theme;

    // Only the forms pass a change handler, so its presence is what makes the map editable
    const editable = !!onCoordinateChange;

    // The map's shape, measured once it has been laid out. Needed to zoom the circle to fit.
    const [aspectRatio, setAspectRatio] = useState(1);

    return (
        <View
            style={[styles.mapWrapper, style]}
            // Measure the map once it has a size on screen, so the zoom can fit the circle.
            // The check guards the first layout pass, where the size is still 0.
            onLayout={({nativeEvent: {layout}}) => {
                if (layout.width > 0 && layout.height > 0) setAspectRatio(layout.width / layout.height);
            }}
        >
            {/* initialRegion sets the starting view but then lets the user move it (editable mode);
                region holds the view fixed wherever we say (read-only mode). Setting both at once
                fights the user's gestures, so each mode passes one and leaves the other undefined. */}
            <MapView
                style={{flex: 1}}
                initialRegion={editable ? {...coordinate, latitudeDelta: 0.01, longitudeDelta: 0.01} : undefined}
                region={editable ? undefined : regionForRadius(coordinate, radiusM, aspectRatio)}
                mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
                scrollEnabled={editable}
                zoomEnabled={editable}
                rotateEnabled={editable}
                pitchEnabled={editable}
                onRegionChangeComplete={onCoordinateChange ? (region) => onCoordinateChange({latitude: region.latitude, longitude: region.longitude}) : undefined}
                accessibilityLabel={`Photo area centered at ${coordinate.latitude.toFixed(6)}, ${coordinate.longitude.toFixed(6)}, with a ${radiusM} meter radius`}
            >
                {/* The challenge area itself, filled faintly so the map stays readable underneath */}
                <Circle center={coordinate} radius={radiusM} strokeColor={colors.active} fillColor="rgba(255, 90, 54, 0.15)" />
            </MapView>

            {/* A pin fixed to the middle of the view. In editable mode the map slides underneath it,
                so whatever sits under the pin is the chosen spot.
                pointerEvents="none" lets drags pass through to the map instead of hitting the pin. */}
            <View style={styles.pinCentered} pointerEvents="none">
                <Ionicons name="location" size={40} color={colors.active} />
            </View>

            {/* The exact coordinates, for screens that want them spelled out */}
            {showCoordinates && (
                <View style={styles.coordinateBadge} pointerEvents="none">
                    <Text style={styles.coordinateBadgeText}>
                        {coordinate.latitude.toFixed(6)}, {coordinate.longitude.toFixed(6)}
                    </Text>
                </View>
            )}
        </View>
    );
}
