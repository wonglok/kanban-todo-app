// DOM Elements
const kanbanBoard = document.getElementById('kanban-board');
const addColumnBtn = document.getElementById('add-column-btn');

// State
let kanbanData = {
    columns: [
        { id: 'todo', title: 'To Do', cards: [] },
        { id: 'inprogress', title: 'In Progress', cards: [] },
        { id: 'done', title: 'Done', cards: [] }
    ]
};

// Initialize the app
async function init() {
    await loadKanbanData();
    renderKanbanBoard();
    setupEventListeners();
}

// Load kanban data from backend
async function loadKanbanData() {
    try {
        const response = await fetch('/api/kanban');
        if (response.ok) {
            kanbanData = await response.json();
        } else {
            console.error('Failed to load kanban data');
        }
    } catch (error) {
        console.error('Error loading kanban data:', error);
    }
}

// Save kanban data to backend
async function saveKanbanData() {
    try {
        const response = await fetch('/api/kanban', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(kanbanData)
        });
        
        if (!response.ok) {
            throw new Error('Failed to save kanban data');
        }
    } catch (error) {
        console.error('Error saving kanban data:', error);
    }
}

// Render the entire Kanban board
function renderKanbanBoard() {
    kanbanBoard.innerHTML = '';
    
    kanbanData.columns.forEach(column => {
        const columnElement = createColumnElement(column);
        kanbanBoard.appendChild(columnElement);
    });
}

// Create a column element
function createColumnElement(column) {
    const columnEl = document.createElement('div');
    columnEl.className = 'column';
    columnEl.dataset.columnId = column.id;
    
    columnEl.innerHTML = `
        <div class="column-header">
            <span class="column-title">${column.title}</span>
            <span class="card-count">${column.cards.length}</span>
        </div>
        <div class="column-content" data-column-id="${column.id}">
            ${column.cards.map(card => createCardElement(card)).join('')}
        </div>
        <button class="add-card-btn">+ Add Card</button>
    `;
    
    return columnEl;
}

// Create a card element
function createCardElement(card) {
    return `
        <div class="card" draggable="true" data-card-id="${card.id}">
            <div class="card-title">${card.title}</div>
            <div class="card-description">${card.description}</div>
            <div class="card-meta">
                <span>${card.date}</span>
                <span>#{card.id.slice(0, 5)}</span>
            </div>
        </div>
    `;
}

// Setup event listeners
function setupEventListeners() {
    // Add card button event listeners
    document.querySelectorAll('.add-card-btn').forEach(button => {
        button.addEventListener('click', handleAddCard);
    });
    
    // Add column button event listener
    addColumnBtn.addEventListener('click', handleAddColumn);
    
    // Drag and drop events
    setupDragAndDrop();
}

// Setup drag and drop functionality
function setupDragAndDrop() {
    let draggedCard = null;
    let draggedOverColumn = null;
    
    // Card drag events
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
    });
    
    // Column drag over events
    document.querySelectorAll('.column-content').forEach(column => {
        column.addEventListener('dragover', handleDragOver);
        column.addEventListener('dragenter', handleDragEnter);
        column.addEventListener('dragleave', handleDragLeave);
        column.addEventListener('drop', handleDrop);
    });
}

// Handle card drag start
function handleDragStart(e) {
    draggedCard = this;
    setTimeout(() => this.classList.add('dragging'), 0);
    
    // Set data for the drag operation
    e.dataTransfer.setData('text/plain', this.dataset.cardId);
    e.dataTransfer.effectAllowed = 'move';
}

// Handle card drag end
function handleDragEnd() {
    this.classList.remove('dragging');
    draggedCard = null;
}

// Handle drag over column
function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

// Handle drag enter column
function handleDragEnter(e) {
    e.preventDefault();
    if (this !== draggedOverColumn) {
        this.classList.add('drag-over');
        draggedOverColumn = this;
    }
}

// Handle drag leave column
function handleDragLeave() {
    this.classList.remove('drag-over');
}

// Handle drop event
function handleDrop(e) {
    e.preventDefault();
    this.classList.remove('drag-over');
    
    if (draggedCard) {
        const sourceColumnId = draggedCard.closest('.column').dataset.columnId;
        const targetColumnId = this.dataset.columnId;
        
        // Move card from source to target column
        moveCard(sourceColumnId, targetColumnId, draggedCard.dataset.cardId);
    }
    
    draggedOverColumn = null;
}

// Move card between columns
function moveCard(fromColumnId, toColumnId, cardId) {
    const fromColumn = kanbanData.columns.find(col => col.id === fromColumnId);
    const toColumn = kanbanData.columns.find(col => col.id === toColumnId);
    
    if (fromColumn && toColumn) {
        // Find the card
        const cardIndex = fromColumn.cards.findIndex(card => card.id === cardId);
        
        if (cardIndex !== -1) {
            // Remove card from source column
            const [card] = fromColumn.cards.splice(cardIndex, 1);
            
            // Add card to target column
            toColumn.cards.push(card);
            
            // Update the UI
            renderKanbanBoard();
            setupDragAndDrop();
            
            // Save to backend
            saveKanbanData();
        }
    }
}

// Handle adding a new card
function handleAddCard() {
    const columnId = this.closest('.column').dataset.columnId;
    
    // Create a simple prompt for card details
    const title = prompt('Enter card title:');
    if (title) {
        const description = prompt('Enter card description:');
        const date = new Date().toLocaleDateString();
        
        const newCard = {
            id: generateId(),
            title,
            description: description || '',
            date
        };
        
        // Find the column and add the card
        const column = kanbanData.columns.find(col => col.id === columnId);
        if (column) {
            column.cards.push(newCard);
            
            // Update the UI
            renderKanbanBoard();
            setupDragAndDrop();
            
            // Save to backend
            saveKanbanData();
        }
    }
}

// Handle adding a new column
function handleAddColumn() {
    const title = prompt('Enter column title:');
    if (title) {
        const newColumn = {
            id: generateId(),
            title,
            cards: []
        };
        
        kanbanData.columns.push(newColumn);
        
        // Update the UI
        renderKanbanBoard();
        setupDragAndDrop();
        
        // Save to backend
        saveKanbanData();
    }
}

// Generate a simple ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', init);