const Complaint = require('../models/Complaint');
const User = require('../models/User');

const complaintController = {
  create: async (req, res) => {
    try {
      const userId = req.user.id;
      const { subject, details, contactNumber, workshopName } = req.body;

      if (!subject || !details || !contactNumber) {
        return res.status(400).json({ error: 'Subject, details, and contact number are required' });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const complaint = await Complaint.create({
        userId,
        subject,
        details,
        type: 'support',
        role: user.role,
        contactNumber,
        userName: user.name,
        email: user.email,
        workshopName: workshopName || user.workshop_name || null,
      });

      try {
        const io = req.app.get('io');
        if (io) {
          io.emit('complaintCreated', {
            complaintId: complaint.id,
            subject: complaint.subject || complaint.title,
            role: complaint.role,
            createdAt: complaint.created_at,
          });
        }
      } catch (socketError) {
        console.error('Complaint socket emit error:', socketError);
      }

      return res.status(201).json({
        message: 'Complaint submitted successfully',
        complaint,
      });
    } catch (error) {
      console.error('Create complaint error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  getMine: async (req, res) => {
    try {
      const all = await Complaint.getAll();
      const mine = all.filter((item) => item.user_id === req.user.id);
      return res.status(200).json(mine);
    } catch (error) {
      console.error('Get my complaints error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = complaintController;
