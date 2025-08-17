import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { ServiceFactory } from './services';
import { createRoutes } from './routes';
import { errorHandler, requestIdMiddleware } from './middleware/errorHandler';

const app = express();
const PORT = process.env.PORT || 3000;

const serviceFactory = new ServiceFactory();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(requestIdMiddleware);
app.use(morgan('combined'));

app.use('/', createRoutes(serviceFactory));

app.use(errorHandler);

app.use('*', (_, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

async function startServer(): Promise<void> {
  try {
    await serviceFactory.initialize();
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();
