const Service = require('../models/Service');
const AppError = require('../utils/AppError');
const {
  normalizeName,
  requireString,
  optionalString,
  requireObjectId,
} = require('../utils/validators');

/**
 * List services. Inactive services are hidden unless includeInactive is true.
 * Only admins may request inactive services (enforced by the controller).
 */
async function listServices({ includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };
  return Service.find(filter).sort({ name: 1 });
}

async function getServiceById(id) {
  const validId = requireObjectId(id, 'service id');
  const service = await Service.findById(validId);
  if (!service) {
    throw new AppError('Service not found', 404);
  }
  return service;
}

async function createService({ name, description }) {
  const cleanName = requireString(name, 'Service name', { min: 2, max: 80 });
  const cleanDescription = optionalString(description, 'Description', { max: 500 });
  const nameKey = normalizeName(cleanName);

  const existing = await Service.findOne({ nameKey });
  if (existing) {
    throw new AppError(`A service named "${existing.name}" already exists`, 409);
  }

  try {
    return await Service.create({ name: cleanName, description: cleanDescription, nameKey });
  } catch (err) {
    if (err && err.code === 11000) {
      throw new AppError('A service with this name already exists', 409);
    }
    throw err;
  }
}

/**
 * Update a service with an explicit allowlist of fields: name, description, isActive.
 */
async function updateService(id, payload) {
  const service = await getServiceById(id);
  const updates = {};

  if (payload.name !== undefined) {
    const cleanName = requireString(payload.name, 'Service name', { min: 2, max: 80 });
    const nameKey = normalizeName(cleanName);

    if (nameKey !== service.nameKey) {
      const duplicate = await Service.findOne({ nameKey, _id: { $ne: service._id } });
      if (duplicate) {
        throw new AppError(`A service named "${duplicate.name}" already exists`, 409);
      }
      updates.name = cleanName;
      updates.nameKey = nameKey;
    }
  }

  if (payload.description !== undefined) {
    updates.description = optionalString(payload.description, 'Description', { max: 500 });
  }

  if (payload.isActive !== undefined) {
    if (typeof payload.isActive !== 'boolean') {
      throw new AppError('isActive must be true or false', 400);
    }
    updates.isActive = payload.isActive;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields were provided to update', 400);
  }

  Object.assign(service, updates);

  try {
    await service.save();
  } catch (err) {
    if (err && err.code === 11000) {
      throw new AppError('A service with this name already exists', 409);
    }
    throw err;
  }

  return service;
}

module.exports = { listServices, getServiceById, createService, updateService };
