import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import chatRouter from './routes/chat.js';
import { llmConfig } from './config/llmConfig.js';
import { loadGroceryCatalog } from './utils/retrieval.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables strictly from server/.env
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Health check endpoint (does NOT expose any secrets)
app.get('/api/health', (_req, res) => {
  const catalog = loadGroceryCatalog();
  const hasKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
  );

  res.json({
    status: 'ok',
    provider: llmConfig.provider,
    model: llmConfig.model,
    temperature: llmConfig.temperature,
    catalogSize: catalog.ingredients?.length || 0,
    mealsCount: catalog.meals?.length || 0,
    pricesAreApproximate: Boolean(catalog.pricesAreApproximate),
    apiKeyConfigured: hasKey,
  });
});

// Chat proxy endpoint
app.use('/api', chatRouter);

const server = app.listen(PORT, () => {
  console.log(
    `[Smart Grocery Planner Server] Running on http://localhost:${PORT} (provider=${llmConfig.provider}, model=${llmConfig.model}, temp=${llmConfig.temperature})`
  );
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[Smart Grocery Planner Server] Port ${PORT} is already in use. Stop the existing process on port ${PORT} or change PORT in server/.env.`
    );
  } else {
    console.error('[Smart Grocery Planner Server] Startup error:', err.message);
  }
  process.exit(1);
});
