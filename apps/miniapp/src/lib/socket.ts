type MessageHandler = (message: any) => void;
type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

/**
 * Establishes a WebSocket connection and handles reconnection logic
 * @param apiUrl - Base API URL (will be converted to WebSocket URL)
 * @param onMessage - Callback for incoming messages
 * @param onStateChange - Optional callback for connection state changes
 * @returns Object with connection controls
 */
export function connectWS(
  apiUrl: string,
  onMessage: MessageHandler,
  onStateChange?: (state: ConnectionState) => void
) {
  // Convert HTTP URL to WebSocket URL
  const url = new URL(apiUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/ws';
  
  let socket: WebSocket | null = null;
  let reconnectAttempts = 0;
  const maxReconnectAttempts = 5;
  const reconnectDelay = 1000; // Start with 1 second
  let reconnectTimeout: NodeJS.Timeout;
  
  const setState = (state: ConnectionState) => {
    onStateChange?.(state);
  };

  const connect = () => {
    if (socket) {
      socket.close();
    }

    setState('connecting');
    
    try {
      socket = new WebSocket(url.toString());
      
      socket.onopen = () => {
        reconnectAttempts = 0;
        setState('connected');
      };
      
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          onMessage(message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };
      
      socket.onclose = () => {
        setState('disconnected');
        attemptReconnect();
      };
      
      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        setState('error');
        socket?.close();
      };
      
    } catch (error) {
      console.error('WebSocket connection error:', error);
      setState('error');
      attemptReconnect();
    }
  };
  
  const attemptReconnect = () => {
    if (reconnectAttempts >= maxReconnectAttempts) {
      console.warn('Max reconnection attempts reached');
      return;
    }
    
    const delay = Math.min(reconnectDelay * Math.pow(2, reconnectAttempts), 30000); // Max 30s delay
    reconnectAttempts++;
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${reconnectAttempts}/${maxReconnectAttempts})`);
    
    clearTimeout(reconnectTimeout);
    reconnectTimeout = setTimeout(connect, delay);
  };
  
  // Initial connection
  connect();
  
  // Return cleanup and utility functions
  return {
    /** Close the WebSocket connection */
    close: () => {
      clearTimeout(reconnectTimeout);
      if (socket) {
        socket.close();
        socket = null;
      }
      setState('disconnected');
    },
    
    /** Reconnect the WebSocket */
    reconnect: () => {
      reconnectAttempts = 0;
      connect();
    },
    
    /** Send data through the WebSocket */
    send: (data: any) => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(data));
        return true;
      }
      return false;
    },
    
    /** Get current connection state */
    getState: (): ConnectionState => {
      if (!socket) return 'disconnected';
      switch (socket.readyState) {
        case WebSocket.CONNECTING: return 'connecting';
        case WebSocket.OPEN: return 'connected';
        case WebSocket.CLOSING: return 'disconnected';
        case WebSocket.CLOSED: return 'disconnected';
        default: return 'error';
      }
    }
  };
}

/**
 * Simple WebSocket connection without reconnection logic
 * @param apiUrl - Base API URL (will be converted to WebSocket URL)
 * @param onMessage - Callback for incoming messages
 * @returns WebSocket instance
 */
export function createSimpleWebSocket(apiUrl: string, onMessage: MessageHandler): WebSocket {
  const url = new URL(apiUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/ws';
  
  const ws = new WebSocket(url.toString());
  
  ws.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      onMessage(message);
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  };
  
  return ws;
}
