const express = require('express');
const bodyParser = require('body-parser');
const shortid = require('shortid');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const db = new sqlite3.Database('./database.db', (err) => {
    if (err) console.error(err.message);
    else {
        db.run(`CREATE TABLE IF NOT EXISTS urls (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            original_url TEXT NOT NULL,
            short_code TEXT NOT NULL UNIQUE,
            clicks INTEGER DEFAULT 0
        )`);
    }
});

app.get('/', (req, res) => {
    res.render('index');
});

app.post('/shorten', (req, res) => {
    const { original_url } = req.body;
    if (!original_url) return res.status(400).json({ error: 'Please provide a URL' });
    const short_code = shortid.generate();
    db.run(
        'INSERT INTO urls (original_url, short_code) VALUES (?, ?)',
        [original_url, short_code],
        function (err) {
            if (err) return res.status(500).json({ error: 'Error saving URL' });
            res.json({ short_url: `http://localhost:${PORT}/${short_code}` });
        }
    );
});

app.get('/dashboard', (req, res) => {
    db.all('SELECT * FROM urls ORDER BY clicks DESC', [], (err, rows) => {
        if (err) return res.status(500).send('Error fetching URLs');
        res.render('dashboard', { urls: rows });
    });
});

app.get('/:code', (req, res) => {
    const { code } = req.params;
    db.get('SELECT * FROM urls WHERE short_code = ?', [code], (err, row) => {
        if (err) return res.status(500).send('Database error');
        if (!row) return res.status(404).send('URL not found');
        db.run('UPDATE urls SET clicks = clicks + 1 WHERE short_code = ?', [code]);
        res.redirect(row.original_url);
    });
});

app.listen(PORT, () => {
    console.log(`TinyURLite running on http://localhost:${PORT}`);
});
