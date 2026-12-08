// IMAGE VIEWER MATHS
// Sizing and position limits for the zoomable submission photo (src/components/capture/ZoomableImage.tsx).

// FIT AN IMAGE INSIDE A VIEWPORT
// Scales the image by the same amount on both axes (so it isn't stretched), picking the smaller
// of the two ratios so the whole image fits: a wide photo fills the width, a tall one the height.
export function fitImage(width: number, height: number, viewportWidth: number, viewportHeight: number) {
    const ratio = Math.min(viewportWidth / width, viewportHeight / height);
    return {width: width * ratio, height: height * ratio};
}

// LIMIT HOW FAR A ZOOMED IMAGE CAN BE DRAGGED
// Keeps the image covering the viewport on each axis where it is larger.
// At zoom `scale` the image is imageSize * scale wide; whatever overhangs the viewport is split
// equally between the two sides, so the centre may move at most half the overhang either way.
// If the image is smaller than the viewport there's no overhang, so the limit is 0 and it stays centred.
// 'worklet' lets it run on the UI thread, inside the gesture callbacks.
export function boundImageOffset(offset: number, imageSize: number, viewportSize: number, scale: number) {
    'worklet';
    const limit = Math.max(0, (imageSize * scale - viewportSize) / 2);
    return Math.max(-limit, Math.min(offset, limit));
}
