// Socket.io event handlers setup
module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('✅ User connected:', socket.id);

    // Notify all clients of user count
    io.emit('userCount', { total: io.engine.clientsCount });

    socket.on('disconnect', () => {
      console.log('❌ User disconnected:', socket.id);
      io.emit('userCount', { total: io.engine.clientsCount });
    });
  });

  return io;
};
