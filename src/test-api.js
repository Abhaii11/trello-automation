/**
 * Test script to verify Trello API connection and test bulk card creation
 * Run with: npm test
 */

require('dotenv').config();
const TrelloAPI = require('./trello-api');
const logger = require('./logger');

async function runTests() {
  // Check environment variables
  if (!process.env.TRELLO_API_KEY || !process.env.TRELLO_API_TOKEN) {
    logger.error('❌ Missing TRELLO_API_KEY or TRELLO_API_TOKEN in .env file');
    process.exit(1);
  }

  const trelloAPI = new TrelloAPI(
    process.env.TRELLO_API_KEY,
    process.env.TRELLO_API_TOKEN,
    process.env.TRELLO_BASE_URL || 'https://api.trello.com/1'
  );

  logger.info('🧪 Starting Trello API tests...\n');

  try {
    // Test 1: Fetch board info
    logger.info('Test 1: Fetching board info...');
    const boardId = process.env.TEST_BOARD_ID;
    if (!boardId) {
      logger.warn('⚠️  TEST_BOARD_ID not set in .env, skipping board tests');
      logger.info('Set TEST_BOARD_ID, TEST_LIST_ID in .env to test card creation');
    } else {
      const lists = await trelloAPI.getListsInBoard(boardId);
      logger.info(`✓ Found ${lists.length} lists`);
      lists.forEach(list => logger.info(`  - ${list.name} (${list.id})`));

      const members = await trelloAPI.getMembersInBoard(boardId);
      logger.info(`✓ Found ${members.length} members`);
      members.forEach(member => logger.info(`  - ${member.fullName} (${member.id})`));

      // Test 2: Create single card
      logger.info('\nTest 2: Creating single test card...');
      const testCard = {
        name: 'Test Card - ' + new Date().toISOString(),
        description: 'This is a test card created by automation script'
      };
      
      const testListId = process.env.TEST_LIST_ID;
      if (testListId) {
        const result = await trelloAPI.createCard(testListId, testCard);
        if (result.success) {
          logger.info(`✓ Card created: ${result.cardUrl}`);
        } else {
          logger.error(`✗ Card creation failed: ${result.error}`);
        }
      }

      // Test 3: Bulk create cards
      logger.info('\nTest 3: Bulk creating test cards...');
      const bulkCards = [
        { name: 'Bulk Test 1', description: 'First bulk test card' },
        { name: 'Bulk Test 2', description: 'Second bulk test card' },
        { name: 'Bulk Test 3', description: 'Third bulk test card' }
      ];

      if (testListId) {
        const bulkResult = await trelloAPI.createCardsBulk(
          testListId,
          bulkCards,
          (progress) => {
            logger.info(`  Progress: ${progress.percentage}% (${progress.processed}/${progress.processed + progress.failed})`);
          }
        );
        logger.info(`✓ Bulk creation completed: ${bulkResult.successful}/${bulkResult.total} successful`);
        if (bulkResult.errors.length > 0) {
          logger.error('Errors:', bulkResult.errors);
        }
      }
    }

    logger.info('\n✅ All tests completed!');
    logger.info('\n📋 Next steps:');
    logger.info('1. Set TEST_BOARD_ID and TEST_LIST_ID in .env file');
    logger.info('2. Run "npm test" to test card creation');
    logger.info('3. Run "npm start" to start the web server');
    logger.info('4. Navigate to http://localhost:3000 to use the UI');

  } catch (error) {
    logger.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

runTests();
