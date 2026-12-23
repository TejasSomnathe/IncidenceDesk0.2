const express = require('express');
const serviceController = require('../controllers/serviceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', protect, serviceController.listServices);
router.post('/', protect, authorize('admin'), serviceController.createService);
router.patch('/:id', protect, authorize('admin'), serviceController.updateService);

module.exports = router;
