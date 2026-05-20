import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { logger } from '../utils/logger';

export let socketIo: SocketIOServer;

export function initializeSocket(server: http.Server) {
  socketIo = new SocketIOServer(server, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      methods: ['GET', 'POST']
    }
  });

  socketIo.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    socket.on('user_order_request', (data) => {
      logger.info(`Order request from ${socket.id}:`, data);
      
      // Broadcast to agents
      socket.emit('order_processing', {
        status: 'processing',
        message: 'Your order is being processed'
      });
    });

    socket.on('voice_input', (data) => {
      logger.info(`Voice input from ${socket.id}`);
      
      socket.emit('voice_acknowledged', {
        status: 'received',
        message: 'Voice input received'
      });
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  return socketIo;
}

export function broadcast(event: string, data: any) {
  if (socketIo) {
    socketIo.emit(event, data);
  }
}
