import { createRoomManager } from './roomManager.js';
import { SAMPLE_TEXTS, pickSampleText } from './sampleTexts.js';

/**
 * Registers TypeRace realtime Socket.io event handlers on the given Server instance.
 *
 * @param {import('socket.io').Server} io
 * @param {object} [options]
 * @returns {ReturnType<typeof createRoomManager>}
 */
export function registerRealtime(io, options = {}) {
  const roomManager = createRoomManager({
    ...options,
    onCountdownStart(roomId, state) {
      io.to(roomId).emit('room:state', state);
    },
    onRaceStart(roomId, { state, raceStart }) {
      io.to(roomId).emit('room:state', state);
      io.to(roomId).emit('race:start', raceStart);
    },
    onProgress(roomId, progress) {
      io.to(roomId).emit('race:progress', progress);
    },
    onRaceFinish(roomId, { state, results }) {
      io.to(roomId).emit('room:state', state);
      io.to(roomId).emit('race:result', results);
    },
  });

  io.on('connection', (socket) => {
    function leavePreviousRoom(previousRoom) {
      if (!previousRoom) return;
      socket.leave(previousRoom.roomId);
      if (previousRoom.state) {
        io.to(previousRoom.roomId).emit('room:state', previousRoom.state);
      }
    }

    socket.on('room:quick', (payload = {}) => {
      const { roomId, state, previousRoom } = roomManager.joinQuickRace(
        socket.id,
        payload?.name,
      );

      leavePreviousRoom(previousRoom);
      socket.join(roomId);
      io.to(roomId).emit('room:state', state);
    });

    socket.on('room:create', (payload = {}, ack) => {
      const { roomId, state, previousRoom } = roomManager.createPrivateRoom(socket.id, payload);
      leavePreviousRoom(previousRoom);
      socket.join(roomId);
      io.to(roomId).emit('room:state', state);
      if (typeof ack === 'function') {
        ack({
          roomId,
          racers: state.racers,
          timeLimitSec: state.timeLimitSec ?? null,
          finishOnFirst: Boolean(state.finishOnFirst),
        });
      }
    });

    socket.on('room:rename', (payload = {}) => {
      const res = roomManager.renameRacer(socket.id, payload?.name);
      if (res.updated) {
        io.to(res.roomId).emit('room:state', res.state);
      }
    });

    socket.on('room:join', (payload = {}, ack) => {
      const res = roomManager.joinPrivateRoom(socket.id, payload);
      leavePreviousRoom(res.previousRoom);
      if (res.error) {
        if (typeof ack === 'function') ack({ error: res.error });
        return;
      }
      socket.join(res.roomId);
      if (res.alreadyInRoom) {
        socket.emit('room:state', res.state);
      } else {
        io.to(res.roomId).emit('room:state', res.state);
      }
      if (typeof ack === 'function') {
        ack({ roomId: res.roomId, state: res.state });
      }
    });

    socket.on('room:start', (payload = {}) => {
      const res = roomManager.startPrivateRoom(socket.id, payload);
      if (res.started) {
        io.to(res.roomId).emit('room:state', res.state);
      }
    });

    socket.on('room:leave', () => {
      const left = roomManager.leaveRoom(socket.id);
      if (left) {
        socket.leave(left.roomId);
        if (left.state) {
          io.to(left.roomId).emit('room:state', left.state);
        }
      }
    });

    socket.on('race:keys', (payload) => {
      roomManager.submitKeys(socket.id, payload);
    });

    socket.on('disconnect', () => {
      const left = roomManager.leaveRoom(socket.id);
      if (left?.state) {
        io.to(left.roomId).emit('room:state', left.state);
      }
    });
  });

  return roomManager;
}

export { createRoomManager, SAMPLE_TEXTS, pickSampleText };
