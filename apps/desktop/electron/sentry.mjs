/**
 * Local-only build: crash and error reporting are removed. No Sentry SDK is
 * loaded, no DSN is ever read, and no report leaves this machine.
 *
 * The export surface is preserved so the Electron main process and its tests
 * keep compiling unchanged, but every entry point is inert.
 */

/**
 * @param {Record<string, unknown>} [_options]
 */
export async function initOpenworkSentry(_options) {
  return false;
}

/**
 * @param {Record<string, unknown>} [_session]
 */
export function setOpenworkSentrySession(_session) {
  return false;
}

export function clearOpenworkSentrySession() {
  return false;
}

/**
 * @param {string} [_kind]
 * @param {string[]} [_identity]
 * @param {Record<string, unknown>} [_fields]
 */
export function captureResourcePressure(_kind, _identity, _fields) {}

/**
 * @param {unknown} [_error]
 * @param {Record<string, unknown>} [_hints]
 */
export function captureException(_error, _hints) {
  return false;
}

/**
 * @param {unknown} [_error]
 * @param {Record<string, unknown>} [_hints]
 * @param {Record<string, unknown>} [_context]
 */
export function captureStartupException(_error, _hints, _context) {
  return false;
}
