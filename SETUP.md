# Trello Automation - Complete Setup Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Getting API Credentials](#getting-api-credentials)
3. [Installation](#installation)
4. [Configuration](#configuration)
5. [Testing](#testing)
6. [Running the Application](#running-the-application)
7. [Creating Bulk Issues](#creating-bulk-issues)
8. [CLI Usage](#cli-usage)
9. [Troubleshooting](#troubleshooting)

## Prerequisites

### System Requirements
- Windows 10+, macOS, or Linux
- Node.js 14.0+ ([Download](https://nodejs.org/))
- npm 6.0+ (comes with Node.js)
- Git (optional)

### Verify Installation
```powershell
# Check Node.js version
node --version          # Should be v14+
npm --version           # Should be 6+
```

## Getting API Credentials

### Step 1: Get API Key

1. Visit https://trello.com/app-key
2. You'll see your **API Key** - copy it to a safe place
3. Example: `5f1234567890abcdef1234567890abc`

### Step 2: Generate API Token

1. On the same page, click the **"Tokens"** link
2. Click **"Create a new token"**
3. Give it a name: "Trello Automation"
4. Set expiration: 30 days or Never
5. Click **"Create Token"**
6. Copy the token immediately (shown once)
7. Example: `ATTc1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd`

### Step 3: Get Board ID

1. Open the Trello board you want to use
2. Look at the URL: `https://trello.com/b/XXXXX/board-name`
3. The XXXXX part is your Board ID
4. Example: `5f1a2b3c4d5e6f7a8b9c0d1e`

### Step 4: Get List IDs

```bash
# Run this command with your Board ID to see all lists
node src/test-api.js
```

Or visit: `https://trello.com/b/{BOARD_ID}/lists.json?key={API_KEY}&token={API_TOKEN}`

Lists will be displayed like:
```json
[
  { "id": "list1", "name": "To Do", "closed": false },
  { "id": "list2", "name": "In Progress", "closed": false }
]
```

### Step 5: Get Member IDs

Similarly, you can get member IDs from:
`https://trello.com/b/{BOARD_ID}/members.json?key={API_KEY}&token={API_TOKEN}`

Or run the test script which will display them.

## Installation

### Windows Setup

```powershell
# Navigate to project directory
cd d:\projects\Trello\trello-automation

# Install dependencies
npm install

# This will download ~200MB of packages to node_modules/
# Wait for installation to complete
```

### macOS/Linux Setup

```bash
cd ~/projects/Trello/trello-automation
npm install
```

## Configuration

### Create .env File

```powershell
# Copy example to actual file
Copy-Item .env.example .env

# Edit with your credentials (use any text editor)
notepad .env
```

### Edit .env File

Open `.env` in any text editor and fill in:

```env
# Required: Your Trello API credentials
TRELLO_API_KEY=5f1234567890abcdef1234567890abc
TRELLO_API_TOKEN=ATTc1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd

# API Configuration
TRELLO_BASE_URL=https://api.trello.com/1

# Server Settings
PORT=3000
NODE_ENV=development

# Rate Limiting (be conservative to avoid hitting Trello limits)
API_RATE_LIMIT=100
BATCH_DELAY_MS=100        # 100ms delay between API calls

# Error Handling
MAX_RETRIES=3
RETRY_DELAY_MS=1000
```

### Optional: Add Test Board

For testing, add to .env:
```env
# Optional: For testing
TEST_BOARD_ID=your_test_board_id
TEST_LIST_ID=your_test_list_id
```

## Testing

### Test API Connection

```powershell
npm test
```

Expected output:
```
🧪 Starting Trello API tests...

Test 1: Fetching board info...
✓ Found 5 lists
  - To Do (list1)
  - In Progress (list2)
  ...
✓ Found 3 members
  - John Doe (user1)
  ...

Test 2: Creating single test card...
✓ Card created: https://trello.com/c/abc123def

Test 3: Bulk creating test cards...
✓ Bulk creation completed: 3/3 successful

✅ All tests completed!
```

### Troubleshooting Test Errors

**Error: "API Key or Token Missing"**
- Check .env file has both `TRELLO_API_KEY` and `TRELLO_API_TOKEN`
- Make sure you didn't use quotes around values

**Error: "Invalid token"**
- Regenerate token from https://trello.com/app-key
- Make sure token hasn't expired

**Error: "Board not found"**
- Verify Board ID is correct
- Check Board ID is 24 characters

## Running the Application

### Start the Server

```powershell
npm start
```

Expected output:
```
Trello Automation Server running on http://localhost:3000
API Key: ✓ Set
API Token: ✓ Set
```

### Access Web UI

Open browser to: http://localhost:3000

### Stop the Server

Press `Ctrl+C` in the terminal

### Development Mode (with auto-reload)

```powershell
npm run dev
```

This auto-restarts the server when you make code changes.

## Creating Bulk Issues

### Method 1: Web UI (Recommended)

1. **Start server**: `npm start`
2. **Open browser**: http://localhost:3000
3. **Step 1 - Configure Board**
   - Enter Board ID
   - Click "Load Board Info"
   - Select target list
   - Optionally select members to assign

4. **Step 2 - Upload File**
   - Click "Choose File" or drag-drop CSV/JSON
   - Review parsed cards
   - Check for parsing errors

5. **Step 3 - Review & Create**
   - Verify list and member assignments
   - Click "Create Cards"

6. **Step 4 - Monitor Progress**
   - Watch real-time progress percentage
   - See success/failure count
   - Review any errors

### Method 2: Sample Data

Use provided sample files:

```powershell
# View sample CSV
cat samples\sample-issues.csv

# View sample JSON
cat samples\sample-issues.json

# Upload to UI and create cards
```

### Method 3: Create Your Own File

**CSV Format** (`issues.csv`):
```csv
name,description,memberIds,due,labels,priority
"Login Bug","Cannot login on mobile","user1,user2","2024-06-30","bug,urgent","high"
"Add Dark Mode","Implement dark theme","user1","2024-07-15","feature",""
```

**JSON Format** (`issues.json`):
```json
[
  {
    "name": "Login Bug",
    "description": "Cannot login on mobile",
    "memberIds": ["user1", "user2"],
    "due": "2024-06-30",
    "labels": ["bug", "urgent"],
    "priority": "high"
  }
]
```

### File Field Reference

| Field | Required | Format | Example |
|-------|----------|--------|---------|
| name | Yes | String | "Login Bug" |
| description | No | String | "Users report..." |
| memberIds | No | Comma-separated list | "user1,user2" |
| due | No | YYYY-MM-DD | "2024-06-30" |
| labels | No | Comma-separated list | "bug,urgent" |
| priority | No | String | "high" |

## CLI Usage

### Programmatic Usage Example

Create a file `bulk-create.js`:

```javascript
require('dotenv').config();
const TrelloAPI = require('./src/trello-api');

const trello = new TrelloAPI(
  process.env.TRELLO_API_KEY,
  process.env.TRELLO_API_TOKEN,
  process.env.TRELLO_BASE_URL
);

async function main() {
  const listId = 'your_list_id';
  
  const cards = [
    {
      name: 'Card 1',
      description: 'Description 1',
      memberIds: ['user1']
    },
    {
      name: 'Card 2',
      description: 'Description 2',
      memberIds: ['user1', 'user2']
    }
  ];

  const results = await trello.createCardsBulk(
    listId,
    cards,
    (progress) => {
      console.log(`${progress.percentage}% complete`);
    }
  );

  console.log(`Created: ${results.successful}/${results.total}`);
}

main().catch(console.error);
```

Run with:
```powershell
node bulk-create.js
```

## Troubleshooting

### Cannot Start Server

**Error: "Port 3000 already in use"**
```powershell
# Use different port
$env:PORT=3001
npm start
```

Or find and kill existing process:
```powershell
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Error: "ENOENT: no such file or directory, open '.env'"**
- Create .env file from .env.example
- Or run: `cp .env.example .env`

### Cannot Parse Files

**Error: "Unsupported file type"**
- Use .csv or .json files only
- Excel files must be exported to CSV first

**Error: "CSV parsing failed"**
- Check CSV formatting
- Ensure commas aren't inside quoted fields
- Use proper CSV escaping: `"field with, comma"`

### Cards Not Creating

**Error: "List not found"**
- Verify list ID is correct (24 characters)
- Check list still exists in Trello

**Error: "Invalid member ID"**
- Verify member IDs are correct
- Run test to see available members

**Error: "Rate limit exceeded"**
- Increase `BATCH_DELAY_MS` in .env
- Try again in a few minutes

### Performance Issues

**Slow card creation**
- Normal: ~10 cards per second
- Increase delay between cards: modify `BATCH_DELAY_MS`
- Or wait longer to avoid Trello rate limits

**Memory usage high**
- For 1,000+ cards, process in batches
- Restart server between large batches
- Use: `node --max-old-space-size=4096 src/server.js`

## Next Steps

1. ✅ Install dependencies (`npm install`)
2. ✅ Set up .env with API credentials
3. ✅ Test connection (`npm test`)
4. ✅ Start server (`npm start`)
5. ✅ Open browser to http://localhost:3000
6. ✅ Upload CSV/JSON file
7. ✅ Create cards!

## Need Help?

1. Check .env file has correct credentials
2. Run `npm test` to verify API connection
3. Check server logs for error messages
4. Review [README.md](README.md) for more details

---

**Happy automating! 🚀**
