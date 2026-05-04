import { Server } from 'socket.io';
import { register_room_socket } from './room.socket';

export function register_sockets(io: Server) {
  register_room_socket(io);
}
