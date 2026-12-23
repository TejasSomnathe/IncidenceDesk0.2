const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboardService');

const getSummary = asyncHandler(async (_req, res) => {
  const summary = await dashboardService.getSummary();
  res.status(200).json({ data: summary });
});

module.exports = { getSummary };
