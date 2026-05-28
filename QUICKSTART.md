# Quick Reference Guide

## 📋 Get Started in 5 Minutes

### 1. Prerequisites
- Node.js 14+ ([Download](https://nodejs.org/))
- Trello account with API access

### 2. Get Credentials
1. Visit: https://trello.com/app-key
2. Copy **API Key**
3. Click "Tokens" → Create token
4. Get **Board ID** from URL
5. Get **List IDs** via test script

### 3. Setup
```bash
cd d:\projects\Trello\trello-automation

# Windows
.\start.bat

# macOS/Linux
bash start.sh

# Manual setup
npm install
cp .env.example .env
# Edit .env with your credentials
npm test
npm start
```

### 4. Create Cards
1. Open http://localhost:3000
2. Enter Board ID
3. Upload CSV/JSON file
4. Select list and members
5. Click "Create Cards"

---

## 📁 File Formats

### CSV
```csv
name,description,memberIds,due,labels,priority
"Bug: Issue","Description","user1,user2","2024-06-30","bug,urgent","high"
```

### JSON
```json
[
  {
    "name": "Bug: Issue",
    "description": "Description",
    "memberIds": ["user1", "user2"],
    "due": "2024-06-30",
    "labels": ["bug", "urgent"],
    "priority": "high"
  }
]
```

---

## 🔧 API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/health` | Health check |
| GET | `/api/board/:id` | Get board lists/members |
| POST | `/api/parse-file` | Parse CSV/JSON |
| POST | `/api/create-cards` | Start bulk creation |
| GET | `/api/operation/:id` | Get progress |
| POST | `/api/create-cards-sync` | Sync creation (small batches) |

---

## 📊 Performance

| Cards | Time | Speed |
|-------|------|-------|
| 100 | ~10s | 10 cards/sec |
| 500 | ~50s | 10 cards/sec |
| 1,000 | ~100s | 10 cards/sec |

---

## 🐛 Troubleshooting

**Error: API Key invalid**
→ Check credentials at https://trello.com/app-key

**Error: Board not found**
→ Verify Board ID is 24 characters

**Error: Port 3000 in use**
→ Change PORT in .env or kill existing process

**Cards not creating**
→ Check list ID and member IDs are correct

---

## 📚 Documentation

- [README.md](README.md) - Full project documentation
- [SETUP.md](SETUP.md) - Detailed setup guide
- [API.md](API.md) - API reference
- [samples/](samples/) - Sample CSV/JSON files

---

## 🚀 Advanced Usage

### Docker
```bash
docker-compose up -d
# Access at http://localhost:3000
```

### CLI
```javascript
const TrelloAPI = require('./src/trello-api');
const trello = new TrelloAPI(key, token, url);
const results = await trello.createCardsBulk(listId, cards);
```

### Scale to 10,000+ cards
- Process in batches of 1,000
- Use separate operations
- Monitor API rate limits

---

## 💡 Tips

1. **Test first**: Run `npm test` to verify connection
2. **Start small**: Test with 10 cards first
3. **Monitor progress**: Watch the progress bar in UI
4. **Handle errors**: Review failed cards in UI
5. **Backup**: Keep your CSV/JSON file as backup

---

## 📞 Support

1. Check [SETUP.md](SETUP.md) troubleshooting section
2. Run `npm test` to verify API connection
3. Check server logs for error messages
4. Review [API.md](API.md) for endpoint details

---

**Happy automating! 🎉**
