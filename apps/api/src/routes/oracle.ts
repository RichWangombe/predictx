import { FastifyPluginAsync } from 'fastify';
import { Queue } from 'bullmq';

export const oracleRoutes: FastifyPluginAsync = async (app) => {
  const queue = new Queue('oracle-resolve', { 
    connection: { 
      url: process.env.REDIS_URL || 'redis://localhost:6379' 
    } 
  });

  // Request a market resolution
  app.post<{ Body: { marketId: string } }>('/propose', async (req, reply) => {
    const { marketId } = req.body;
    
    // In a real app, you would check permissions here
    // to ensure only authorized users can trigger resolutions
    
    try {
      // Add job to the queue
      await queue.add('resolve', { marketId });
      
      return { 
        success: true, 
        message: 'Resolution job queued',
        marketId
      };
    } catch (error) {
      app.log.error({ error }, 'Failed to queue resolution job');
      return reply.status(500).send({ 
        error: 'failed_to_queue_resolution',
        message: 'Failed to queue resolution job'
      });
    }
  });

  // Get resolutions for a market
  app.get<{ Params: { marketId: string } }>('/resolutions/:marketId', async (req) => {
    const { marketId } = req.params;
    
    const resolutions = await app.prisma.resolution.findMany({
      where: { marketId },
      orderBy: { createdAt: 'desc' },
      take: 10 // Return the 10 most recent resolutions
    });
    
    return resolutions;
  });

  // Internal endpoint for the oracle worker to report results
  app.post('/proposed-internal', async (req, reply) => {
    // In a real app, you would verify this request comes from a trusted source
    const { marketId, proposedOutcome, confidence, sources } = req.body as {
      marketId: string;
      proposedOutcome: string;
      confidence: number;
      sources: any[];
    };

    try {
      const resolution = await app.prisma.resolution.create({
        data: { 
          marketId, 
          proposedOutcome, 
          confidence, 
          sourcesJSON: JSON.stringify(sources || []), 
          txHash: null 
        }
      });

      return { 
        ok: true, 
        id: resolution.id 
      };
    } catch (error) {
      app.log.error({ error }, 'Failed to save resolution');
      return reply.status(500).send({ 
        error: 'failed_to_save_resolution',
        message: 'Failed to save resolution to database'
      });
    }
  });

  // Lightweight resolve preview for live UI pulse
  app.get('/resolve-preview', async (req) => {
    const marketId = (req.query as any)?.marketId as string;
    const now = Date.now();
    const base = 0.6 + Math.sin(now / 7000 + (marketId?.length || 1)) * 0.1;
    const confidence = Math.min(0.9, Math.max(0.55, base));
    const price = 83600 + Math.sin(now / 1500) * 120;
    let verdict = 'Balanced';
    if (confidence >= 0.72) verdict = 'YES likely';
    else if (confidence >= 0.64) verdict = 'Leaning YES';
    else if (confidence <= 0.58) verdict = 'Low conviction';
    return { confidence, price, verdict };
  });
};
