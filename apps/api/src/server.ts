import { createServer } from 'http';
import { Server } from 'socket.io';
import app from './app';
import { register_sockets } from './sockets';

export function start_server() {
  const server = createServer(app);
  const io = new Server(server, {
    cors: { origin: '*' },
  });

  register_sockets(io);

  server.listen(5000, () => {
    console.log('API running on :5000');
  });
}
