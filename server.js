const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Data file path
const DATA_FILE = path.join(__dirname, 'data', 'kanban-data.json');

// Ensure data directory exists
async function ensureDataDirectory() {
    try {
        await fs.access(path.join(__dirname, 'data'));
    } catch {
        await fs.mkdir(path.join(__dirname, 'data'));
    }
}

// Read kanban data from file
async function readKanbanData() {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // If file doesn't exist or is invalid, return default structure
        return {
            columns: [
                { id: 'todo', title: 'To Do', cards: [] },
                { id: 'inprogress', title: 'In Progress', cards: [] },
                { id: 'done', title: 'Done', cards: [] }
            ]
        };
    }
}

// Write kanban data to file
async function writeKanbanData(data) {
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
}

// Routes

// Get all kanban data
app.get('/api/kanban', async (req, res) => {
    try {
        const data = await readKanbanData();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read kanban data' });
    }
});

// Update kanban data
app.post('/api/kanban', async (req, res) => {
    try {
        const newData = req.body;
        await writeKanbanData(newData);
        res.json({ message: 'Kanban data updated successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update kanban data' });
    }
});

// Initialize the app
async function init() {
    await ensureDataDirectory();
    console.log('Kanban Todo App server starting on port', PORT);
}

init();

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});