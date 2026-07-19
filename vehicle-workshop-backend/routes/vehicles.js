const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const vehicleController = require('../controllers/vehicleController');

router.post('/', auth, vehicleController.create);
router.get('/', auth, vehicleController.getByCustomer);
router.get('/:id', auth, vehicleController.getById);
router.put('/:id', auth, vehicleController.update);
router.delete('/:id', auth, vehicleController.delete);

module.exports = router;
