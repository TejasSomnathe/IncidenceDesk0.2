const express = require('express');
const incidentController = require('../controllers/incidentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

// Every incident route requires an authenticated user.
router.use(protect);

router.get('/', incidentController.listIncidents);
router.post('/', incidentController.createIncident);
router.get('/:id', incidentController.getIncident);

// Admin-only administrative operations.
router.patch('/:id/assign', authorize('admin'), incidentController.assignIncident);
router.patch('/:id/severity', authorize('admin'), incidentController.changeSeverity);

// Status changes are checked by role and assignment inside the status engine.
router.patch('/:id/status', incidentController.changeStatus);

// Notes and timeline.
router.post('/:id/notes', incidentController.addNote);

module.exports = router;
