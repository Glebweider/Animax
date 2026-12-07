import { io, Socket } from 'socket.io-client';
import { getTokenFromStorage } from '../functions/storage';

let socket: Socket | null = null;
let isConnection: boolean = false;
let connectionAttempts: number = 0;
const MAX_ATTEMPTS = 10;

const disconnectSocket = () => {
    if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
    }
    isConnection = false;
    connectionAttempts = 0;
};

const connectSocket = () => {
    const token = getTokenFromStorage();
    if (!token || socket) return;

    isConnection = false;
    connectionAttempts = 0;

    socket = io(process.env.EXPO_PUBLIC_API_URL ?? '', {
        reconnection: true,
        reconnectionAttempts: MAX_ATTEMPTS,
        reconnectionDelay: 1500,
        auth: { token },
        extraHeaders: {
            Authorization: token,
        },
    });

    socket.on('connect', () => {
        isConnection = true;
        connectionAttempts = 0;
    });

    socket.on('disconnect', () => {
        isConnection = false;
    });

    socket.on('connect_error', () => {
        connectionAttempts += 1;
        if (connectionAttempts >= MAX_ATTEMPTS) {
            disconnectSocket();
        }
    });
};

export { socket, isConnection, connectSocket, disconnectSocket };