import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/index.js';
import { User } from '../models/index.js';

async function createAdmin() {
  const email = (process.env.ADMIN_EMAIL || env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error(
      '❌ Please provide ADMIN_EMAIL and ADMIN_PASSWORD environment variables.\n' +
        '   Example (PowerShell): $env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="YourStrongPassword1"; npm run admin:create'
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error('❌ ADMIN_PASSWORD must be at least 10 characters.');
    process.exit(1);
  }

  await connectDatabase();
  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = ROLES.ADMIN;
    existing.passwordHash = passwordHash;
    existing.isActive = true;
    await existing.save();
    console.log(`✅ Updated existing user to administrator: ${email}`);
  } else {
    await User.create({
      firstName: 'Store',
      lastName: 'Admin',
      email,
      phone: '9876543210',
      passwordHash,
      role: ROLES.ADMIN,
      isActive: true,
      isEmailVerified: true,
    });
    console.log(`✅ Created administrator account: ${email}`);
  }

  await disconnectDatabase();
}

createAdmin().catch((err) => {
  console.error('❌ Admin creation failed:', err);
  process.exit(1);
});
