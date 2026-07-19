const cloudinary = require('cloudinary').v2;
const config = require('../config/env');

cloudinary.config({
  cloud_name: config.cloudinary.cloudName || config.cloudinary.name,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
});

const uploadController = {
  // Accepts base64 data or remote URL and returns uploaded URL
  uploadImage: async (req, res) => {
    try {
      const { image } = req.body; // expect base64 or URL
      if (!image) return res.status(400).json({ error: 'Image required' });

      const result = await cloudinary.uploader.upload(image, { folder: 'vehicle_workshop' });
      return res.status(200).json({ url: result.secure_url });
    } catch (err) {
      console.error('Upload error:', err);
      return res.status(500).json({ error: 'Image upload failed' });
    }
  },
};

module.exports = uploadController;
