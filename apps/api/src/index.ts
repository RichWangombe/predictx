import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { PrismaClient } from '@prisma/client';
import { WebSocketServer } from 'ws';
import { createQueues } from './queues/queues';
import { registerWs } from './ws/ws';
import { authRoutes } from './routes/auth';
import { marketRoutes } from './routes/markets';
import { tradeRoutes } from './routes/trade';
import { oracleRoutes } from './routes/oracle';
import { positionsRoutes } from './routes/positions';
import { closePositionRoutes } from './routes/closePosition';

const PORT = Number(process.env.PORT || 8080);
const app = Fastify({ logger: true });
const prisma = new PrismaClient();

// Decorate the Fastify instance with Prisma
app.decorate('prisma', prisma);

async function startServer() {
  // Register plugins
  await app.register(cors, { origin: true });
  await app.register(swagger, { 
    openapi: { 
      info: { 
        title: 'PredictX API', 
        version: '0.1.0' 
      } 
    } 
  });
  await app.register(swaggerUi);

  // Health check endpoint
  app.get('/health', async () => ({ ok: true }));

  // Register routes
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(marketRoutes, { prefix: '/' });
  await app.register(tradeRoutes, { prefix: '/' });
  await app.register(oracleRoutes, { prefix: '/oracle' });
  await app.register(positionsRoutes, { prefix: '/' });
  await app.register(closePositionRoutes, { prefix: '/' });

  // Initialize queues and WebSocket
  createQueues(app);
  registerWs(app);

  // Start the server
  try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`Server is running on http://localhost:${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

// Add Prisma and WebSocket server to Fastify instance type
declare module 'fastify' { 
  interface FastifyInstance { 
    prisma: PrismaClient;
    websocketServer?: WebSocketServer;
  } 
}

// Start the server
startServer();
