const Bid = require('../models/Bid');
const Request = require('../models/Request');
const Appointment = require('../models/Appointment');

const bidController = {
  // Create bid (mechanic submits bid)
  create: async (req, res) => {
    try {
      const mechanicId = req.user.id;
      const { requestId, amount, description } = req.body;

      if (!requestId || !amount) {
        return res.status(400).json({ error: 'Request ID and amount required' });
      }

      const newBid = await Bid.create(requestId, mechanicId, amount, description);

      try {
        const io = req.app.get('io');
        // Find request owner
        const reqRow = await Request.getById(requestId);
        const customerId = reqRow ? reqRow.customer_id : null;
        if (io && customerId) {
          io.to(`customer_${customerId}`).emit('bidNotification', {
            message: `New bid on your request from mechanic ${newBid.mechanic_id}`,
            bid: newBid,
            timestamp: new Date(),
          });
        }
      } catch (err) {
        console.error('Emit newBid error:', err);
      }

      return res.status(201).json({
        message: 'Bid submitted successfully',
        bid: newBid,
      });
    } catch (error) {
      console.error('Create bid error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get bids for a request
  getByRequest: async (req, res) => {
    try {
      const { requestId } = req.params;
      const bids = await Bid.getByRequestId(requestId);
      return res.status(200).json(bids);
    } catch (error) {
      console.error('Get bids error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get mechanic's bids
  getByMechanic: async (req, res) => {
    try {
      const mechanicId = req.user.id;
      const bids = await Bid.getByMechanicId(mechanicId);
      return res.status(200).json(bids);
    } catch (error) {
      console.error('Get mechanic bids error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Update bid
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { amount, description } = req.body;

      const bid = await Bid.getById(id);
      if (!bid) {
        return res.status(404).json({ error: 'Bid not found' });
      }

      // Check if user is the mechanic
      if (bid.mechanic_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      const updated = await Bid.update(id, amount, description);
      return res.status(200).json({
        message: 'Bid updated',
        bid: updated,
      });
    } catch (error) {
      console.error('Update bid error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Accept bid
  accept: async (req, res) => {
    try {
      const { id } = req.params;

      const bid = await Bid.getById(id);
      if (!bid) {
        return res.status(404).json({ error: 'Bid not found' });
      }

      // Verify bid ownership
      if (bid.customer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      await Bid.updateStatus(id, 'accepted');
      await Bid.rejectOtherBids(bid.request_id, id);
      await Request.updateStatus(bid.request_id, 'accepted');

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      const appointment = await Appointment.create(bid.customer_id, bid.mechanic_id, bid.request_id, tomorrow);

      const bidDetails = await Bid.getById(id);

      try {
        const io = req.app.get('io');
        const mechanicId = bidDetails ? bidDetails.mechanic_id : null;
        if (io && mechanicId) {
          io.to(`mechanic_${mechanicId}`).emit('bidAcceptedNotification', {
            message: 'Your bid has been accepted!',
            bid: bidDetails,
            appointment,
            customerId: bid.customer_id,
            timestamp: new Date(),
          });
        }
      } catch (err) {
        console.error('Emit bidAccepted error:', err);
      }

      return res.status(200).json({
        message: 'Bid accepted',
        bid: bidDetails,
        appointment,
      });
    } catch (error) {
      console.error('Accept bid error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Reject bid
  reject: async (req, res) => {
    try {
      const { id } = req.params;

      const bid = await Bid.getById(id);
      if (!bid) {
        return res.status(404).json({ error: 'Bid not found' });
      }

      const updated = await Bid.updateStatus(id, 'rejected');
      return res.status(200).json({
        message: 'Bid rejected',
        bid: updated,
      });
    } catch (error) {
      console.error('Reject bid error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Delete bid
  delete: async (req, res) => {
    try {
      const { id } = req.params;

      const bid = await Bid.getById(id);
      if (!bid) {
        return res.status(404).json({ error: 'Bid not found' });
      }

      if (bid.mechanic_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      await Bid.delete(id);
      return res.status(200).json({ message: 'Bid deleted' });
    } catch (error) {
      console.error('Delete bid error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = bidController;
