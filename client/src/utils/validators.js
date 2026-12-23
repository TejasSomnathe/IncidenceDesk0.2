const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin({ email, password }) {
  const errors = {};
  const cleanEmail = (email || '').trim();
  if (!cleanEmail) errors.email = 'Email is required.';
  else if (!EMAIL_REGEX.test(cleanEmail)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword }) {
  const errors = {};
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim();

  if (!cleanName) errors.name = 'Name is required.';
  else if (cleanName.length < 2) errors.name = 'Name must be at least 2 characters.';
  else if (cleanName.length > 80) errors.name = 'Name must be at most 80 characters.';

  if (!cleanEmail) errors.email = 'Email is required.';
  else if (!EMAIL_REGEX.test(cleanEmail)) errors.email = 'Enter a valid email address.';

  if (!password) errors.password = 'Password is required.';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters.';

  if (!confirmPassword) errors.confirmPassword = 'Confirm your password.';
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';

  return errors;
}

export function validateIncident({ title, description, service, severity }) {
  const errors = {};
  const cleanTitle = (title || '').trim();
  const cleanDescription = (description || '').trim();

  if (!cleanTitle) errors.title = 'Title is required.';
  else if (cleanTitle.length < 3) errors.title = 'Title must be at least 3 characters.';
  else if (cleanTitle.length > 140) errors.title = 'Title must be at most 140 characters.';

  if (!cleanDescription) errors.description = 'Description is required.';
  else if (cleanDescription.length < 5) errors.description = 'Description must be at least 5 characters.';
  else if (cleanDescription.length > 5000) errors.description = 'Description must be at most 5000 characters.';

  if (!service) errors.service = 'Select a service.';
  if (!severity) errors.severity = 'Select a severity.';

  return errors;
}

export function validateService({ name, description }) {
  const errors = {};
  const cleanName = (name || '').trim();
  if (!cleanName) errors.name = 'Service name is required.';
  else if (cleanName.length < 2) errors.name = 'Service name must be at least 2 characters.';
  else if (cleanName.length > 80) errors.name = 'Service name must be at most 80 characters.';
  if ((description || '').trim().length > 500) errors.description = 'Description must be at most 500 characters.';
  return errors;
}
