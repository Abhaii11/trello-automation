let uploadedCards = [];
let selectedMembers = [];
let boardLists = [];
let boardMembers = [];

/**
 * Load user's boards on page load (preload)
 */
window.addEventListener('load', () => {
    console.log('Page loaded - preloading boards...');
    loadUserBoards();
    setupEventListeners();
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    if (uploadArea && fileInput) {
        uploadArea.addEventListener('click', () => fileInput.click());
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('drag-over');
        });
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
            if (e.dataTransfer.files.length > 0) {
                handleFileUpload(e.dataTransfer.files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFileUpload(e.target.files[0]);
            }
        });
    }
}

/**
 * Load user's available boards (preload)
 */
async function loadUserBoards() {
    try {
        const select = document.getElementById('boardSelect');
        if (!select) return;

        select.innerHTML = '<option value="">Loading boards...</option>';

        const response = await fetch('/api/boards');
        const data = await response.json();

        if (!data.success) {
            console.error('Error loading boards:', data.error);
            select.innerHTML = '<option value="">Error loading boards</option>';
            return;
        }

        select.innerHTML = '<option value="">-- Select a board --</option>';
        
        if (data.boards.length === 0) {
            select.innerHTML += '<option value="">No boards found</option>';
            return;
        }

        // Add boards to dropdown
        data.boards
            .filter(b => !b.closed)
            .forEach(board => {
                const option = document.createElement('option');
                option.value = board.id;
                option.textContent = board.name;
                select.appendChild(option);
            });

        console.log(`Loaded ${data.boards.length} boards`);
    } catch (error) {
        console.error('Error loading boards:', error);
        const select = document.getElementById('boardSelect');
        if (select) {
            select.innerHTML = '<option value="">Error loading boards</option>';
        }
    }
}

/**
 * Handle board selection from dropdown
 */
document.addEventListener('change', (e) => {
    if (e.target.id === 'boardSelect' && e.target.value) {
        document.getElementById('boardId').value = e.target.value;
    }
});

/**
 * Switch between File Upload and Paste tabs
 */
function switchUploadTab(e, tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.add('active');
    e.target.classList.add('active');
}

/**
 * Process issues from pasted text
 */
function processIssuesFromText() {
    const textarea = document.getElementById('issuesTextarea');
    const text = textarea.value.trim();

    if (!text) {
        alert('Please paste some issues');
        return;
    }

    // Split by newlines and create cards
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    
    if (lines.length === 0) {
        alert('No valid issues found');
        return;
    }

    uploadedCards = lines.map((line, index) => ({
        name: line.trim(),
        description: '',
        memberIds: [],
        due: null,
        labels: [],
        priority: null,
        _source: 'paste'
    }));

    // Show preview
    showPastedIssuesPreview(uploadedCards);
}

/**
 * Show preview of pasted issues with member names
 */
function showPastedIssuesPreview(cards) {
    document.getElementById('fileName').textContent = `${cards.length} issues from text`;
    document.getElementById('totalCards').textContent = cards.length;
    document.getElementById('validCards').textContent = cards.length;

    const tbody = document.getElementById('previewBody');
    tbody.innerHTML = '';

    cards.slice(0, 10).forEach((card, index) => {
        // Get member names from boardMembers
        const memberNames = card.memberIds
            .map(id => boardMembers.find(m => m.id === id)?.fullName || id)
            .join(', ');

        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${escapeHtml(card.name)}</strong></td>
            <td>${escapeHtml(card.description?.substring(0, 30) || '')}</td>
            <td>${memberNames || '-'}</td>
            <td>${card.labels?.join(', ') || '-'}</td>
        `;
    });

    if (cards.length > 10) {
        const row = tbody.insertRow();
        row.innerHTML = `<td colspan="5" style="text-align: center; color: #999;">... and ${cards.length - 10} more</td>`;
    }

    document.getElementById('filePreview').classList.remove('hidden');
    document.getElementById('errorsList').classList.add('hidden');
    updateReviewSection();
}

/**
 * Load board info and populate lists/members/labels/power-ups
 */
async function loadBoardInfo() {
    const boardId = document.getElementById('boardId').value.trim();
    
    if (!boardId) {
        alert('Please enter a Board ID');
        return;
    }

    try {
        const response = await fetch(`/api/board/${boardId}`);
        const data = await response.json();

        if (!data.success) {
            alert('Error: ' + data.error);
            return;
        }

        boardLists = data.lists;
        boardMembers = data.members;

        // Populate lists
        const listSelect = document.getElementById('listId');
        listSelect.innerHTML = '<option value="">Select a list...</option>';
        data.lists.forEach(list => {
            const option = document.createElement('option');
            option.value = list.id;
            option.textContent = list.name;
            listSelect.appendChild(option);
        });

        // Populate members
        const membersList = document.getElementById('membersList');
        membersList.innerHTML = '';
        data.members.forEach(member => {
            const div = document.createElement('div');
            div.className = 'checkbox-item';
            div.innerHTML = `
                <input type="checkbox" id="member_${member.id}" value="${member.id}" onchange="updateReviewSection()">
                <label for="member_${member.id}">${member.fullName || member.username}</label>
            `;
            membersList.appendChild(div);
        });

        // Show board stats
        document.getElementById('boardStats').textContent = 
            `Lists: ${data.lists.length} | Members: ${data.members.length}`;

        // Show board info section
        document.getElementById('boardInfo').classList.remove('hidden');
    } catch (error) {
        alert('Error loading board: ' + error.message);
    }
}

/**
 * Handle file upload
 */
async function handleFileUpload(file) {
    const extension = file.name.split('.').pop().toLowerCase();

    if (!['csv', 'json'].includes(extension)) {
        alert('Please upload a CSV or JSON file');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
        const uploadArea = document.getElementById('uploadArea');
        uploadArea.innerHTML = '<div class="loading" style="margin: 0 auto;"></div>';

        const response = await fetch('/api/parse-file', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!data.success) {
            uploadArea.innerHTML = `
                <div class="upload-icon">❌</div>
                <h3>Error parsing file</h3>
                <p>${data.error}</p>
                <button class="btn btn-secondary" onclick="location.reload()">Try Again</button>
            `;
            return;
        }

        uploadedCards = data.cards;
        showFilePreview(file.name, data);
    } catch (error) {
        const uploadArea = document.getElementById('uploadArea');
        uploadArea.innerHTML = `
            <div class="upload-icon">❌</div>
            <h3>Upload failed</h3>
            <p>${error.message}</p>
            <button class="btn btn-secondary" onclick="location.reload()">Try Again</button>
        `;
    }
}

/**
 * Show file preview with member names
 */
function showFilePreview(fileName, data) {
    document.getElementById('fileName').textContent = fileName;
    document.getElementById('totalCards').textContent = data.totalParsed;
    document.getElementById('validCards').textContent = data.validCount;

    const tbody = document.getElementById('previewBody');
    tbody.innerHTML = '';

    data.cards.slice(0, 10).forEach((card, index) => {
        // Get member names from boardMembers
        const memberNames = card.memberIds
            .map(id => boardMembers.find(m => m.id === id)?.fullName || id)
            .join(', ');

        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${escapeHtml(card.name)}</strong></td>
            <td>${escapeHtml(card.description?.substring(0, 30) || '')}</td>
            <td>${memberNames || '-'}</td>
            <td>${card.labels?.join(', ') || '-'}</td>
        `;
    });

    if (data.cards.length > 10) {
        const row = tbody.insertRow();
        row.innerHTML = `<td colspan="5" style="text-align: center; color: #999;">... and ${data.cards.length - 10} more</td>`;
    }

    // Show errors if any
    if (data.errors && data.errors.length > 0) {
        const errorsDiv = document.getElementById('errorsList');
        errorsDiv.classList.remove('hidden');
        errorsDiv.innerHTML = '<h4>Parsing Errors:</h4>';
        data.errors.slice(0, 5).forEach(err => {
            const div = document.createElement('div');
            div.className = 'error-item';
            div.textContent = `Row ${err.row}: ${err.error}`;
            errorsDiv.appendChild(div);
        });
        if (data.errors.length > 5) {
            const div = document.createElement('div');
            div.className = 'error-item';
            div.textContent = `... and ${data.errors.length - 5} more errors`;
            errorsDiv.appendChild(div);
        }
    }

    document.getElementById('filePreview').classList.remove('hidden');
    updateReviewSection();
}

/**
 * Update review section
 */
function updateReviewSection() {
    const listId = document.getElementById('listId').value;
    const listText = document.querySelector(`#listId option[value="${listId}"]`)?.textContent || 'Not selected';
    
    // Only select member checkboxes (from membersList)
    selectedMembers = Array.from(document.querySelectorAll('#membersList input:checked'))
        .map(cb => cb.value);

    document.getElementById('reviewList').textContent = listText;
    document.getElementById('reviewCardCount').textContent = uploadedCards.length;
    document.getElementById('reviewMembers').textContent = selectedMembers.length > 0 
        ? selectedMembers.length + ' members' 
        : 'None (optional)';

    const reviewSection = document.getElementById('reviewSection');
    if (uploadedCards.length > 0 && listId) {
        reviewSection.classList.remove('hidden');
    }
}

/**
 * Create cards
 */
async function createCards() {
    const listId = document.getElementById('listId').value;
    
    if (!listId) {
        alert('Please select a target list');
        return;
    }

    if (uploadedCards.length === 0) {
        alert('No cards to create');
        return;
    }

    // Prepare cards with selected members
    const cardsToCreate = uploadedCards.map(card => {
        return {
            name: card.name || 'Untitled Card',
            description: card.description || '',
            memberIds: selectedMembers.length > 0 ? selectedMembers : (card.memberIds || []),
            due: card.due || null,
            priority: card.priority || null
        };
    });

    try {
        // Hide review section and show progress
        document.getElementById('reviewSection').classList.add('hidden');
        document.getElementById('progressSection').classList.remove('hidden');

        const response = await fetch('/api/create-cards', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                listId,
                cards: cardsToCreate,
                operationId: 'op_' + Date.now()
            })
        });

        const data = await response.json();

        if (!data.success) {
            alert('Error: ' + data.error);
            document.getElementById('progressSection').classList.add('hidden');
            document.getElementById('reviewSection').classList.remove('hidden');
            return;
        }

        const operationId = data.operationId;
        await monitorProgress(operationId);
    } catch (error) {
        alert('Error creating cards: ' + error.message);
        document.getElementById('progressSection').classList.add('hidden');
        document.getElementById('reviewSection').classList.remove('hidden');
    }
}

/**
 * Monitor operation progress
 */
async function monitorProgress(operationId) {
    const pollInterval = setInterval(async () => {
        try {
            const response = await fetch(`/api/operation/${operationId}`);
            const operation = await response.json();

            if (operation.success) {
                const op = operation;
                
                // Update progress bar
                const percentage = op.percentage || 0;
                document.getElementById('progressFill').style.width = percentage + '%';
                document.getElementById('progressPercentage').textContent = percentage + '%';
                document.getElementById('progressCounter').textContent = 
                    `${op.processed || 0}/${op.total || uploadedCards.length}`;

                // Check if completed
                if (op.status === 'completed' || op.status === 'failed') {
                    clearInterval(pollInterval);
                    showResults(op);
                }
            }
        } catch (error) {
            console.error('Error monitoring progress:', error);
        }
    }, 500);
}

/**
 * Show results
 */
function showResults(operation) {
    const resultsContainer = document.getElementById('resultsContainer');
    resultsContainer.classList.remove('hidden');

    document.getElementById('successCount').textContent = operation.successful || 0;
    document.getElementById('errorCount').textContent = operation.failed || 0;

    // Show errors if any
    if (operation.errors && operation.errors.length > 0) {
        const errorDetails = document.getElementById('errorDetails');
        errorDetails.classList.remove('hidden');
        errorDetails.innerHTML = '<h4>Failed Cards:</h4>';
        
        operation.errors.slice(0, 10).forEach(err => {
            const div = document.createElement('div');
            div.className = 'error-item';
            div.innerHTML = `
                <strong>${escapeHtml(err.cardName)}</strong>: ${escapeHtml(err.error)}
            `;
            errorDetails.appendChild(div);
        });

        if (operation.errors.length > 10) {
            const div = document.createElement('div');
            div.className = 'error-item';
            div.textContent = `... and ${operation.errors.length - 10} more errors`;
            errorDetails.appendChild(div);
        }
    }

    // Update progress bar
    const totalPercentage = Math.round(((operation.successful + operation.failed) / operation.total) * 100);
    document.getElementById('progressFill').style.width = totalPercentage + '%';
    document.getElementById('progressPercentage').textContent = totalPercentage + '%';
}

/**
 * Switch tabs
 */
function switchTab(e, tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.add('active');
    e.target.classList.add('active');
}

/**
 * Download sample file
 */
function downloadSample(format) {
    let content, filename, type;

    if (format === 'csv') {
        content = `name,description,memberIds,due,labels,priority
"Bug: Login form not responsive","The login form doesn't work on mobile","member1Id,member2Id","2024-06-30","bug,urgent","high"
"Feature: Dark mode","Implement dark mode toggle","member1Id","2024-07-15","feature,enhancement",""
"Task: Database migration","Migrate from MySQL to PostgreSQL","member2Id,member3Id","2024-06-20","task",""`;
        filename = 'trello-cards-sample.csv';
        type = 'text/csv';
    } else {
        content = `[
  {
    "name": "Bug: Login form not responsive",
    "description": "The login form doesn't work on mobile",
    "memberIds": ["member1Id", "member2Id"],
    "due": "2024-06-30",
    "labels": ["bug", "urgent"],
    "priority": "high"
  },
  {
    "name": "Feature: Dark mode",
    "description": "Implement dark mode toggle",
    "memberIds": ["member1Id"],
    "due": "2024-07-15",
    "labels": ["feature", "enhancement"]
  }
]`;
        filename = 'trello-cards-sample.json';
        type = 'application/json';
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

/**
 * Reset form
 */
function resetForm() {
    uploadedCards = [];
    selectedMembers = [];
    document.getElementById('fileInput').value = '';
    document.getElementById('filePreview').classList.add('hidden');
    document.getElementById('reviewSection').classList.add('hidden');
    document.getElementById('progressSection').classList.add('hidden');
    document.getElementById('resultsContainer').classList.add('hidden');
    document.getElementById('errorDetails').classList.add('hidden');
    
    const uploadArea = document.getElementById('uploadArea');
    if (uploadArea) {
        uploadArea.innerHTML = `
            <div class="upload-icon">📁</div>
            <h3>Drop your file here</h3>
            <p>Supports CSV and JSON files (up to 50MB)</p>
            <button class="btn btn-secondary" onclick="document.getElementById('fileInput').click()">Choose File</button>
        `;
    }
}

/**
 * Escape HTML for security
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
