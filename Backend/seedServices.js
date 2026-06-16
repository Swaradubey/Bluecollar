/**
 * seedServices.js
 * Safe seed script for the Worker Booking Platform.
 *
 * - Connects to MongoDB using the .env MONGO_URI.
 * - Does NOT delete any existing data.
 * - Inserts sample services ONLY if a service with the same name does not exist.
 * - Also creates matching Category entries if they don't exist.
 *
 * Usage:
 *   cd Backend
 *   node seedServices.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const Service = require('./models/Service');
const Category = require('./models/Category');

const SAMPLE_SERVICES = [
  {
    name: 'Electrician',
    description: 'Professional electrical repair, wiring, installations and maintenance services.',
    imageUrl: 'https://img.icons8.com/color/96/electrical.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
  {
    name: 'Plumber',
    description: 'Expert plumbing services including pipe repair, installation and leak fixing.',
    imageUrl: 'https://img.icons8.com/color/96/plumbing.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
  {
    name: 'Carpenter',
    description: 'Skilled carpentry and woodwork including furniture repair and custom builds.',
    imageUrl: 'https://img.icons8.com/color/96/carpenter.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
  {
    name: 'Painter',
    description: 'Interior and exterior painting services with premium quality finishes.',
    imageUrl: 'https://img.icons8.com/color/96/paint-brush.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
  {
    name: 'Gardener',
    description: 'Lawn mowing, garden maintenance, landscaping and plant care services.',
    imageUrl: 'https://img.icons8.com/color/96/garden.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
  {
    name: 'Cleaner',
    description: 'Professional home and office deep cleaning services.',
    imageUrl: 'https://img.icons8.com/color/96/broom.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
  {
    name: 'Moving & Labour',
    description: 'Reliable moving assistance, loading, unloading and packing services.',
    imageUrl: 'https://img.icons8.com/color/96/truck.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
  {
    name: 'AC Repair',
    description: 'Air conditioner installation, repair and servicing by certified technicians.',
    imageUrl: 'https://img.icons8.com/color/96/air-conditioner.png',
    status: 'approved',
    isPublic: true,
    createdByRole: 'admin',
  },
];

async function seedServices() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('[Seed] MONGO_URI is not defined in .env file. Exiting.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('[Seed] Connected to MongoDB.');

    let inserted = 0;
    let skipped = 0;

    for (const serviceData of SAMPLE_SERVICES) {
      // Check if a service with this name already exists (case-insensitive)
      const existingService = await Service.findOne({
        name: { $regex: new RegExp(`^${serviceData.name}$`, 'i') },
      });

      if (existingService) {
        console.log(`[Seed] Skipping "${serviceData.name}" — already exists.`);
        skipped++;
        continue;
      }

      // Insert the service
      await Service.create(serviceData);
      console.log(`[Seed] Inserted service: "${serviceData.name}"`);
      inserted++;

      // Also create matching Category if it doesn't exist
      const existingCategory = await Category.findOne({
        name: { $regex: new RegExp(`^${serviceData.name}$`, 'i') },
      });

      if (!existingCategory) {
        await Category.create({
          name: serviceData.name,
          description: serviceData.description,
        });
        console.log(`[Seed]   → Created matching category: "${serviceData.name}"`);
      }
    }

    console.log('\n[Seed] ✅ Done!');
    console.log(`[Seed]    Inserted : ${inserted} service(s)`);
    console.log(`[Seed]    Skipped  : ${skipped} service(s) (already existed)`);
  } catch (err) {
    console.error('[Seed] Error:', err.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('[Seed] MongoDB connection closed.');
    process.exit(0);
  }
}

seedServices();
