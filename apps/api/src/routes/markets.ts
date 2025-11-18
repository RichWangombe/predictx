import { FastifyPluginAsync } from 'fastify';

export const marketRoutes: FastifyPluginAsync = async (app) => {
  // Get all markets
  app.get('/markets', async () => {
    return app.prisma.market.findMany({ 
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        status: true,
        createdAt: true,
        _count: {
          select: { positions: true }
        }
      }
    });
  });

  // Get market by ID or slug
  app.get<{ Params: { idOrSlug: string } }>('/markets/:idOrSlug', async (req) => {
    const { idOrSlug } = req.params;
    
    return app.prisma.market.findFirst({
      where: {
        OR: [
          { id: idOrSlug },
          { slug: idOrSlug }
        ]
      },
      include: {
        _count: {
          select: {
            positions: {
              where: { side: 'YES' }
            }
          }
        },
        resolutions: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });
  });
};
