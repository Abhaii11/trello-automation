# 🚀 Trello Bulk Automation System

A scalable, production-ready automation system for creating hundreds or thousands of Trello cards efficiently using the Trello API.

## Features

✅ **Bulk Card Creation** - Create 100 to 1,000+ cards in minutes  
✅ **Multiple Input Formats** - Support for CSV and JSON files  
✅ **Smart Rate Limiting** - Respects Trello API limits with automatic retry logic  
✅ **Member Assignment** - Automatically assign multiple members to cards  
✅ **Progress Tracking** - Real-time progress monitoring via web UI  
✅ **Error Handling** - Comprehensive error reporting with detailed logs  
✅ **Web Interface** - Intuitive UI for managing bulk operations  
✅ **Scalable Design** - Handles 100-1,000+ cards with parallel processing support  

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│           Web UI (HTML/CSS/JS)                      │
│  File Upload → Preview → Create → Progress         │
└────────────────────┬────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────┐
│        Express.js REST API Server                   │
│  /api/board/:id  /api/parse-file  /api/create-cards│
└────────────────────┬────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────┐
│        Trello API Client Layer                      │
│  Rate Limiting  │  Retry Logic  │  Bulk Processing │
└────────────────────┬────────────────────────────────┘
                     │
              [Trello API (v1)]
              
```

## Quick Start

### Prerequisites

- Node.js 14+ and npm
- Trello account with API access
- A Trello board with at least one list

### 1. Get Trello API Credentials

1. Visit [Trello Developer Console](https://trello.com/app-key)
2. Copy your **API Key**
3. Click "Tokens" and generate a new **API Token**
4. Note your **Board ID** from board URL: `trello.com/b/{BOARD_ID}/...`

### 2. Install & Configure

```bash
# Clone or navigate to the project
cd d:\projects\Trello\trello-automation

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add your credentials
```

**Example .env:**
```
TRELLO_API_KEY=your_api_key_here
TRELLO_API_TOKEN=your_api_token_here
TRELLO_BASE_URL=https://api.trello.com/1
PORT=3000
BATCH_DELAY_MS=100
MAX_RETRIES=3
```

### 3. Test API Connection

```bash
npm test
```

This will:
- Validate your API credentials
- Fetch board lists and members
- Test single and bulk card creation
- Show detailed logs

### 4. Start the Server

```bash
npm start
```

The server runs at `http://localhost:3000`

## Usage Guide

### Step 1: Configure Board

1. Enter your **Board ID**
2. Click "Load Board Info"
3. Select target **List** where cards will be created
4. Optionally select **Members** to assign to all cards

### Step 2: Upload Issues File

Prepare your issues in CSV or JSON format:

**CSV Format:**
```csv
name,description,memberIds,due,labels,priority
"Bug: Login issue","Users cannot login on mobile","member1,member2","2024-06-30","bug,urgent","high"
"Feature: Dark mode","Add dark theme support","member1","2024-07-15","feature",""
```

**JSON Format:**
```json
[
  {
    "name": "Bug: Login issue",
    "description": "Users cannot login on mobile",
    "memberIds": ["member1", "member2"],
    "due": "2024-06-30",
    "labels": ["bug", "urgent"],
    "priority": "high"
  }
]
```

### Step 3: Review & Create

- Preview parsed cards
- Confirm target list and members
- Click "Create Cards"
- Monitor real-time progress

### Step 4: Monitor Progress

- View creation progress percentage
- See successful/failed card count
- Review errors in detail
- Download report (future feature)

## API Endpoints

### GET `/api/health`
Health check endpoint.

**Response:**
```json
{ "status": "ok", "timestamp": "2024-06-15T10:30:00Z" }
```

### GET `/api/board/:boardId`
Fetch board lists and members.

**Response:**
```json
{
  "success": true,
  "boardId": "board123",
  "lists": [
    { "id": "list1", "name": "To Do", "closed": false }
  ],
  "members": [
    { "id": "user1", "fullName": "John Doe", "username": "johndoe" }
  ]
}
```

### POST `/api/parse-file`
Upload and parse CSV/JSON file.

**Request:**
```
Content-Type: multipart/form-data
file: <file>
```

**Response:**
```json
{
  "success": true,
  "cards": [
    {
      "name": "Card name",
      "description": "Description",
      "memberIds": ["user1"],
      "due": "2024-06-30"
    }
  ],
  "validCount": 10,
  "errors": []
}
```

### POST `/api/create-cards`
Start bulk card creation operation.

**Request:**
```json
{
  "listId": "list123",
  "cards": [
    {
      "name": "Card 1",
      "description": "Description",
      "memberIds": ["user1"]
    }
  ],
  "operationId": "op_1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "operationId": "op_1234567890",
  "message": "Bulk operation started",
  "cardsCount": 100
}
```

### GET `/api/operation/:operationId`
Get operation progress.

**Response:**
```json
{
  "success": true,
  "operationId": "op_1234567890",
  "status": "in-progress",
  "processed": 45,
  "successful": 44,
  "failed": 1,
  "percentage": 45,
  "errors": []
}
```

## Advanced Usage

### Programmatic Usage

```javascript
const TrelloAPI = require('./src/trello-api');

const trello = new TrelloAPI(apiKey, apiToken, baseUrl);

// Create single card
const result = await trello.createCard(listId, {
  name: 'My Card',
  description: 'Card description',
  memberIds: ['user1', 'user2']
});

// Bulk create with progress callback
const results = await trello.createCardsBulk(listId, cards, (progress) => {
  console.log(`Progress: ${progress.percentage}%`);
});

// Advanced bulk with parallelism
const results = await trello.createCardsBulkAdvanced({
  listId,
  cardsData: cards,
  parallelRequests: 1,
  onProgress: (progress) => console.log(progress)
});
```

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

ENV NODE_ENV=production
CMD ["node", "src/server.js"]
```

**Build and run:**
```bash
docker build -t trello-automation .
docker run -p 3000:3000 \
  -e TRELLO_API_KEY=xxx \
  -e TRELLO_API_TOKEN=xxx \
  trello-automation
```

### Rate Limiting Strategy

Trello API limits: ~10 requests per second per token

**Current Implementation:**
- Default batch delay: 100ms between requests
- Automatic retry with exponential backoff on rate limit (429)
- Configurable parallelism (default: 1 for safe operation)

**For optimal performance with 1,000 cards:**
- At 100ms delay: ~1.7 minutes
- Adjust `BATCH_DELAY_MS` based on your API token limits

### Error Handling

The system implements:
1. **Validation** - Card name length, field format validation
2. **Retry Logic** - Automatic retry for transient errors (429, 5xx)
3. **Rate Limiting** - Exponential backoff on rate limit errors
4. **Detailed Logging** - All operations logged with timestamps
5. **Error Reporting** - Failed cards reported with specific reasons

## Troubleshooting

### API Key/Token Issues
```bash
npm test
```
Check output for API validation errors.

### Cards Not Appearing in Trello
1. Verify list ID is correct
2. Check member IDs format
3. Review server logs for API errors

### Bulk Operation Hangs
1. Check network connectivity
2. Verify Trello API is operational
3. Check server logs for rate limit errors

### Memory Issues with Large Batches
- Reduce batch size by increasing `BATCH_DELAY_MS`
- Process in multiple operations instead of one massive batch
- Monitor server memory with `node --max-old-space-size=4096`

## Performance Benchmarks

| Operation | Time | Cards/sec |
|-----------|------|-----------|
| 100 cards | ~10s | 10 cards/s |
| 500 cards | ~50s | 10 cards/s |
| 1,000 cards | ~100s | 10 cards/s |
| 5,000 cards | ~500s | 10 cards/s |

*Based on 100ms batch delay with API token rate limits*

## Security Best Practices

1. **Never commit .env file** - Add to .gitignore
2. **Use environment variables** - Store credentials securely
3. **Validate input files** - Check file format and size
4. **Limit API token** - Use token with minimal required scopes
5. **Monitor API usage** - Track bulk operations
6. **Use HTTPS** - If deploying to production

## File Structure

```
trello-automation/
├── src/
│   ├── server.js           # Express server
│   ├── trello-api.js       # Trello API client
│   ├── csv-parser.js       # CSV/JSON parser
│   ├── logger.js           # Logging setup
│   └── test-api.js         # API tests
├── public/
│   ├── index.html          # Web UI
│   ├── app.js              # Frontend logic
│   └── styles.css          # UI styling
├── samples/
│   ├── sample-issues.csv   # CSV example
│   └── sample-issues.json  # JSON example
├── package.json            # Dependencies
├── .env.example            # Environment template
└── README.md               # This file
```

## Future Enhancements

- [ ] Webhook support for Trello events
- [ ] Export results to CSV/JSON
- [ ] Scheduled bulk operations
- [ ] Support for more file formats (Excel, etc.)
- [ ] Card templates with custom fields
- [ ] Integration with GitHub issues
- [ ] Database storage for operation history
- [ ] Multi-user authentication
- [ ] Advanced filtering and mapping

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review server logs
3. Test API connection with `npm test`
4. Open an issue with detailed description

## Changelog

### v1.0.0 (Initial Release)
- Bulk card creation (CSV/JSON)
- Web UI for management
- Real-time progress tracking
- Member assignment
- Error handling and retry logic
- API endpoints for automation

---

**Built with ❤️ for efficient team task management**
