/**
 * Local-only build: desktop analytics are removed. No events are queued, no
 * destination is ever configured, and nothing is posted off this machine —
 * there is no analytics host in this build.
 *
 * The export surface is preserved so the Electron main process keeps
 * compiling unchanged, but every method is inert.
 */

/**
 * @param {Record<string, unknown>} [_options]
 */
export function createDesktopAnalytics(_options) {
  return {
    launchId: null,
    /**
     * @param {unknown} [_destination]
     * @param {unknown} [_fingerprint]
     */
    configure(_destination, _fingerprint) {
      return false;
    },
    /**
     * @param {string} [_name]
     * @param {Record<string, unknown>} [_properties]
     */
    enqueue(_name, _properties) {
      return false;
    },
    startupFailed() {},
    /**
     * @param {string} [_reason]
     */
    rendererGone(_reason) {},
    /**
     * @param {string} [_phase]
     */
    advance(_phase) {},
    /**
     * @param {{ clean?: boolean }} [_details]
     */
    close(_details) {},
    flush() {
      return Promise.resolve();
    },
  };
}

/**
 * Never posts: a local-only build has no analytics destination.
 * @param {Function} [_fetchImpl]
 * @param {string} [_destination]
 * @param {unknown[]} [_batch]
 * @param {AbortSignal} [_signal]
 */
export async function postAnalyticsBatch(_fetchImpl, _destination, _batch, _signal) {
  return false;
}
