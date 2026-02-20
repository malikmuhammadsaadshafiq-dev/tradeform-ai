import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { WebSocketMessage, JobProgressUpdate } from '../types';
import { generateId } from '../utils';

// Store active connections
const clients = new Map<string, WebSocket>();
const userRooms = new Map<string, Set<string>>(); // userId -> Set of clientIds

let wss: WebSocketServer | null = null;

export function initializeWebSocketServer(server: any): void {
  wss = new WebSocketServer({ server, path: '/ws' });
  
  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const clientId = generateId();
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const userId = url.searchParams.get('userId');
    const token = url.searchParams.get('token');
    
    // Validate connection
    if (!userId || !token) {
      ws.close(1008, 'Missing authentication');
      return;
    }
    
    // Store connection
    clients.set(clientId, ws);
    
    if (!userRooms.has(userId)) {
      userRooms.set(userId, new Set());
    }
    userRooms.get(userId)?.add(clientId);
    
    console.log(`WebSocket connected: ${clientId} for user ${userId}`);
    
    // Send confirmation
    sendToClient(clientId, {
      type: 'notification',
      payload: { message: 'Connected to TradeForm AI', clientId },
      timestamp: new Date(),
      userId,
    });
    
    ws.on('message', (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        handleClientMessage(clientId, userId, message);
      } catch (error) {
        console.error('Invalid WebSocket message:', error);
      }
    });
    
    ws.on('close', () => {
      clients.delete(clientId);
      userRooms.get(userId)?.delete(clientId);
      console.log(`WebSocket disconnected: ${clientId}`);
    });
    
    ws.on('error', (error) => {
      console.error(`WebSocket error for ${clientId}:`, error);
      clients.delete(clientId);
      userRooms.get(userId)?.delete(clientId);
    });
    
    // Ping to keep connection alive
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      } else {
        clearInterval(pingInterval);
      }
    }, 30000);
  });
}

function handleClientMessage(clientId: string, userId: string | null, message: any): void {
  switch (message.type) {
    case 'subscribe':
      // Client subscribing to specific job updates
      if (message.jobId) {
        sendToClient(clientId, {
          type: 'notification',
          payload: { message: `Subscribed to job ${message.jobId}` },
          timestamp: new Date(),
          userId: userId || 'unknown',
        });
      }
      break;
      
    case 'ping':
      sendToClient(clientId, {
        type: 'notification',
        payload: { message: 'pong' },
        timestamp: new Date(),
        userId: userId || 'unknown',
      });
      break;
      
    default:
      console.log(`Unknown message type from ${clientId}:`, message.type);
  }
}

export function sendToClient(clientId: string, message: WebSocketMessage): void {
  const client = clients.get(clientId);
  if (client && client.readyState === WebSocket.OPEN) {
    client.send(JSON.stringify(message));
  }
}

export async function broadcastProgress(
  userId: string, 
  update: JobProgressUpdate
): Promise<void> {
  const userClientIds = userRooms.get(userId);
  if (!userClientIds) return;
  
  const message: WebSocketMessage = {
    type: 'progress',
    payload: update,
    timestamp: new Date(),
    userId,
  };
  
  userClientIds.forEach(clientId => {
    sendToClient(clientId, message);
  });
}

export async function broadcastToUser(
  userId: string, 
  type: WebSocketMessage['type'], 
  payload: unknown
): Promise<void> {
  const userClientIds = userRooms.get(userId);
  if (!userClientIds) return;
  
  const message: WebSocketMessage = {
    type,
    payload,
    timestamp: new Date(),
    userId,
  };
  
  userClientIds.forEach(clientId => {
    sendToClient(clientId, message);
  });
}

export function getConnectedClientsCount(): number {
  return clients.size;
}
