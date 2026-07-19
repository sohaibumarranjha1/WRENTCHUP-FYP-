const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const auth = require('../middleware/auth');

router.post('/', auth, reviewController.create);
router.get('/:id', reviewController.getByReviewed);

module.exports = router;
