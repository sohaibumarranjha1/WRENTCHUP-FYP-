const User = require('../models/User');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const nodemailer = require('nodemailer');
const EmailVerification = require('../models/EmailVerification');

const authController = {
  // Signup
  signup: async (req, res) => {
    try {
      const { email, password, name, role, phone, city, workshopName } = req.body;

      // Validate input
      if (!email || !password || !name || !role) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const normalizedRole = role.toLowerCase();
      if (normalizedRole === 'mechanic' && !String(workshopName || '').trim()) {
        return res.status(400).json({ error: 'Workshop name is required for mechanic signup' });
      }

      // Check if user exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: 'User already exists' });
      }

      // Hash password
      const hashedPassword = await User.hashPassword(password);

      // Create user
      const newUser = await User.create(
        email,
        hashedPassword,
        name,
        normalizedRole,
        phone,
        city,
        normalizedRole === 'mechanic' ? workshopName.trim() : null
      );

      // Generate verification code and send email via Gmail SMTP
      try {
        await EmailVerification.deleteByEmail(email);
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 1000 * 60 * 15); // 15 minutes

        await EmailVerification.create(email, code, expiresAt);

        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.GMAIL_USER || config.gmail.user,
            pass: process.env.GMAIL_PASS || config.gmail.pass,
          },
        });

        await transporter.sendMail({
          from: process.env.GMAIL_USER || config.gmail.user,
          to: email,
          subject: 'Your verification code',
          text: `Your verification code is: ${code}. It expires in 15 minutes.`,
        });
      } catch (mailErr) {
        console.error('Verification email error:', mailErr);
      }

      return res.status(201).json({
        message: 'User created successfully. Verification code sent to email.',
        user: newUser,
      });
    } catch (error) {
      console.error('Signup error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Login
  login: async (req, res) => {
    try {
      const { email, password, role } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }

      if (!role) {
        return res.status(400).json({ error: 'Login role required' });
      }

      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const normalizedRole = role.toLowerCase();
      const userRole = user.role ? user.role.toLowerCase() : user.role;
      if (userRole !== normalizedRole) {
        return res.status(403).json({ error: `Please log in as ${userRole}` });
      }

      if (user.account_status === 'blocked' || user.account_status === 'suspended') {
        return res.status(403).json({ error: `Account is ${user.account_status}. Please contact support.` });
      }

      if (userRole === 'mechanic' && user.workshop_status === 'rejected') {
        return res.status(403).json({ error: 'Workshop profile rejected by admin.' });
      }

      // Check email verification: any pending verification means the user must verify before login
      const pending = await EmailVerification.findByEmail(email);
      if (pending) {
        return res.status(403).json({ error: 'Email not verified. Check your inbox for the code or resend it.' });
      }

      // Verify password
      const isValid = await User.verifyPassword(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate JWT
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, name: user.name },
        config.jwtSecret,
        { expiresIn: config.jwtExpire }
      );

      return res.status(200).json({
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role ? user.role.toLowerCase() : user.role,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Verify code
  verifyCode: async (req, res) => {
    try {
      const { email, code } = req.body;
      if (!email || !code) return res.status(400).json({ error: 'Email and code required' });

      const record = await EmailVerification.find(email, code);
      if (!record) return res.status(400).json({ error: 'Invalid code' });

      if (new Date(record.expires_at) < new Date()) {
        return res.status(400).json({ error: 'Code expired' });
      }

      // delete verification record
      await EmailVerification.delete(record.id);

      return res.status(200).json({ message: 'Email verified' });
    } catch (err) {
      console.error('Verify code error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Resend verification code
  resendVerificationCode: async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: 'Email required' });

      const user = await User.findByEmail(email);
      if (!user) return res.status(404).json({ error: 'User not found' });

      await EmailVerification.deleteByEmail(email);
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 15); // 15 minutes
      await EmailVerification.create(email, code, expiresAt);

      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER || config.gmail.user,
          pass: process.env.GMAIL_PASS || config.gmail.pass,
        },
      });

      await transporter.sendMail({
        from: process.env.GMAIL_USER || config.gmail.user,
        to: email,
        subject: 'Your verification code',
        text: `Your new verification code is: ${code}. It expires in 15 minutes.`,
      });

      return res.status(200).json({ message: 'Verification code resent' });
    } catch (err) {
      console.error('Resend verification error:', err);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get profile
  getProfile: async (req, res) => {
    try {
      const userId = req.user.id;
      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      return res.status(200).json({
        ...user,
        role: user.role ? user.role.toLowerCase() : user.role,
      });
    } catch (error) {
      console.error('Get profile error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Update profile
  updateProfile: async (req, res) => {
    try {
      const userId = req.user.id;
      const { name, phone, contact, city, avatarUrl, avatar, cnic } = req.body;
      const resolvedPhone = phone || contact;
      const resolvedAvatar = avatarUrl || avatar;

      const updated = await User.update(userId, name, resolvedPhone, city, resolvedAvatar, cnic);

      return res.status(200).json({
        message: 'Profile updated',
        user: {
          ...updated,
          role: updated.role ? updated.role.toLowerCase() : updated.role,
        },
      });
    } catch (error) {
      console.error('Update profile error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  },
};

module.exports = authController;
