import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Based on standard iPhone 11/12 width (375-390px)
const scale = SCREEN_WIDTH / 375;

export function normalize(size) {
    const newSize = size * scale;
    if (Platform.OS === 'ios') {
        return Math.round(PixelRatio.roundToNearestPixel(newSize));
    } else {
        return Math.round(PixelRatio.roundToNearestPixel(newSize)) - 2;
    }
}

export const width = SCREEN_WIDTH;
export const height = SCREEN_HEIGHT;
export const isSmallDevice = SCREEN_WIDTH < 360;
export const isVerySmallDevice = SCREEN_WIDTH < 330;
