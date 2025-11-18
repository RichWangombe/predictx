import { FastifyPluginAsync } from 'fastify';
import jwt from 'jsonwebtoken';

export const positionsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/positions', async (req, reply) => {
     const auth = (req.headers.authorization || '').replace('Bearer ', '');
     let uid = '';
     try {
       uid = (jwt.verify(auth, process.env.JWT_SECRET || 'dev') as any).uid;
     } catch {
       return reply.code(401).send({ error: 'unauthorized' });
     }

     return app.prisma.position.findMany({
       where: { userId: uid },
       include: { market: true },
       orderBy: { createdAt: 'desc' },
     });
  });
};
