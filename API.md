# Trello Automation - API Reference

## Overview

This document provides detailed API reference for the Trello Automation system.

## Base URL

```
http://localhost:3000
```

## Authentication

All requests use environment variables for Trello API credentials (no API key/token needed in requests).

## Response Format

All responses are JSON:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

---

## Endpoints

### 1. Health Check

**GET** `/api/health`

Check if server is running.

**Response (200):**
```json
{
  "status": "ok",
  "timestamp": "2024-06-15T10:30:00Z"
}
```

---

### 2. Get Board Information

**GET** `/api/board/:boardId`

Fetch all lists and members in a board.

**Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| boardId | string | Yes | 24-character Trello board ID |

**Response (200):**
```json
{
  "success": true,
  "boardId": "5f1a2b3c4d5e6f7a8b9c0d1e",
  "lists": [
    {
      "id": "list1",
      "name": "To Do",
      "closed": false
    },
    {
      "id": "list2",
      "name": "In Progress",
      "closed": false
    }
  ],
  "members": [
    {
      "id": "member1",
      "fullName": "John Doe",
      "username": "johndoe"
    }
  ]
}
```

**Response (500):**
```json
{
  "success": false,
  "error": "Board not found or API error"
}
```

**Example:**
```bash
curl http://localhost:3000/api/board/5f1a2b3c4d5e6f7a8b9c0d1e
```

---

### 3. Parse File

**POST** `/api/parse-file`

Upload and parse CSV or JSON file containing issues.

**Content-Type:** `multipart/form-data`

**Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| file | file | Yes | CSV or JSON file (max 50MB) |

**Response (200) - Success:**
```json
{
  "success": true,
  "cards": [
    {
      "name": "Bug: Login issue",
      "description": "Users cannot login",
      "memberIds": ["member1", "member2"],
      "due": "2024-06-30",
      "labels": ["bug", "urgent"],
      "priority": "high"
    }
  ],
  "totalParsed": 100,
  "validCount": 98,
  "errors": [
    {
      "row": 5,
      "error": "Missing card name"
    }
  ],
  "parseErrors": []
}
```

**Response (400) - Invalid File:**
```json
{
  "success": false,
  "error": "Unsupported file type. Use CSV or JSON"
}
```

**Example:**
```bash
curl -F "file=@issues.csv" http://localhost:3000/api/parse-file
```

---

### 4. Create Cards (Asynchronous)

**POST** `/api/create-cards`

Start bulk card creation operation. Returns immediately with operation ID.

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "listId": "list1",
  "cards": [
    {
      "name": "Card 1",
      "description": "Description",
      "memberIds": ["member1", "member2"],
      "due": "2024-06-30",
      "labels": ["bug"],
      "priority": "high"
    }
  ],
  "operationId": "op_1234567890"
}
```

**Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| listId | string | Yes | Target Trello list ID |
| cards | array | Yes | Array of card objects |
| operationId | string | No | Custom operation ID (auto-generated if omitted) |

**Response (200):**
```json
{
  "success": true,
  "operationId": "op_1623764400",
  "message": "Bulk operation started",
  "cardsCount": 100
}
```

**Card Object:**
```json
{
  "name": "Card Title",                    // Required
  "description": "Card description",       // Optional
  "memberIds": ["member1", "member2"],    // Optional - array of member IDs
  "due": "2024-06-30",                    // Optional - ISO date format
  "labels": ["bug", "urgent"],            // Optional - array of label names
  "priority": "high"                      // Optional - custom field
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/create-cards \
  -H "Content-Type: application/json" \
  -d '{
    "listId": "list1",
    "cards": [
      {
        "name": "My Card",
        "description": "Description",
        "memberIds": ["member1"]
      }
    ]
  }'
```

---

### 5. Get Operation Progress

**GET** `/api/operation/:operationId`

Get progress of a bulk creation operation.

**Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| operationId | string | Yes | Operation ID from create-cards response |

**Response (200) - In Progress:**
```json
{
  "success": true,
  "operationId": "op_1623764400",
  "status": "in-progress",
  "total": 100,
  "processed": 45,
  "successful": 44,
  "failed": 1,
  "percentage": 45,
  "errors": []
}
```

**Response (200) - Completed:**
```json
{
  "success": true,
  "operationId": "op_1623764400",
  "status": "completed",
  "total": 100,
  "successful": 98,
  "failed": 2,
  "percentage": 100,
  "duration": 125.4,
  "startTime": "2024-06-15T10:30:00Z",
  "endTime": "2024-06-15T10:32:05Z",
  "errors": [
    {
      "index": 5,
      "cardName": "Problematic Card",
      "error": "API rate limit exceeded"
    }
  ],
  "cards": []
}
```

**Response (404) - Not Found:**
```json
{
  "success": false,
  "error": "Operation not found"
}
```

**Example:**
```bash
curl http://localhost:3000/api/operation/op_1623764400
```

---

### 6. Create Cards (Synchronous)

**POST** `/api/create-cards-sync`

Create cards and wait for completion (good for small batches).

**Content-Type:** `application/json`

**Request Body:**
Same as `/api/create-cards`

**Response (200):**
```json
{
  "success": true,
  "total": 10,
  "successful": 10,
  "failed": 0,
  "errors": [],
  "cards": [
    {
      "success": true,
      "cardId": "abc123def",
      "cardUrl": "https://trello.com/c/abc123def/...",
      "data": {}
    }
  ],
  "startTime": "2024-06-15T10:30:00Z",
  "endTime": "2024-06-15T10:30:05Z",
  "duration": 5.2
}
```

**Note:** Use this only for small batches (< 50 cards). For larger batches, use async endpoint.

---

## Error Handling

### HTTP Status Codes

| Status | Meaning | Example |
|--------|---------|---------|
| 200 | Success | Card created, data retrieved |
| 400 | Bad Request | Missing required field |
| 404 | Not Found | Operation ID doesn't exist |
| 500 | Server Error | Trello API error, invalid credentials |

### Error Response Format

```json
{
  "success": false,
  "error": "Descriptive error message"
}
```

### Common Errors

**Invalid API Key/Token**
```
Error: 401 Unauthorized
```

**Rate Limit Exceeded**
```json
{
  "success": false,
  "error": "Rate limit exceeded. Try again in a few seconds."
}
```

**Invalid List ID**
```json
{
  "success": false,
  "error": "List not found"
}
```

**Invalid Member ID**
```json
{
  "success": false,
  "error": "Member not found in board"
}
```

---

## Data Types

### Card Object

```typescript
interface Card {
  name: string;                    // Max 511 characters, required
  description?: string;            // Max 16384 characters
  memberIds?: string[];           // Array of member IDs
  due?: string;                   // ISO 8601 date (YYYY-MM-DD)
  labels?: string[];              // Array of label names
  priority?: string;              // Custom priority level
}
```

### List Object

```typescript
interface List {
  id: string;                     // 24-character ID
  name: string;                   // List name
  closed: boolean;                // Whether list is archived
}
```

### Member Object

```typescript
interface Member {
  id: string;                     // 24-character ID
  fullName: string;               // Full name
  username: string;               // Trello username
}
```

### Operation Object

```typescript
interface Operation {
  operationId: string;            // Unique operation ID
  status: 'in-progress' | 'completed' | 'failed';
  total: number;                  // Total cards to create
  processed: number;              // Cards processed so far
  successful: number;             // Successfully created
  failed: number;                 // Failed to create
  percentage: number;             // Progress percentage (0-100)
  duration?: number;              // Duration in seconds (completed ops only)
  errors?: Error[];               // Array of errors
}
```

---

## Usage Examples

### Example 1: Simple Card Creation

```bash
# Get board info
curl http://localhost:3000/api/board/5f1a2b3c4d5e6f7a8b9c0d1e

# Create single card
curl -X POST http://localhost:3000/api/create-cards-sync \
  -H "Content-Type: application/json" \
  -d '{
    "listId": "5f1a2b3c4d5e6f7a8b9c0d1e",
    "cards": [{
      "name": "Hello World",
      "description": "My first card"
    }]
  }'
```

### Example 2: Bulk Creation with Progress

```javascript
// Start bulk operation
const createResponse = await fetch('http://localhost:3000/api/create-cards', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    listId: 'list1',
    cards: largeCardArray // 1000+ cards
  })
});

const { operationId } = await createResponse.json();

// Poll for progress
const pollInterval = setInterval(async () => {
  const progressResponse = await fetch(
    `http://localhost:3000/api/operation/${operationId}`
  );
  const progress = await progressResponse.json();
  
  console.log(`Progress: ${progress.percentage}%`);
  
  if (progress.status === 'completed') {
    clearInterval(pollInterval);
    console.log(`Done! ${progress.successful}/${progress.total} successful`);
  }
}, 1000);
```

### Example 3: File Upload

```html
<form id="uploadForm" enctype="multipart/form-data">
  <input type="file" name="file" accept=".csv,.json" required>
  <button type="submit">Upload</button>
</form>

<script>
document.getElementById('uploadForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const formData = new FormData();
  formData.append('file', e.target.file.files[0]);
  
  const response = await fetch('http://localhost:3000/api/parse-file', {
    method: 'POST',
    body: formData
  });
  
  const result = await response.json();
  console.log(`Parsed ${result.validCount} valid cards`);
});
</script>
```

---

## Rate Limiting

The API implements rate limiting to respect Trello's limits (~10 req/sec per token):

- **Batch delay**: 100ms between requests (configurable via `BATCH_DELAY_MS`)
- **Retry on 429**: Automatic exponential backoff
- **Max retries**: 3 attempts per card

For optimal performance:
- Single operation limit: 1,000 cards
- Processing time: ~100 seconds per 1,000 cards
- Recommend processing in batches of 100-500 cards

---

## Webhooks (Future)

Planned webhook support for operation completion events.

---

For more details, see [README.md](README.md) and [SETUP.md](SETUP.md).
