import { io } from 'socket.io-client';

const rawSocketUrl =
  import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_SERVER_URL || '';
const SOCKET_URL = rawSocketUrl.replace(/\/+$/, '');

let socketInstance = null;

/**
 * Returns the shared Socket.IO client instance.
 * Configured with autoConnect: false so screens control connection lifecycle cleanly.
 */
export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL || undefined, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 2,
      timeout: 3000,
    });
  }
  return socketInstance;
}

/**
 * Socket event contracts used across the frontend:
 * Client emits:
 *   - 'room:quick'  -> { name }
 *   - 'race:keys'   -> { keys: [{ k, t }] }   (batched every 200ms)
 *   - 'room:create' -> { title, mode, difficulty, maxPlayers, name }
 *   - 'room:join'   -> { roomId, name }
 *   - 'room:start'  -> { roomId }
 *   - 'room:leave'  -> { roomId }
 *
 * Server emits:
 *   - 'room:state'    -> { racers: [{ userId, name }], status, startAt, serverNow }
 *   - 'race:start'    -> { text, startAt }
 *   - 'race:progress' -> [{ userId, pos, wpm, done }]
 *   - 'race:result'   -> [{ userId, name, place, netWpm, acc, timeMs, flagged, reasons }]
 */
export const SOCKET_EVENTS = {
  CLIENT: {
    QUICK_RACE: 'room:quick',
    RACE_KEYS: 'race:keys',
    CREATE_ROOM: 'room:create',
    JOIN_ROOM: 'room:join',
    START_ROOM: 'room:start',
    LEAVE_ROOM: 'room:leave',
    RENAME_RACER: 'room:rename',
  },
  SERVER: {
    ROOM_STATE: 'room:state',
    RACE_START: 'race:start',
    RACE_PROGRESS: 'race:progress',
    RACE_RESULT: 'race:result',
  },
};
