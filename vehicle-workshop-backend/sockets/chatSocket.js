// Handle real-time chat updates
module.exports = (io, socket) => {
  // User sends message
  socket.on('chatMessage', (data) => {
    console.log('💬 Chat message:', data);
    // Broadcast to all connected users
    io.emit('newChatMessage', {
      userId: data.userId,
      message: data.message,
      timestamp: new Date(),
    });
  });

  // AI response received
  socket.on('aiResponse', (data) => {
    console.log('🤖 AI response:', data);
    io.to(`user_${data.userId}`).emit('aiResponseReceived', {
      response: data.response,
      timestamp: new Date(),
    });
  });
};
