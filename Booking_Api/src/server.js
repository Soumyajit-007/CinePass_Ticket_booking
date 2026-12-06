require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const connectDatabase = require('./config/db');
const Role = require('./models/Role');

const port = Number(process.env.PORT || 5000);

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be configured');
  await connectDatabase();
  await Role.bulkWrite(['user', 'admin'].map(name => ({ updateOne: { filter: { name }, update: { $setOnInsert: { name } }, upsert: true } })));
  app.listen(port, () => console.log(`CinePass API listening on port ${port}`));
}

process.on('SIGINT', async () => { await mongoose.connection.close(); process.exit(0); });
process.on('SIGTERM', async () => { await mongoose.connection.close(); process.exit(0); });
start().catch(error => { console.error('Startup failed:', error.message); process.exit(1); });
