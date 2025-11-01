const express = require('express');
const app = express();

app.use(express.static('.'));
app.use(express.json());

// Mock Jackett bypass - no external dependencies
app.get('/api/search', (req, res) => {
    const { q } = req.query;
    const mockResults = [
        {
            title: `${q} (2023) 1080p BluRay`,
            size: '2.1 GB',
            seeders: 150,
            magnet: 'magnet:?xt=urn:btih:sample1',
            tracker: '1337x'
        },
        {
            title: `${q} (2023) 720p WEB-DL`,
            size: '1.2 GB', 
            seeders: 89,
            magnet: 'magnet:?xt=urn:btih:sample2',
            tracker: 'RARBG'
        }
    ];
    res.json({ results: mockResults });
});

app.listen(3000, () => {
    console.log('🎬 Diggz Streamer (Bypass Mode): http://localhost:3000');
    console.log('✅ No Jackett required - using mock data');
});