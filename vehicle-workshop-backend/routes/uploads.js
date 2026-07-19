const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const uploadController = require('../controllers/uploadController');

router.post('/', auth, uploadController.uploadImage);

module.exports = router;
