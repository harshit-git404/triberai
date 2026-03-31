import { io } from 'socket.io-client';

const SOCKET_BASE_URL = 'https://api.example.com';

export const socketClient = io(SOCKET_BASE_URL, {
  autoConnect: false,
  transports: ['websocket'],
});
