require('dotenv').config();
const { scrapeReels } = require('./scraper');
const { log } = require('./utils');

async function main() {
    // Load and validate config
    const config = {
        TARGET_USERNAME: process.env.TARGET_USERNAME,
        REEL_COUNT: parseInt(process.env.REEL_COUNT, 10) || 50,
        MIN_DELAY: parseInt(process.env.MIN_DELAY, 10) || 3000,
        MAX_DELAY: parseInt(process.env.MAX_DELAY, 10) || 7000,
    };

    // Validation
    if (!config.TARGET_USERNAME || config.TARGET_USERNAME === 'her_username_here') {
        console.log('\n❌ ERROR: Please set TARGET_USERNAME in the .env file!');
        console.log('   Open c:\\reel_tracker\\.env and replace "her_username_here" with the actual username.\n');
        process.exit(1);
    }

    if (config.REEL_COUNT < 1 || config.REEL_COUNT > 1000) {
        console.log('\n⚠️  WARNING: REEL_COUNT should be between 1 and 1000. Setting to 50.\n');
        config.REEL_COUNT = 50;
    }

    if (config.MIN_DELAY >= config.MAX_DELAY) {
        console.log('\n⚠️  WARNING: MIN_DELAY should be less than MAX_DELAY. Using defaults.\n');
        config.MIN_DELAY = 3000;
        config.MAX_DELAY = 7000;
    }

    // ASCII art header  
    console.log('\n');
    console.log('  ╔══════════════════════════════════════════════════╗');
    console.log('  ║           🎬  INSTAGRAM REEL TRACKER  🎬        ║');
    console.log('  ║     Find reels liked by your special someone    ║');
    console.log('  ╚══════════════════════════════════════════════════╝');
    console.log('\n');

    try {
        const results = await scrapeReels(config);

        if (results.length > 0) {
            log(`\nRun "npm run dashboard" to view results in your browser!`, 'info');
        }
    } catch (error) {
        log(`Fatal error: ${error.message}`, 'error');
        console.error(error);
        process.exit(1);
    }
}

main();
