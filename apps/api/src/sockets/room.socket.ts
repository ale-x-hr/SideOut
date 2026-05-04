import { Server, Socket } from 'socket.io';

export function register_room_socket(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log('socket connected:', socket.id);

    socket.on('join-room', (room_code: string) => {
      socket.join(room_code);
      // broadcast so everyone in the room knows someone joined
      io.to(room_code).emit('room-updated', { room_code, user_id: socket.id });
    });

    socket.on('disconnect', () => {
      console.log('socket disconnected:', socket.id);
    });
  });
}
