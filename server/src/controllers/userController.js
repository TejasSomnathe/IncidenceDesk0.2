const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

/** Admin-only: list engineer accounts for the assignment dropdown. */
const listEngineers = asyncHandler(async (_req, res) => {
  const users = await User.find({ role: 'engineer' }).sort({ name: 1 });
  res.status(200).json({ data: { users } });
});

module.exports = { listEngineers };
