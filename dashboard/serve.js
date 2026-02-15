const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

const RESULTS_PATH = path.join(__dirname, '..', 'results', 'liked_reels.json');
const DASHBOARD_DIR = path.join(__dirname);

// Serve static dashboard files
app.use(express.static(DASHBOARD_DIR));

// API endpoint to serve results JSON
app.get('/api/results', (req, res) => {
    try {
        if (fs.existsSync(RESULTS_PATH)) {
            const data = fs.readFileSync(RESULTS_PATH, 'utf-8');
            res.json(JSON.parse(data));
        } else {
            res.json([]);
        }
    } catch (err) {
        console.error('Error reading results:', err.message);
        res.json([]);
    }
});

// Serve dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(DASHBOARD_DIR, 'index.html'));
});

app.listen(PORT, () => {
    console.log('\n');
    console.log('  ╔══════════════════════════════════════════════════╗');
    console.log('  ║        🎯  REEL TRACKER DASHBOARD  🎯           ║');
    console.log(`  ║        http://localhost:${PORT}                   ║`);
    console.log('  ╚══════════════════════════════════════════════════╝');
    console.log('\n');
    console.log('  Open the URL above in your browser to view results.');
    console.log('  Press Ctrl+C to stop the server.\n');
});
