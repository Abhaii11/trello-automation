const fs = require('fs');
const csvParser = require('csv-parser');
const logger = require('./logger');

/**
 * Parse CSV file with issues
 * Expected columns: name, description, memberIds, due, labels, priority
 */
async function parseCSVFile(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];

    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (row, index) => {
        try {
          const card = parseCardRow(row);
          if (card) results.push(card);
        } catch (error) {
          errors.push({ row: index + 1, error: error.message });
        }
      })
      .on('end', () => {
        logger.info(`Parsed ${results.length} cards from CSV (${errors.length} errors)`);
        if (errors.length > 0) {
          logger.warn('Parsing errors:', errors);
        }
        resolve({
          success: true,
          cards: results,
          errors,
          totalRows: results.length + errors.length
        });
      })
      .on('error', (error) => {
        logger.error('CSV parsing error:', error.message);
        reject(error);
      });
  });
}

/**
 * Parse JSON file with issues
 */
async function parseJSONFile(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const jsonData = JSON.parse(data);
    const cards = Array.isArray(jsonData) ? jsonData : [jsonData];

    const results = cards.map((row, index) => {
      try {
        return parseCardRow(row);
      } catch (error) {
        logger.warn(`Error parsing row ${index}:`, error.message);
        return null;
      }
    }).filter(card => card !== null);

    logger.info(`Parsed ${results.length} cards from JSON`);
    return {
      success: true,
      cards: results,
      totalRows: cards.length
    };
  } catch (error) {
    logger.error('JSON parsing error:', error.message);
    throw error;
  }
}

/**
 * Parse a single card row
 */
function parseCardRow(row) {
  // Required: name
  if (!row.name || typeof row.name !== 'string' || row.name.trim() === '') {
    throw new Error('Missing or invalid "name" field');
  }

  const card = {
    name: row.name.trim(),
    description: row.description || row.desc || '',
    memberIds: parseMemberIds(row.memberIds || row.members || ''),
    due: row.due || null,
    labels: row.labels ? row.labels.split(',').map(l => l.trim()) : [],
    priority: row.priority || null
  };

  return card;
}

/**
 * Parse member IDs from string
 * Supports: "id1,id2,id3" or "id1; id2; id3"
 */
function parseMemberIds(memberString) {
  if (!memberString || typeof memberString !== 'string') return [];
  
  return memberString
    .split(/[,;]/)
    .map(id => id.trim())
    .filter(id => id.length > 0);
}

/**
 * Validate cards before bulk creation
 */
function validateCards(cards) {
  const errors = [];

  cards.forEach((card, index) => {
    if (!card.name || card.name.trim() === '') {
      errors.push({ index, error: 'Missing card name' });
    }
    if (card.name && card.name.length > 511) {
      errors.push({ index, error: 'Card name exceeds 511 characters' });
    }
    if (card.description && card.description.length > 16384) {
      errors.push({ index, error: 'Card description exceeds 16384 characters' });
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    validCards: cards.filter((_, i) => !errors.some(e => e.index === i))
  };
}

module.exports = {
  parseCSVFile,
  parseJSONFile,
  parseCardRow,
  parseMemberIds,
  validateCards
};
