// MEDIA RULES
// Limits and file details shared by photo and video submissions.
// No imports, so these can be unit-tested without the app.

// Videos can be at most this long. Matches the database check (31 s, which allows for recorder slack).
export const MAX_VIDEO_DURATION_S = 30;

// Videos can be at most this big. Matches the "videos" storage bucket's limit (50 MiB).
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

// The longest duration the database accepts, in milliseconds (see submissions_duration_ms_check)
export const MAX_VIDEO_DURATION_MS = 31_000;

export type VideoFile = {extension: 'mov' | 'mp4'; contentType: 'video/quicktime' | 'video/mp4'};

// VIDEO FILE TYPE
// iOS records QuickTime (.mov) and Android records MPEG-4 (.mp4).
// Reads the extension from the file's address, ignoring any ?query or #fragment.
// Anything that isn't .mov is treated as .mp4, the format the "videos" bucket accepts besides .mov.
export function getVideoFile(uri: string): VideoFile {
    // Step 1: Drop anything after a ? or #, leaving just the file path
    const path = uri.split(/[?#]/)[0];

    // Step 2: Take the letters after the last dot, e.g. "MOV" from "clip.MOV", in lowercase
    const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();

    // Step 3: .mov is QuickTime; everything else is treated as .mp4
    if (extension === 'mov') {
        return {extension: 'mov', contentType: 'video/quicktime'};
    }
    return {extension: 'mp4', contentType: 'video/mp4'};
}

// A challenge's preview photo can be at most this big. Matches the "challenge-previews" bucket's limit (5 MiB).
export const MAX_PREVIEW_BYTES = 5 * 1024 * 1024;

export type PreviewFile = {extension: 'jpg' | 'png' | 'webp'; contentType: 'image/jpeg' | 'image/png' | 'image/webp'};

// The formats the "challenge-previews" bucket accepts, by the extension of the file picked.
const PREVIEW_FILES: Record<string, PreviewFile> = {
    jpg: {extension: 'jpg', contentType: 'image/jpeg'},
    jpeg: {extension: 'jpg', contentType: 'image/jpeg'},
    png: {extension: 'png', contentType: 'image/png'},
    webp: {extension: 'webp', contentType: 'image/webp'},
};

// PREVIEW FILE TYPE
// Reads the format of a photo picked from the library, the same way getVideoFile reads a recording's.
// Returns null for anything the bucket would refuse, so the app can say so before uploading.
export function getPreviewFile(uri: string): PreviewFile | null {
    const path = uri.split(/[?#]/)[0];
    const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
    return PREVIEW_FILES[extension] ?? null;
}

// VIDEO DURATION CHECK
// True when a recording's length is one the database will accept (more than 0, up to 31 s).
export function isValidVideoDuration(durationMs: number): boolean {
    // Step 1: Must be a whole number of milliseconds
    if (!Number.isInteger(durationMs)) {
        return false;
    }
    // Step 2: Must be at least 1 ms and no more than the database's limit
    return durationMs >= 1 && durationMs <= MAX_VIDEO_DURATION_MS;
}

// The camera stops recording at this size, leaving room under the bucket's 50 MiB limit
// (the recorder can run slightly past the size it's given before it stops)
export const MAX_RECORDING_BYTES = 45 * 1024 * 1024;

// RECORDED LENGTH
// The camera doesn't report a finished video's length, so work it out from what we saw while recording:
// the recorder's last progress report (seconds) if there was one, otherwise the time between start and stop.
// Kept between 1 ms and the 30 s limit, since the recorder stops itself at 30 s.
export function getRecordedDurationMs(lastProgressS: number, elapsedMs: number): number {
    // Step 1: Prefer the recorder's own progress report; fall back to our stopwatch
    let measured = elapsedMs;
    if (lastProgressS > 0) {
        measured = lastProgressS * 1000;
    }

    // Step 2: A broken measurement still has to be a valid length
    if (!Number.isFinite(measured)) {
        return 1;
    }

    // Step 3: Round to whole milliseconds and keep it between 1 ms and 30 s
    const rounded = Math.round(measured);
    const atLeastOne = Math.max(rounded, 1);
    return Math.min(atLeastOne, MAX_VIDEO_DURATION_S * 1000);
}

// DURATION LABEL
// Seconds shown as m:ss, e.g. 7 → "0:07", 30 → "0:30"
export function formatDuration(seconds: number): string {
    // Step 1: Whole seconds only, and never negative (0 if the value is broken)
    let wholeSeconds = 0;
    if (Number.isFinite(seconds)) {
        wholeSeconds = Math.max(0, Math.floor(seconds));
    }

    // Step 2: Split into minutes and leftover seconds
    const minutes = Math.floor(wholeSeconds / 60);
    const leftoverSeconds = wholeSeconds % 60;

    // Step 3: Always show two digits for the seconds, e.g. "0:07"
    const secondsText = String(leftoverSeconds).padStart(2, '0');
    return `${minutes}:${secondsText}`;
}
