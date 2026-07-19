const Workshop = require('../models/Workshop');

const workshopController = {
  getAll: async (req, res) => {
    try {
      const workshops = await Workshop.getAll();
      return res.status(200).json(workshops);
    } catch (error) {
      console.error('Get workshops error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = workshopController;
