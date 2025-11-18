import { FastifyPluginAsync } from 'fastify';
import jwt from 'jsonwebtoken';

export const closePositionRoutes: FastifyPluginAsync = async (app) => {
  app.post('/positions/:id/close', async (req, reply) => {
    const auth = (req.headers.authorization || '').replace('Bearer ', '');
    let uid = '';
    try {
      uid = (jwt.verify(auth, process.env.JWT_SECRET || 'dev') as any).uid;
    } catch {
      return reply.code(401).send({ error: 'unauthorized' });
    }

    const id = (req.params as any).id as string;

    const pos = await app.prisma.position.findUnique({ where: { id } });
    if (!pos || pos.userId !== uid) return reply.code(404).send({ error: 'not_found' });

    const closed = await app.prisma.position.update({
      where: { id },
      data: { txHash: `CLOSED:${Date.now()}` },
    });

    try {
      (app as any).websocketServer?.clients?.forEach((c: any) =>
        c.send(
          JSON.stringify({ type: 'position_closed', id, marketId: pos.marketId })
        )
      );
    } catch {}

    return { ok: true, id: closed.id };
  });
};
