const Review = require('../models/Review');

const create = async (req, res) => {
  try {
    const reviewerId = req.user && req.user.id;
    if (!reviewerId) return res.status(401).json({ message: 'Unauthorized' });

    const { reviewedId, rating, reviewText, reviewedRole } = req.body;
    if (!reviewedId || !rating) return res.status(400).json({ message: 'Missing fields' });

    const review = await Review.create(reviewerId, reviewedId, rating, reviewText, reviewedRole);
    res.json({ success: true, review });
  } catch (err) {
    console.error('create review err', err);
    res.status(500).json({ message: 'Server error' });
  }
};

const getByReviewed = async (req, res) => {
  try {
    const reviewedId = parseInt(req.params.id, 10);
    if (!reviewedId) return res.status(400).json({ message: 'Invalid id' });
    const reviews = await Review.getByReviewedId(reviewedId);
    const summary = await Review.getSummaryByReviewedId(reviewedId);
    res.json({ success: true, reviews, summary });
  } catch (err) {
    console.error('get reviews err', err);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { create, getByReviewed };
