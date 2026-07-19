// Handle real-time request updates
module.exports = (io, socket) => {
  // When a new request is posted
  socket.on('newRequest', (data) => {
    console.log('📌 New request posted:', data);
    // Broadcast to all connected mechanics
    io.emit('requestNotification', {
      message: `New request: ${data.title}`,
      request: data,
      timestamp: new Date(),
    });
  });

  // Request status updated
  socket.on('requestStatusChanged', (data) => {
    console.log('🔄 Request status changed:', data);
    io.emit('requestStatusNotification', data);
  });
};
