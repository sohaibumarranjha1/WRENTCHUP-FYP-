const Vehicle = require('../models/Vehicle');

const vehicleController = {
  create: async (req, res) => {
    try {
      const customerId = req.user.id;
      const { name, make, model, year, licensePlate } = req.body;
      if (!name) return res.status(400).json({ error: 'Vehicle name required' });
      const vehicle = await Vehicle.create(customerId, name, make, model, year, licensePlate);
      return res.status(201).json(vehicle);
    } catch (err) {
      console.error('Create vehicle error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  getByCustomer: async (req, res) => {
    try {
      const customerId = req.user.id;
      const vehicles = await Vehicle.getByCustomerId(customerId);
      return res.status(200).json(vehicles);
    } catch (err) {
      console.error('Get vehicles error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const vehicle = await Vehicle.getById(id);
      if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
      return res.status(200).json(vehicle);
    } catch (err) {
      console.error('Get vehicle error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, make, model, year } = req.body;
      const updated = await Vehicle.update(id, name, make, model, year);
      return res.status(200).json(updated);
    } catch (err) {
      console.error('Update vehicle error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      await Vehicle.delete(id);
      return res.status(200).json({ message: 'Vehicle deleted' });
    } catch (err) {
      console.error('Delete vehicle error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = vehicleController;
