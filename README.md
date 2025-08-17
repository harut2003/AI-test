NodeJS Test Assignment

## Features

- **Text Ingestion**: Split long texts into chunks and convert them to vectors
- **Vector Storage**: Local JSON file storage with cosine similarity search
- **Semantic Search**: Find the most similar texts to user queries
- **Streaming Responses**: Real-time LLM responses via Server-Sent Events (SSE)
- **Type Safety**: Full TypeScript with strict mode and Zod validation
- **Error Handling**: Centralized error handling with request ID logging

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. (Optional) Add your OpenAI API key to `.env` for real LLM responses:
```
OPENAI_API_KEY=your_api_key_here
```

### Running the Application

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

**Seed with sample data:**
```bash
npm run seed
```

**Run tests:**
```bash
npm test
```

## API Endpoints

### POST /ingest
Ingest documents and convert them to vectors.

**Request:**
```json
{
  "documents": [
    {
      "id": "doc1",
      "text": "Armenia is a mountainous country...",
      "metadata": { "source": "wiki" }
    }
  ]
}
```

**Response:**
```json
{
  "documentsReceived": 1,
  "chunksSaved": 3,
  "processingTimeMs": 1250
}
```

### POST /ask
Ask a question and get streaming response with relevant context.

**Request:**
```json
{
  "query": "What is Armenia known for?",
  "topK": 5,
  "maxTokens": 200
}
```

**Response (SSE Stream):**
```
data: {"type":"token","text":"Based on the provided context..."}
data: {"type":"token","text":" Armenia is known for..."}
data: {"type":"final","citations":[{"id":"doc1#chunk0","score":0.88,"text":"Armenia is a mountainous country..."}]}
```

### GET /health
Get system status and vector count.

**Response:**
```json
{
  "status": "ok",
  "vectorCount": 15,
  "modelInfo": {
    "embeddingModel": "all-MiniLM-L6-v2",
    "llmModel": "mock"
  }
}
```

