import { FastifyPluginAsync } from 'fastify';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post('/telegram', async (req, reply) => {
    const body = req.body as { initData?: string; ref?: string };
    const token = process.env.TELEGRAM_BOT_TOKEN || '';
    
    // Verify Telegram WebApp data
    const ok = verifyTelegramInitData(body.initData || '', token);
    if (!ok) {
      return reply.status(401).send({ error: 'bad_telegram_signature' });
    }

    // Extract Telegram user ID from initData
    const params = new URLSearchParams(body.initData);
    const userData = params.get('user') ? JSON.parse(params.get('user')!) : null;
    const tgId = userData?.id?.toString() || params.get('id');
    
    if (!tgId) {
      return reply.status(400).send({ error: 'no_tg_id' });
    }

    // Find or create user
    let user = await app.prisma.user.findUnique({ 
      where: { tgId } 
    });

    if (!user) {
      user = await app.prisma.user.create({ 
        data: { 
          tgId, 
          referredBy: body.ref || null 
        } 
      });
    }

    // Generate JWT token
    const jwtToken = jwt.sign(
      { 
        uid: user.id, 
        tgId: user.tgId 
      }, 
      process.env.JWT_SECRET || 'dev-secret-key', 
      { 
        expiresIn: '7d' 
      }
    );

    return { 
      token: jwtToken,
      user: {
        id: user.id,
        tgId: user.tgId,
        wallet: user.wallet
      }
    };
  });

  // Dev-only login for local browser demos (no Telegram initData)
  app.post('/dev-login', async () => {
    const tgId = 'dev-local';

    let user = await app.prisma.user.findUnique({
      where: { tgId },
    });

    if (!user) {
      user = await app.prisma.user.create({
        data: {
          tgId,
          referredBy: null,
        },
      });
    }

    const jwtToken = jwt.sign(
      {
        uid: user.id,
        tgId: user.tgId,
      },
      process.env.JWT_SECRET || 'dev-secret-key',
      {
        expiresIn: '7d',
      }
    );

    return {
      token: jwtToken,
      user: {
        id: user.id,
        tgId: user.tgId,
        wallet: user.wallet,
      },
    };
  });
};

// Verify Telegram WebApp initData signature
function verifyTelegramInitData(initData: string, botToken: string): boolean {
  try {
    const urlData = new URLSearchParams(initData);
    const hash = urlData.get('hash') || '';
    urlData.delete('hash');
    
    // Sort parameters alphabetically
    const dataCheckString = Array.from(urlData.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');
    
    // Create HMAC signature
    const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const computed = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
    
    // Compare signatures in constant time
    return crypto.timingSafeEqual(
      Buffer.from(hash, 'hex'), 
      Buffer.from(computed, 'hex')
    );
  } catch (error) {
    console.error('Error verifying Telegram initData:', error);
    return false;
  }
}
