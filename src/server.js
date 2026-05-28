require('dotenv').config();
const express = require('express');
const fileUpload = require('express-fileupload');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const TrelloAPI = require('./trello-api');
const { parseCSVFile, parseJSONFile, validateCards } = require('./csv-parser');
const logger = require('./logger');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  abortOnLimit: true
}));

// Initialize Trello API
const trelloAPI = new TrelloAPI(
  process.env.TRELLO_API_KEY,
  process.env.TRELLO_API_TOKEN,
  process.env.TRELLO_BASE_URL || 'https://api.trello.com/1'
);

// Store active operations for progress tracking
const activeOperations = new Map();

/**
 * Route: Health check
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

/**
 * Route: Get user's boards
 */
app.get('/api/boards', async (req, res) => {
  try {
    const boards = await trelloAPI.getUserBoards();
    res.json({
      success: true,
      boards: boards.map(b => ({ id: b.id, name: b.name, closed: b.closed }))
    });
  } catch (error) {
    logger.error('Error fetching boards:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Route: Get board info (lists and members)
 */
app.get('/api/board/:boardId', async (req, res) => {
  try {
    const { boardId } = req.params;
    const [lists, members] = await Promise.all([
      trelloAPI.getListsInBoard(boardId),
      trelloAPI.getMembersInBoard(boardId)
    ]);

    res.json({
      success: true,
      boardId,
      lists: lists.map(l => ({ id: l.id, name: l.name, closed: l.closed })),
      members: members.map(m => ({ id: m.id, fullName: m.fullName, username: m.username }))
    });
  } catch (error) {
    logger.error('Error fetching board info:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Route: Parse uploaded file
 */
app.post('/api/parse-file', async (req, res) => {
  try {
    if (!req.files || !req.files.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const file = req.files.file;
    const fileExt = path.extname(file.name).toLowerCase();
    const tempPath = path.join(__dirname, '../temp', file.md5 + fileExt);

    // Create temp directory if doesn't exist
    const tempDir = path.dirname(tempPath);
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    // Save file temporarily
    await file.mv(tempPath);

    let parseResult;
    if (fileExt === '.csv') {
      parseResult = await parseCSVFile(tempPath);
    } else if (fileExt === '.json') {
      parseResult = await parseJSONFile(tempPath);
    } else {
      fs.unlinkSync(tempPath);
      return res.status(400).json({ 
        success: false, 
        error: 'Unsupported file type. Use CSV or JSON' 
      });
    }

    // Validate cards
    const validation = validateCards(parseResult.cards);

    // Cleanup temp file
    fs.unlinkSync(tempPath);

    res.json({
      success: true,
      cards: validation.validCards,
      totalParsed: parseResult.cards.length,
      validCount: validation.validCards.length,
      errors: validation.errors,
      parseErrors: parseResult.errors || []
    });
  } catch (error) {
    logger.error('File parsing error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Route: Create cards in bulk
 */
app.post('/api/create-cards', async (req, res) => {
  try {
    const { listId, cards, operationId } = req.body;

    if (!listId) {
      return res.status(400).json({ success: false, error: 'Missing listId' });
    }
    if (!cards || !Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ success: false, error: 'No cards provided' });
    }

    const opId = operationId || 'op_' + Date.now();
    
    logger.info(`Starting bulk card creation operation: ${opId}`);

    // Process in background
    const progressHandler = (progress) => {
      activeOperations.set(opId, progress);
      logger.info(`Progress: ${progress.percentage}% (${progress.processed}/${progress.processed + progress.failed})`);
    };

    // Use advanced bulk creation with parallelism
    trelloAPI.createCardsBulkAdvanced({
      listId,
      cardsData: cards,
      parallelRequests: 1, // Keep at 1 to respect rate limits
      onProgress: progressHandler
    })
      .then(result => {
        result.operationId = opId;
        result.status = 'completed';
        activeOperations.set(opId, result);
        logger.info(`Operation ${opId} completed successfully`);
      })
      .catch(error => {
        logger.error(`Operation ${opId} failed:`, error.message);
        activeOperations.set(opId, {
          operationId: opId,
          status: 'failed',
          error: error.message
        });
      });

    // Return operation ID immediately
    res.json({
      success: true,
      operationId: opId,
      message: 'Bulk operation started',
      cardsCount: cards.length
    });
  } catch (error) {
    logger.error('Bulk creation error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Route: Get operation progress
 */
app.get('/api/operation/:operationId', (req, res) => {
  const { operationId } = req.params;
  const operation = activeOperations.get(operationId);

  if (!operation) {
    return res.status(404).json({ 
      success: false, 
      error: 'Operation not found' 
    });
  }

  res.json({
    success: true,
    operationId,
    ...operation
  });
});

/**
 * Route: Create cards synchronously (smaller batches)
 */
app.post('/api/create-cards-sync', async (req, res) => {
  try {
    const { listId, cards } = req.body;

    if (!listId) {
      return res.status(400).json({ success: false, error: 'Missing listId' });
    }
    if (!cards || !Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ success: false, error: 'No cards provided' });
    }

    logger.info(`Starting sync bulk card creation: ${cards.length} cards`);

    const results = await trelloAPI.createCardsBulk(listId, cards);
    
    res.json({
      success: true,
      ...results
    });
  } catch (error) {
    logger.error('Sync bulk creation error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Route: Serve upload page
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Trello Automation Server running on http://localhost:${PORT}`);
  logger.info(`API Key: ${process.env.TRELLO_API_KEY ? '✓ Set' : '✗ Missing'}`);
  logger.info(`API Token: ${process.env.TRELLO_API_TOKEN ? '✓ Set' : '✗ Missing'}`);
});

module.exports = app;
