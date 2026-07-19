const express = require('express');
const workshopController = require('../controllers/workshopController');

const router = express.Router();

router.get('/', workshopController.getAll);

module.exports = router;
