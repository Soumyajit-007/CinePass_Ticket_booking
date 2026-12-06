const Theater = require('../models/Theater');
const Movie = require('../models/Movie');
const AppError = require('../utils/AppError');

exports.listAll = async (req, res) => {
  const theaters = await Theater.find({ isActive: true }).sort({ name: 1 }).lean();
  res.json({ success: true, theaters });
};

exports.create = async (req, res) => {
  const { name, location, numberOfScreens } = req.body;
  if (!name || !location || !Number.isInteger(Number(numberOfScreens)) || Number(numberOfScreens) < 1) throw new AppError('name, location and positive numberOfScreens are required', 400);
  const screens = Array.from({ length: Number(numberOfScreens) }, (_, i) => ({ screenNumber: i + 1, shows: [] }));
  res.status(201).json({ success: true, theater: await Theater.create({ name, location, screens }) });
};

exports.assignShow = async (req, res) => {
  const { screenNumber, movieId, startsAt, endsAt, capacity } = req.body;
  const theater = await Theater.findById(req.params.id);
  if (!theater) throw new AppError('Theater not found', 404);
  const screen = theater.screens.find(s => s.screenNumber === Number(screenNumber));
  if (!screen) throw new AppError('Screen not found in theater', 404);
  const movie = await Movie.findOne({ _id: movieId, isActive: true });
  if (!movie) throw new AppError('Active movie not found', 404);
  const start = new Date(startsAt); const end = new Date(endsAt); const seats = Number(capacity);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start || !Number.isInteger(seats) || seats < 1) throw new AppError('Valid startsAt, endsAt and positive capacity are required', 400);
  if (screen.shows.some(show => show.isActive && start < show.endsAt && end > show.startsAt)) throw new AppError('Show overlaps another show on this screen', 409);
  screen.shows.push({ movie: movie._id, startsAt: start, endsAt: end, capacity: seats, availableSeats: seats });
  await theater.save();
  res.status(201).json({ success: true, show: screen.shows[screen.shows.length - 1] });
};

exports.listForMovie = async (req, res) => {
  const { id } = req.params;
  const theaters = await Theater.find({ isActive: true, 'screens.shows.movie': id, 'screens.shows.isActive': true })
    .select('name location screens.screenNumber screens.shows').lean();
  const results = [];
  for (const theater of theaters) for (const screen of theater.screens) {
    const shows = screen.shows.filter(show => show.isActive && String(show.movie) === id)
      .map(show => ({ showId: show._id, startsAt: show.startsAt, endsAt: show.endsAt, availableSeats: show.availableSeats }));
    if (shows.length) results.push({ theaterId: theater._id, name: theater.name, location: theater.location, screenNumber: screen.screenNumber, shows });
  }
  res.json({ success: true, movieId: id, theaters: results });
};
