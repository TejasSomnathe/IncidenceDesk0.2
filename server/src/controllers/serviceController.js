const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const serviceService = require('../services/serviceService');

const listServices = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true';
  if (includeInactive && req.user.role !== 'admin') {
    throw new AppError('Only admins can view inactive services', 403);
  }
  const services = await serviceService.listServices({ includeInactive });
  res.status(200).json({ data: { services } });
});

const createService = asyncHandler(async (req, res) => {
  const { name, description } = req.body || {};
  const service = await serviceService.createService({ name, description });
  res.status(201).json({ data: { service } });
});

const updateService = asyncHandler(async (req, res) => {
  const body = req.body || {};
  // Allowlist: only name, description and isActive can be changed.
  const service = await serviceService.updateService(req.params.id, {
    name: body.name,
    description: body.description,
    isActive: body.isActive,
  });
  res.status(200).json({ data: { service } });
});

module.exports = { listServices, createService, updateService };
