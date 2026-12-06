const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  genre: [{ type: String, trim: true }],
  language: { type: String, required: true, trim: true },
  durationMinutes: { type: Number, required: true, min: 1 },
  cast: [{ type: String, trim: true }],
  director: { type: String, trim: true },
  releaseDate: { type: Date },
  posterUrl: { type: String, default: null },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Movie', movieSchema);
