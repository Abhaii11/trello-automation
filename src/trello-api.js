const axios = require('axios');
const logger = require('./logger');

class TrelloAPI {
  constructor(apiKey, apiToken, baseUrl) {
    this.apiKey = apiKey;
    this.apiToken = apiToken;
    this.baseUrl = baseUrl;
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: 10000,
      params: {
        key: apiKey,
        token: apiToken
      }
    });
  }

  /**
   * Get all user's boards
   */
  async getUserBoards() {
    try {
      const response = await this.client.get('/members/me/boards');
      logger.info(`Retrieved ${response.data.length} boards`);
      return response.data;
    } catch (error) {
      logger.error('Error fetching user boards:', error.message);
      throw error;
    }
  }

  /**
   * Get all lists in a board
   */
  async getListsInBoard(boardId) {
    try {
      const response = await this.client.get(`/boards/${boardId}/lists`);
      logger.info(`Retrieved ${response.data.length} lists from board ${boardId}`);
      return response.data;
    } catch (error) {
      logger.error(`Error fetching lists for board ${boardId}:`, error.message);
      throw error;
    }
  }

  /**
   * Get all members in a board
   */
  async getMembersInBoard(boardId) {
    try {
      const response = await this.client.get(`/boards/${boardId}/members`);
      logger.info(`Retrieved ${response.data.length} members from board ${boardId}`);
      return response.data;
    } catch (error) {
      logger.error(`Error fetching members for board ${boardId}:`, error.message);
      throw error;
    }
  }



  /**
   * Create a single card
   */
  async createCard(listId, cardData, retryCount = 0) {
    try {
      const payload = {
        name: cardData.name || 'Untitled Card',
        desc: cardData.description || '',
        pos: 'bottom',
        idMembers: cardData.memberIds || []
      };

      // Add optional fields
      if (cardData.due) {
        payload.due = cardData.due;
      }
      
      if (cardData.priority) {
        payload.priority = cardData.priority;
      }

      logger.info(`Creating card with payload: name=${payload.name}, members=${JSON.stringify(payload.idMembers)}`);

      const response = await this.client.post(`/lists/${listId}/cards`, payload);
      logger.info(`Card created: ${response.data.id} - ${response.data.name}`);
      
      return {
        success: true,
        cardId: response.data.id,
        cardUrl: response.data.url,
        data: response.data
      };
    } catch (error) {
      const maxRetries = process.env.MAX_RETRIES || 3;
      
      if (retryCount < maxRetries && this.isRetryableError(error)) {
        const delayMs = (process.env.RETRY_DELAY_MS || 1000) * (retryCount + 1);
        logger.warn(`Retrying card creation (attempt ${retryCount + 1}/${maxRetries}) after ${delayMs}ms`);
        await this.delay(delayMs);
        return this.createCard(listId, cardData, retryCount + 1);
      }

      logger.error(`Error creating card "${cardData.name}":`, error.message);
      return {
        success: false,
        error: error.message,
        data: cardData
      };
    }
  }

  /**
   * Bulk create cards with rate limiting
   */
  async createCardsBulk(listId, cardsData, onProgress = null) {
    logger.info(`Starting bulk card creation: ${cardsData.length} cards to list ${listId}`);
    
    const results = {
      total: cardsData.length,
      successful: 0,
      failed: 0,
      errors: [],
      cards: []
    };

    const batchDelayMs = process.env.BATCH_DELAY_MS || 100;

    for (let i = 0; i < cardsData.length; i++) {
      try {
        const cardResult = await this.createCard(listId, cardsData[i]);
        results.cards.push(cardResult);

        if (cardResult.success) {
          results.successful++;
        } else {
          results.failed++;
          results.errors.push({
            index: i,
            cardName: cardsData[i].name,
            error: cardResult.error
          });
        }

        // Progress callback
        if (onProgress) {
          onProgress({
            processed: i + 1,
            successful: results.successful,
            failed: results.failed,
            percentage: Math.round(((i + 1) / cardsData.length) * 100)
          });
        }

        // Rate limiting - delay between requests
        if (i < cardsData.length - 1) {
          await this.delay(batchDelayMs);
        }
      } catch (error) {
        logger.error(`Unexpected error at index ${i}:`, error.message);
        results.failed++;
        results.errors.push({
          index: i,
          cardName: cardsData[i].name,
          error: 'Unexpected error: ' + error.message
        });
      }
    }

    logger.info(`Bulk creation completed: ${results.successful} successful, ${results.failed} failed`);
    return results;
  }

  /**
   * Bulk create cards with advanced options
   */
  async createCardsBulkAdvanced(options) {
    const {
      listId,
      cardsData,
      parallelRequests = 1,
      onProgress = null
    } = options;

    logger.info(`Starting advanced bulk creation: ${cardsData.length} cards with parallelism ${parallelRequests}`);

    const results = {
      total: cardsData.length,
      successful: 0,
      failed: 0,
      errors: [],
      cards: [],
      startTime: new Date(),
      endTime: null
    };

    // Process in parallel batches with rate limiting
    for (let i = 0; i < cardsData.length; i += parallelRequests) {
      const batch = cardsData.slice(i, i + parallelRequests);
      const batchPromises = batch.map(cardData => this.createCard(listId, cardData));

      const batchResults = await Promise.allSettled(batchPromises);

      for (let j = 0; j < batchResults.length; j++) {
        const result = batchResults[j];
        const cardIndex = i + j;

        if (result.status === 'fulfilled') {
          results.cards.push(result.value);
          if (result.value.success) {
            results.successful++;
          } else {
            results.failed++;
            results.errors.push({
              index: cardIndex,
              cardName: cardsData[cardIndex].name,
              error: result.value.error
            });
          }
        } else {
          results.failed++;
          results.errors.push({
            index: cardIndex,
            cardName: cardsData[cardIndex].name,
            error: result.reason?.message || 'Unknown error'
          });
        }
      }

      if (onProgress) {
        onProgress({
          processed: Math.min(i + parallelRequests, cardsData.length),
          successful: results.successful,
          failed: results.failed,
          percentage: Math.round((Math.min(i + parallelRequests, cardsData.length) / cardsData.length) * 100)
        });
      }

      // Rate limiting between batches
      if (i + parallelRequests < cardsData.length) {
        await this.delay(200);
      }
    }

    results.endTime = new Date();
    results.duration = (results.endTime - results.startTime) / 1000;
    logger.info(`Advanced bulk creation completed in ${results.duration}s: ${results.successful} successful, ${results.failed} failed`);
    return results;
  }

  /**
   * Assign members to a card
   */
  async assignMembersToCard(cardId, memberIds) {
    try {
      const promises = memberIds.map(memberId =>
        this.client.post(`/cards/${cardId}/idMembers`, { value: memberId })
      );
      await Promise.all(promises);
      logger.info(`Assigned ${memberIds.length} members to card ${cardId}`);
      return { success: true, cardId, membersAssigned: memberIds.length };
    } catch (error) {
      logger.error(`Error assigning members to card ${cardId}:`, error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Add label to card
   */
  async addLabelToCard(cardId, labelId) {
    try {
      await this.client.post(`/cards/${cardId}/idLabels`, { value: labelId });
      logger.info(`Added label ${labelId} to card ${cardId}`);
      return { success: true };
    } catch (error) {
      logger.error(`Error adding label to card:`, error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get card details
   */
  async getCard(cardId) {
    try {
      const response = await this.client.get(`/cards/${cardId}`);
      return response.data;
    } catch (error) {
      logger.error(`Error fetching card ${cardId}:`, error.message);
      throw error;
    }
  }

  /**
   * Check if error is retryable
   */
  isRetryableError(error) {
    if (!error.response) return true; // Network error
    const status = error.response.status;
    return status === 429 || status === 500 || status === 502 || status === 503;
  }

  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = TrelloAPI;
