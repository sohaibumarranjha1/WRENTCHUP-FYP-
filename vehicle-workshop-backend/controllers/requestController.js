const Request = require('../models/Request');
const Bid = require('../models/Bid');
const RequestImage = require('../models/RequestImage');

const requestController = {
  // Create request (customer posts issue)
  create: async (req, res) => {
    try {
      const customerId = req.user.id;
      const { title, description, vehicleId } = req.body;

      if (!title || !description) {
        return res.status(400).json({ error: 'Title and description required' });
      }

      const newRequest = await Request.create(customerId, title, description, vehicleId);

      // Save images if provided
      const images = req.body.images || [];
      if (Array.isArray(images) && images.length > 0) {
        try {
          for (const imgUrl of images) {
            await RequestImage.create(newRequest.id, imgUrl);
          }
        } catch (imgErr) {
          console.error('Error saving request images:', imgErr);
        }
      }

      const requestPayload = {
        ...newRequest,
        bids: 0,
        bidList: [],
        images: Array.isArray(images) ? images.map((url, idx) => ({ id: `new-${idx}`, url })) : [],
      };

      try {
        const io = req.app.get('io');
        if (io) {
          io.emit('requestNotification', {
            message: `New request: ${newRequest.title}`,
            request: requestPayload,
            timestamp: new Date(),
          });
        }
      } catch (err) {
        console.error('Emit newRequest error:', err);
      }

      return res.status(201).json({
        message: 'Request created successfully',
        request: requestPayload,
      });
    } catch (error) {
      console.error('Create request error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get all open requests
  getAll: async (req, res) => {
    try {
      const requests = await Request.getAll();
      const enriched = await Promise.all(requests.map(async (request) => {
        const bidList = await Bid.getByRequestId(request.id);
        const images = await RequestImage.getByRequestId(request.id);
        return {
          ...request,
          bids: bidList.length,
          bidList,
          images,
        };
      }));
      return res.status(200).json(enriched);
    } catch (error) {
      console.error('Get requests error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get requests by customer
  getByCustomer: async (req, res) => {
    try {
      const customerId = req.user.id;
      const requests = await Request.getByCustomerId(customerId);
      const enriched = await Promise.all(requests.map(async (request) => {
        const bidList = await Bid.getByRequestId(request.id);
        const images = await RequestImage.getByRequestId(request.id);
        return {
          ...request,
          bids: bidList.length,
          bidList,
          images,
        };
      }));
      return res.status(200).json(enriched);
    } catch (error) {
      console.error('Get customer requests error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get request by ID (with bids)
  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const request = await Request.getById(id);

      if (!request) {
        return res.status(404).json({ error: 'Request not found' });
      }

      // Get bids for this request
      const bidList = await Bid.getByRequestId(id);

      // Get images
      let images = [];
      try {
        const RequestImage = require('../models/RequestImage');
        images = await RequestImage.getByRequestId(id);
      } catch (imgErr) {
        console.error('Error fetching request images:', imgErr);
      }

      return res.status(200).json({
        ...request,
        bids: bidList.length,
        bidList,
        images,
      });
    } catch (error) {
      console.error('Get request error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Delete request
  delete: async (req, res) => {
    try {
      const { id } = req.params;
      const request = await Request.getById(id);

      if (!request) {
        return res.status(404).json({ error: 'Request not found' });
      }

      // Check if user is the owner
      if (request.customer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      await Request.delete(id);
      return res.status(200).json({ message: 'Request deleted' });
    } catch (error) {
      console.error('Delete request error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = requestController;
