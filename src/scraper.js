const { randomDelay, saveResults, loadResults, formatTimestamp, log } = require('./utils');
const path = require('path');

const RESULTS_PATH = path.join(__dirname, '..', 'results', 'liked_reels.json');

/**
 * Waits for the user to press Enter in the terminal.
 */
function waitForEnter(prompt) {
    return new Promise((resolve) => {
        const readline = require('readline');
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        rl.question(prompt, () => {
            rl.close();
            resolve();
        });
    });
}

/**
 * Main scraper function.
 * @param {object} config - Configuration object from .env
 */
async function scrapeReels(config) {
    const puppeteer = require('puppeteer');
    const { TARGET_USERNAME, REEL_COUNT, MIN_DELAY, MAX_DELAY } = config;

    log(`Starting Reel Tracker`, 'info');
    log(`Target: @${TARGET_USERNAME} | Reels to scroll: ${REEL_COUNT}`, 'info');
    log(`Delay range: ${MIN_DELAY}ms – ${MAX_DELAY}ms`, 'info');
    console.log('─'.repeat(60));

    // Launch browser in visible mode for manual login
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        protocolTimeout: 180000,
        args: [
            '--start-maximized',
            '--disable-blink-features=AutomationControlled',
        ],
    });

    const page = await browser.newPage();

    // Use mobile emulation to get a lighter version of the site
    const iPhone = puppeteer.KnownDevices['iPhone 13 Pro Max'];
    await page.emulate(iPhone);

    // Navigate to Instagram
    log('Opening Instagram... Please log in manually in the browser window.', 'info');
    // Set longer default timeout for all navigations
    page.setDefaultNavigationTimeout(120000);

    await page.goto('https://www.instagram.com/accounts/login/', {
        waitUntil: 'domcontentloaded',
        timeout: 120000,
    });

    // Wait for user to log in
    console.log('\n' + '═'.repeat(60));
    await waitForEnter('  👉 Press ENTER here after you have logged in on the browser... ');
    console.log('═'.repeat(60) + '\n');

    // Give a moment for the page to stabilize after login
    await randomDelay(2000, 3000);

    // Navigate to Reels
    log('Navigating to Reels feed...', 'scroll');
    try {
        await page.goto('https://www.instagram.com/reels/', {
            waitUntil: 'domcontentloaded',
            timeout: 60000,
        });
    } catch (navErr) {
        log('First navigation attempt slow, retrying...', 'warning');
        await page.goto('https://www.instagram.com/reels/', {
            waitUntil: 'domcontentloaded',
            timeout: 120000,
        });
    }

    await randomDelay(3000, 5000);

    // Load existing results (append mode)
    const results = loadResults(RESULTS_PATH);
    const existingUrls = new Set(results.map((r) => r.url));
    let foundCount = 0;

    log(`Scrolling through ${REEL_COUNT} reels... (sit back and relax)`, 'scroll');
    console.log('─'.repeat(60));

    for (let i = 1; i <= REEL_COUNT; i++) {
        try {
            // Wait for reel content to load
            await randomDelay(1500, 2500);

            // Get current page URL (each reel has a unique URL)
            const currentUrl = page.url();

            // Try to find "Liked by" text containing the target username
            // Use a lightweight check — only scan visible text, not the entire DOM tree
            const detectionResult = await page.evaluate((targetUsername) => {
                const lowerTarget = targetUsername.toLowerCase();

                // Quick text scan: grab only the visible section text
                // Instagram shows "Liked by username" near the bottom of each reel
                const sections = document.querySelectorAll('div[data-role="likes"], section, div');

                for (const section of sections) {
                    const text = section.innerText.toLowerCase();
                    // Prioritize sections that look like like counts
                    if (text.includes('liked by') || text.includes('likes') || text.includes('others')) {
                        if (text.length < 100) { // Avoid huge blocks
                            if (text.includes(lowerTarget)) {
                                return { found: true };
                            }
                        }
                    }
                }

                return { found: false };
            }, TARGET_USERNAME);



            // Extract the reel-specific URL
            let reelUrl = page.url();

            // Try to get a permalink if the URL hasn't changed to a reel-specific one
            if (!reelUrl.includes('/reel/')) {
                const extractedUrl = await page.evaluate(() => {
                    const link = document.querySelector('a[href*="/reel/"]');
                    return link ? link.href : null;
                });
                if (extractedUrl) reelUrl = extractedUrl;
            }

            if (detectionResult.found) {
                if (!existingUrls.has(reelUrl)) {
                    const entry = {
                        url: reelUrl,
                        foundAt: formatTimestamp(),
                        reelNumber: i,
                    };
                    results.push(entry);
                    existingUrls.add(reelUrl);
                    foundCount++;
                    log(`[${i}/${REEL_COUNT}] FOUND! Liked by @${TARGET_USERNAME} → ${reelUrl}`, 'found');
                } else {
                    log(`[${i}/${REEL_COUNT}] Already saved → ${reelUrl}`, 'warning');
                }
            } else {
                log(`[${i}/${REEL_COUNT}] Not liked by @${TARGET_USERNAME}`, 'reel');
            }

            // Save progress periodically (every 10 reels)
            if (i % 10 === 0) {
                saveResults(results, RESULTS_PATH);
                log(`Progress saved (${results.length} total found so far)`, 'success');
            }

            // Scroll to next reel using randomized touch simulation (human-like swipe)
            const startX = 200 + Math.floor(Math.random() * 50);
            const startY = 600 + Math.floor(Math.random() * 100);
            const endX = 200 + Math.floor(Math.random() * 50); // Slight drift
            const endY = 100 + Math.floor(Math.random() * 50);

            log(`[DEBUG] Swiping from (${startX},${startY}) to (${endX},${endY})`, 'scroll');
            await page.mouse.move(startX, startY);
            await page.mouse.down();
            await page.mouse.move(endX, endY, { steps: 15 + Math.floor(Math.random() * 10) }); // Variable speed
            await page.mouse.up();

            // Random delay between scrolls
            await randomDelay(MIN_DELAY, MAX_DELAY);
        } catch (err) {
            log(`[${i}/${REEL_COUNT}] Error processing reel: ${err.message}`, 'error');
            // Continue to next reel even if there's an error
            try {
                // Try aggressive swiping up even on error
                log('Attempting fallback scroll...', 'warning');
                await page.mouse.move(200, 700);
                await page.mouse.down();
                await page.mouse.move(200, 50, { steps: 5 }); // Fast swipe
                await page.mouse.up();
            } catch (e) { /* ignore */ }

            await randomDelay(MIN_DELAY, MAX_DELAY);
        }
    }

    // Final save
    saveResults(results, RESULTS_PATH);

    // Print summary
    console.log('\n' + '═'.repeat(60));
    log(`DONE! Scrolled through ${REEL_COUNT} reels.`, 'success');
    log(`Found ${foundCount} reels liked by @${TARGET_USERNAME}`, 'found');
    log(`Total saved (including previous runs): ${results.length}`, 'info');
    log(`Results saved to: ${RESULTS_PATH}`, 'success');
    console.log('═'.repeat(60) + '\n');

    // Close browser
    await browser.close();

    return results;
}

module.exports = { scrapeReels };
