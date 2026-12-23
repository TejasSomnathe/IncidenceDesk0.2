const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};
  // Role is never read from the request: registration always creates an engineer.
  const user = await authService.registerUser({ name, email, password });
  res.status(201).json({ data: { user } });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const { user, token } = await authService.loginUser({ email, password });
  res.status(200).json({ data: { user, token } });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id);
  res.status(200).json({ data: { user } });
});

module.exports = { register, login, me };
