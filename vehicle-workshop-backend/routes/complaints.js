const express = require('express');
const auth = require('../middleware/auth');
const complaintController = require('../controllers/complaintController');

const router = express.Router();

router.post('/', auth, complaintController.create);
router.get('/mine', auth, complaintController.getMine);

module.exports = router;
