import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@funny-chat/shared';
import { useSessionStore } from '../store/session';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:4000';
let socket: Socket<ServerToClientEvents, ClientToServerEvents> | undefined;
let socketToken: string | undefined;

export function getSocket() {
  const token = useSessionStore.getState().tokens?.accessToken;
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelayMax: 5000,
    });
    socketToken = token;
  } else if (socketToken !== token) {
    const shouldReconnect = socket.connected || socket.active;
    socket.disconnect();
    socket.auth = { token };
    socketToken = token;
    if (shouldReconnect && token) socket.connect();
  }
  socket.auth = { token };
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket = undefined;
  socketToken = undefined;
}
