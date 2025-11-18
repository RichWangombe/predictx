import { FastifyPluginAsync } from 'fastify';
import jwt from 'jsonwebtoken';
import { encodeFunctionData, parseEther } from 'viem';
import { publicClient, walletClient, routerAbi, routerAddress, isOnchainReady } from '../lib/viem';
import { trySponsorWithBiconomy } from '../lib/gasSponsor';

export const tradeRoutes: FastifyPluginAsync = async (app) => {
  // Place a new trade
  app.post<{ 
    Body: { 
      marketId: string; 
      side: 'YES' | 'NO'; 
      amount: string;
    } 
  }>('/trade', async (req, reply) => {
    // Verify JWT token
    const auth = (req.headers.authorization || '').replace('Bearer ', '');
    let uid: string;
    
    try { 
      const decoded = jwt.verify(auth, process.env.JWT_SECRET || 'dev-secret-key') as { uid: string };
      uid = decoded.uid;
    } catch (error) {
      return reply.status(401).send({ error: 'unauthorized' });
    }

    const { marketId, side, amount } = req.body;

    // Convert market ID to bytes32 and amount to wei
    const marketBytes32 = toBytes32(marketId);
    const sideBool = side === 'YES';
    const amountWei = parseEther(amount);

    // Encode the function call to the router
    const calldata = encodeFunctionData({
      abi: routerAbi,
      functionName: 'routeTrade',
      args: [
        marketBytes32, 
        sideBool, 
        amountWei, 
        '0x70726f746f636f6c2d6b6579'.padEnd(66, '0') as `0x${string}`,
        '0x' as `0x${string}`
      ],
    });

    let sponsoredOk = false;
    let txHash: string;

    // If on-chain configuration is missing, use a local stub path
    if (!isOnchainReady() || !routerAddress || !walletClient) {
      txHash = '0xstub-tx-hash';
    } else {
      const sponsorResult = await trySponsorWithBiconomy(routerAddress, calldata, 0n);
      sponsoredOk = sponsorResult.ok;

      try {
        // Send the transaction (sponsored or direct)
        txHash = await walletClient.sendTransaction({
          to: routerAddress,
          data: calldata,
          value: 0n,
        });
      } catch (error: any) {
        console.error('Transaction failed:', error);
        return reply.status(500).send({ 
          error: 'transaction_failed',
          message: error.message || 'Failed to send transaction'
        });
      }
    }

    // Record the position in the database
    const position = await app.prisma.position.create({
      data: { 
        userId: uid, 
        marketId, 
        side, 
        amount: amount,
        txHash
      }
    });

    // Notify WebSocket clients
    if (app.websocketServer) {
      const message = JSON.stringify({ 
        type: 'position', 
        position: {
          ...position,
          marketId,
          side,
          amount,
          sponsored: sponsoredOk
        } 
      });
      
      app.websocketServer.clients.forEach((client: any) => {
        if (client.readyState === 1) { // 1 = OPEN
          client.send(message);
        }
      });
    }

    return { 
      ok: true, 
      txHash,
      sponsored: sponsoredOk,
      positionId: position.id
    };
  });

  // Helper function to convert string to bytes32
  function toBytes32(s: string): `0x${string}` {
    const hex = Buffer.from(s).toString('hex');
    return (`0x${hex.slice(0, 64).padEnd(64, '0')}`) as `0x${string}`;
  }
};
