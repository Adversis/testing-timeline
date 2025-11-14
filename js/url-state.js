/**
 * URLStateManager - Handles encoding/decoding app state in URL hash for sharing
 */
export class URLStateManager {
    /**
     * Encode state to base64 URL hash
     * @param {Object} state
     * @returns {string}
     */
    encode(state) {
        try {
            const json = JSON.stringify(state);
            const base64 = btoa(encodeURIComponent(json));
            return base64;
        } catch (error) {
            console.error('Failed to encode state:', error);
            return null;
        }
    }

    /**
     * Decode base64 URL hash to state
     * @param {string} hash
     * @returns {Object|null}
     */
    decode(hash) {
        try {
            // Remove leading # if present
            const cleanHash = hash.startsWith('#') ? hash.substring(1) : hash;
            if (!cleanHash) return null;

            const json = decodeURIComponent(atob(cleanHash));
            return JSON.parse(json);
        } catch (error) {
            console.error('Failed to decode state:', error);
            return null;
        }
    }

    /**
     * Update URL hash with current state
     * @param {Object} state
     */
    updateURL(state) {
        const encoded = this.encode(state);
        if (encoded) {
            window.location.hash = encoded;
        }
    }

    /**
     * Read state from current URL hash
     * @returns {Object|null}
     */
    readURL() {
        const hash = window.location.hash;
        if (!hash || hash === '#') return null;

        return this.decode(hash);
    }

    /**
     * Clear URL hash
     */
    clearURL() {
        history.replaceState(null, null, ' ');
    }

    /**
     * Get full shareable URL
     * @param {Object} state
     * @returns {string}
     */
    getShareableURL(state) {
        const encoded = this.encode(state);
        if (!encoded) return null;

        const baseURL = window.location.origin + window.location.pathname;
        return `${baseURL}#${encoded}`;
    }
}
