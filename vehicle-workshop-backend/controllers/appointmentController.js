const Appointment = require('../models/Appointment');

const appointmentController = {
  // Create appointment
  create: async (req, res) => {
    try {
      const customerId = req.user.id;
      const { mechanicId, requestId, appointmentDate } = req.body;

      if (!mechanicId || !appointmentDate) {
        return res.status(400).json({ error: 'Mechanic ID and appointment date required' });
      }

      const newAppointment = await Appointment.create(customerId, mechanicId, requestId, appointmentDate);

      try {
        const io = req.app.get('io');
        if (io && newAppointment) {
          io.to(`mechanic_${mechanicId}`).emit('appointmentCreated', {
            message: 'New appointment scheduled',
            appointment: newAppointment,
          });
          io.to(`customer_${customerId}`).emit('appointmentCreated', {
            message: 'Appointment confirmed',
            appointment: newAppointment,
          });
        }
      } catch (err) {
        console.error('Emit appointmentCreated error:', err);
      }

      return res.status(201).json({
        message: 'Appointment created',
        appointment: newAppointment,
      });
    } catch (error) {
      console.error('Create appointment error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get all appointments (admin)
  getAll: async (req, res) => {
    try {
      const appointments = await Appointment.getAll();
      return res.status(200).json(appointments);
    } catch (error) {
      console.error('Get appointments error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get appointments for customer
  getByCustomer: async (req, res) => {
    try {
      const customerId = req.user.id;
      const appointments = await Appointment.getByCustomerId(customerId);
      return res.status(200).json(appointments);
    } catch (error) {
      console.error('Get customer appointments error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get appointments for mechanic
  getByMechanic: async (req, res) => {
    try {
      const mechanicId = req.user.id;
      const appointments = await Appointment.getByMechanicId(mechanicId);
      return res.status(200).json(appointments);
    } catch (error) {
      console.error('Get mechanic appointments error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Update appointment
  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { appointmentDate, status } = req.body;

      const updated = await Appointment.update(id, appointmentDate, status);
      return res.status(200).json({
        message: 'Appointment updated',
        appointment: updated,
      });
    } catch (error) {
      console.error('Update appointment error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Delete appointment
  delete: async (req, res) => {
    try {
      const { id } = req.params;
      await Appointment.delete(id);
      return res.status(200).json({ message: 'Appointment deleted' });
    } catch (error) {
      console.error('Delete appointment error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = appointmentController;
