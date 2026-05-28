# Build image
docker build -t trello-automation:latest .

# Run container
docker run -d \
  --name trello-automation \
  -p 3000:3000 \
  -e TRELLO_API_KEY=your_key_here \
  -e TRELLO_API_TOKEN=your_token_here \
  -e BATCH_DELAY_MS=100 \
  -v $(pwd)/logs:/app/logs \
  trello-automation:latest

# View logs
docker logs -f trello-automation

# Stop container
docker stop trello-automation
docker rm trello-automation

# Push to Docker Hub
# docker tag trello-automation:latest username/trello-automation:latest
# docker push username/trello-automation:latest

# Using Docker Compose
docker-compose up -d
docker-compose logs -f
docker-compose down
