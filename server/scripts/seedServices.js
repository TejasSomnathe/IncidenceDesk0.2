/**
 * Idempotent sample service seed script.
 * Creates a few realistic services if they do not exist yet.
 * Services are matched by their normalized nameKey, so re-running adds nothing.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const Service = require('../src/models/Service');
const { normalizeName } = require('../src/utils/validators');

const SAMPLE_SERVICES = [
  {
    name: 'Authentication API',
    description: 'Login, token issuing and session validation for all customer-facing applications.',
  },
  {
    name: 'Payment Gateway',
    description: 'Card payments, refunds and payment provider callbacks.',
  },
  {
    name: 'Notification Service',
    description: 'Email, SMS and push notification delivery pipeline.',
  },
  {
    name: 'Customer Dashboard',
    description: 'Web dashboard where customers view accounts, invoices and usage.',
  },
  {
    name: 'Order Processing API',
    description: 'Order intake, stock reservation and fulfilment workflow.',
  },
];

async function seedServices() {
  let created = 0;

  for (const sample of SAMPLE_SERVICES) {
    const nameKey = normalizeName(sample.name);
    const existing = await Service.findOne({ nameKey });
    if (existing) continue;

    await Service.create({ name: sample.name, nameKey, description: sample.description, isActive: true });
    created += 1;
  }

  console.log(`Service seed finished: ${created} created, ${SAMPLE_SERVICES.length - created} already existed.`);
}

connectDB()
  .then(seedServices)
  .catch((err) => {
    console.error('Service seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
