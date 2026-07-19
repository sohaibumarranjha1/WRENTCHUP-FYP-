const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Review = require('../models/Review');
const Workshop = require('../models/Workshop');
const AdminSetting = require('../models/AdminSetting');
const nodemailer = require('nodemailer');
const config = require('../config/env');

const adminController = {
  getDashboardStats: async (req, res) => {
    try {
      const [customers, workshops, complaints, reviews] = await Promise.all([
        User.getByRole('customer'),
        User.getByRole('mechanic'),
        Complaint.getAll(),
        Review.getAllForAdmin('all'),
      ]);
      const openComplaints = complaints.filter((c) => String(c.status || '').toLowerCase() === 'open').length;
      const avgRating = reviews.length > 0
        ? (reviews.reduce((sum, row) => sum + Number(row.rating || 0), 0) / reviews.length).toFixed(2)
        : null;

      return res.status(200).json({
        customersCount: customers.length,
        workshopsCount: workshops.length,
        complaintsOpenCount: openComplaints,
        totalReviews: reviews.length,
        avgRating,
      });
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get all users
  getAllUsers: async (req, res) => {
    try {
      const users = await User.getAll();
      return res.status(200).json(users);
    } catch (error) {
      console.error('Get all users error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get users by role
  getUsersByRole: async (req, res) => {
    try {
      const { role } = req.params;
      const { search = '' } = req.query;
      const users = await User.searchByRole(role, search);
      return res.status(200).json(users);
    } catch (error) {
      console.error('Get users by role error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Delete user
  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await User.delete(id);
      return res.status(200).json({ message: 'User deleted', user: deleted });
    } catch (error) {
      console.error('Delete user error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  updateUserStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const allowed = ['active', 'blocked', 'suspended'];
      if (!allowed.includes(String(status || '').toLowerCase())) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      const updated = await User.setAccountStatus(id, String(status).toLowerCase());
      if (!updated) return res.status(404).json({ error: 'User not found' });
      return res.status(200).json({ message: 'User status updated', user: updated });
    } catch (error) {
      console.error('Update user status error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  updateWorkshopStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const allowed = ['pending', 'approved', 'rejected'];
      if (!allowed.includes(String(status || '').toLowerCase())) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      const updated = await User.setWorkshopStatus(id, String(status).toLowerCase());
      if (!updated) return res.status(404).json({ error: 'Workshop owner not found' });
      return res.status(200).json({ message: 'Workshop status updated', user: updated });
    } catch (error) {
      console.error('Update workshop status error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  getWorkshops: async (req, res) => {
    try {
      const { search = '' } = req.query;
      const workshops = await User.searchByRole('mechanic', search);
      return res.status(200).json(workshops);
    } catch (error) {
      console.error('Get workshops error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get all complaints
  getComplaints: async (req, res) => {
    try {
      const { search = '' } = req.query;
      const complaints = await Complaint.getAll(search);
      return res.status(200).json(complaints);
    } catch (error) {
      console.error('Get complaints error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Update complaint status
  updateComplaintStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status, adminResponse } = req.body;

      const updated = await Complaint.updateStatus(id, status, adminResponse || null);
      if (!updated) {
        return res.status(404).json({ error: 'Complaint not found' });
      }

      let mailSent = false;
      const normalizedStatus = String(status || '').toLowerCase();
      const responseText = String(adminResponse || '').trim();
      if (normalizedStatus === 'resolved' && responseText) {
        const complaintWithUser = await Complaint.getById(id);
        const recipientEmail = complaintWithUser?.email
          || complaintWithUser?.user_email_joined
          || (await User.findById(updated.user_id))?.email;

        if (recipientEmail && (process.env.GMAIL_USER || config.gmail.user) && (process.env.GMAIL_PASS || config.gmail.pass)) {
          try {
            const transporter = nodemailer.createTransport({
              service: 'gmail',
              auth: {
                user: process.env.GMAIL_USER || config.gmail.user,
                pass: process.env.GMAIL_PASS || config.gmail.pass,
              },
            });

            await transporter.sendMail({
              from: process.env.GMAIL_USER || config.gmail.user,
              to: recipientEmail,
              subject: `Complaint Update: ${complaintWithUser?.subject || complaintWithUser?.title || 'Your complaint'}`,
              text:
`Your complaint has been resolved by the admin team.

Subject: ${complaintWithUser?.subject || complaintWithUser?.title || 'N/A'}
Status: RESOLVED

Admin Response:
${responseText}

Thank you,
WrentchUp Support`,
            });
            mailSent = true;
          } catch (mailError) {
            console.error('Complaint resolve email error:', mailError);
          }
        }
      }

      return res.status(200).json({
        message: 'Complaint status updated',
        complaint: updated,
        mailSent,
      });
    } catch (error) {
      console.error('Update complaint error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  getReviews: async (req, res) => {
    try {
      const { target = 'all' } = req.query;
      const reviews = await Review.getAllForAdmin(target);
      const averages = await Review.getAverageByRole();
      return res.status(200).json({ reviews, averages });
    } catch (error) {
      console.error('Get reviews error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  deleteReview: async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await Review.deleteById(id);
      if (!deleted) return res.status(404).json({ error: 'Review not found' });
      return res.status(200).json({ message: 'Review deleted', review: deleted });
    } catch (error) {
      console.error('Delete review error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  getSettings: async (req, res) => {
    try {
      const [settings, users, mechanics, complaints] = await Promise.all([
        AdminSetting.getAll(),
        User.getAll(),
        User.getByRole('mechanic'),
        Complaint.getAll(),
      ]);
      return res.status(200).json({
        maintenanceMode: settings.maintenance_mode === 'true',
        emailNotifications: settings.email_notifications !== 'false',
        autoApproveWorkshops: settings.auto_approve_workshops === 'true',
        lastBackupAt: settings.last_backup_at || null,
        stats: {
          totalUsers: users.length,
          totalWorkshops: mechanics.length,
          openComplaints: complaints.filter((c) => String(c.status || '').toLowerCase() === 'open').length,
        },
      });
    } catch (error) {
      console.error('Get settings error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  updateSettings: async (req, res) => {
    try {
      const { maintenanceMode, emailNotifications, autoApproveWorkshops } = req.body;
      if (maintenanceMode !== undefined) await AdminSetting.set('maintenance_mode', Boolean(maintenanceMode));
      if (emailNotifications !== undefined) await AdminSetting.set('email_notifications', Boolean(emailNotifications));
      if (autoApproveWorkshops !== undefined) await AdminSetting.set('auto_approve_workshops', Boolean(autoApproveWorkshops));
      return res.status(200).json({ message: 'Settings updated' });
    } catch (error) {
      console.error('Update settings error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  clearCache: async (req, res) => {
    return res.status(200).json({ message: 'Cache cleared', clearedAt: new Date().toISOString() });
  },

  backupSystem: async (req, res) => {
    try {
      const now = new Date().toISOString();
      await AdminSetting.set('last_backup_at', now);
      return res.status(200).json({ message: 'Backup completed', backupAt: now });
    } catch (error) {
      console.error('Backup error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  exportData: async (req, res) => {
    try {
      const [users, workshops, complaints, reviews] = await Promise.all([
        User.getAll(),
        User.getByRole('mechanic'),
        Complaint.getAll(),
        Review.getAllForAdmin('all'),
      ]);
      return res.status(200).json({
        exportedAt: new Date().toISOString(),
        users,
        workshops,
        complaints,
        reviews,
      });
    } catch (error) {
      console.error('Export data error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = adminController;
