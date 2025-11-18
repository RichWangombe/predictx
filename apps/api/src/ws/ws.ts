import { FastifyInstance } from 'fastify';
import { WebSocketServer } from 'ws';

export function registerWs(app: FastifyInstance) {
  // Create WebSocket server
  const wss = new WebSocketServer({ noServer: true });
  
  // Store WebSocket server on Fastify instance
  (app as any).websocketServer = wss;

  // Handle HTTP upgrade requests
  app.server.on('upgrade', (request, socket, head) => {
    // Only handle WebSocket connections to /ws
    if (!request.url?.startsWith('/ws')) {
      socket.destroy();
      return;
    }
    
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  // Log connection events
  wss.on('connection', (ws) => {
    console.log('New WebSocket connection');
    
    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  // Handle errors
  wss.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
}
