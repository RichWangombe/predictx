import { FastifyInstance } from 'fastify';
import { Worker } from 'bullmq';

export function createQueues(app: FastifyInstance) {
  const connection = {
    connection: {
      url: process.env.REDIS_URL || 'redis://localhost:6379'
    }
  };

  // Oracle resolution worker
  const oracleWorker = new Worker('oracle-resolve', async (job) => {
    const { marketId } = job.data;

    // Stub oracle decision (in a real app, this would call an external API or run complex logic)
    const resolution = await app.prisma.resolution.create({
      data: {
        marketId,
        proposedOutcome: 'TBD',
        confidence: 0.42,
        sourcesJSON: '[]',
        txHash: null
      }
    });

    // Log the resolution
    app.log.info({ oracle: resolution }, 'Oracle proposed resolution');

    return resolution;
  }, connection);

  // Handle worker-level errors
  oracleWorker.on('error', (error: unknown) => {
    app.log.error({ error }, 'Oracle worker error');
  });

  app.log.info('Queues initialized');
}
