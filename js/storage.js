/**
 * StorageManager - Handles localStorage persistence
 */
export class StorageManager {
    constructor(key = 'strategic-testing-timeline') {
        this.storageKey = key;
    }

    /**
     * Save state to localStorage
     * @param {Object} state
     * @returns {boolean}
     */
    save(state) {
        try {
            const json = JSON.stringify(state);
            localStorage.setItem(this.storageKey, json);
            return true;
        } catch (error) {
            console.error('Failed to save to localStorage:', error);
            return false;
        }
    }

    /**
     * Load state from localStorage
     * @returns {Object|null}
     */
    load() {
        try {
            const json = localStorage.getItem(this.storageKey);
            if (!json) return null;

            return JSON.parse(json);
        } catch (error) {
            console.error('Failed to load from localStorage:', error);
            return null;
        }
    }

    /**
     * Clear saved state
     * @returns {boolean}
     */
    clear() {
        try {
            localStorage.removeItem(this.storageKey);
            return true;
        } catch (error) {
            console.error('Failed to clear localStorage:', error);
            return false;
        }
    }

    /**
     * Check if localStorage is available
     * @returns {boolean}
     */
    isAvailable() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            return false;
        }
    }
}
