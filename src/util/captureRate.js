// Formats a session's capture rate (frames per second) for display.
// Returns null when the value is missing or not a positive number, so the
// caller can hide the label instead of showing "NaN fps" or "0 fps".
export function formatCaptureRate (framerate) {
  if (framerate === null || framerate === undefined || framerate === '') return null

  const value = Number(framerate)
  if (!Number.isFinite(value) || value <= 0) return null

  return `${Math.round(value)} fps`
}
