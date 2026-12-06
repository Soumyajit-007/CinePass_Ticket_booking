require('dotenv').config();
const mongoose = require('mongoose');
const connectDatabase = require('../src/config/db');
const User = require('../src/models/User');
const Role = require('../src/models/Role');

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();
  if (!email) throw new Error('Usage: npm run admin:promote -- user@example.com');
  await connectDatabase();
  await Role.bulkWrite(['user', 'admin'].map(name => ({ updateOne: { filter: { name }, update: { $setOnInsert: { name } }, upsert: true } })));
  const user = await User.findOne({ email });
  if (!user) throw new Error(`No account found for ${email}. Sign up and verify the email first.`);
  if (!user.isEmailVerified) throw new Error(`The account ${email} has not verified its email.`);
  const adminRole = await Role.findOne({ name: 'admin' });
  if (String(user.role) === String(adminRole._id)) {
    console.log(`${email} already has the admin role.`);
    return;
  }
  user.role = adminRole._id;
  await user.save();
  console.log(`Granted admin role to ${email}.`);
}

main()
  .catch(error => { console.error(error.message); process.exitCode = 1; })
  .finally(async () => { await mongoose.connection.close(); });
