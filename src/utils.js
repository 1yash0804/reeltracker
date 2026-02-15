const fs = require('fs');
const path = require('path');

/**
 * Returns a promise that resolves after a random delay between min and max ms.
 */
function randomDelay(min, max) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Saves results array to a JSON file.
 */
function saveResults(data, filepath) {
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Loads existing results from a JSON file, or returns empty array.
 */
function loadResults(filepath) {
    if (fs.existsSync(filepath)) {
        const raw = fs.readFileSync(filepath, 'utf-8');
        return JSON.parse(raw);
    }
    return [];
}

/**
 * Formats a timestamp for display.
 */
function formatTimestamp() {
    return new Date().toISOString();
}

/**
 * Prints a styled log message to the console.
 */
function log(message, type = 'info') {
    const icons = {
        info: 'ℹ️ ',
        success: '✅',
        warning: '⚠️ ',
        error: '❌',
        reel: '🎬',
        found: '🎯',
        scroll: '📜',
    };
    const icon = icons[type] || 'ℹ️ ';
    console.log(`${icon}  [${new Date().toLocaleTimeString()}] ${message}`);
}

module.exports = {
    randomDelay,
    saveResults,
    loadResults,
    formatTimestamp,
    log,
};
