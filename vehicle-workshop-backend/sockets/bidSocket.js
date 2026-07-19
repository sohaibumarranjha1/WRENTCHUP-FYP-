// Handle real-time bid updates
module.exports = (io, socket) => {
  // When mechanic submits bid
  socket.on('newBid', (data) => {
    console.log('💰 New bid submitted:', data);
    // Broadcast to the customer who posted the request
    io.to(`customer_${data.customerId}`).emit('bidNotification', {
      message: `New bid on your request: ${data.mechanicName}`,
      bid: data,
      timestamp: new Date(),
    });
  });

  // Bid accepted
  socket.on('bidAccepted', (data) => {
    console.log('✅ Bid accepted:', data);
    // Notify mechanic
    io.to(`mechanic_${data.mechanicId}`).emit('bidAcceptedNotification', {
      message: 'Your bid has been accepted!',
      bid: data,
    });
  });

  // Bid rejected
  socket.on('bidRejected', (data) => {
    console.log('❌ Bid rejected:', data);
    io.to(`mechanic_${data.mechanicId}`).emit('bidRejectedNotification', {
      message: 'Your bid was rejected',
      bid: data,
    });
  });
};
