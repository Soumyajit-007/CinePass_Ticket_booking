const Movie = require('../models/Movie');
const Theater = require('../models/Theater');
const AppError = require('../utils/AppError');
const { saveMoviePoster, readMoviePoster, deleteMoviePoster } = require('../services/imageStorage');

exports.create = async (req, res) => res.status(201).json({ success: true, movie: await Movie.create(req.body) });

exports.list = async (req, res) => {
  const movies = await Movie.find({ isActive: true }).lean();
  const theaters = await Theater.find({ isActive: true, 'screens.shows.isActive': true })
    .select('name location screens.screenNumber screens.shows').lean();
  const data = movies.map(movie => {
    const playingAt = [];
    for (const theater of theaters) for (const screen of theater.screens) {
      const shows = screen.shows.filter(show => show.isActive && String(show.movie) === String(movie._id));
      if (shows.length) playingAt.push({ theaterId: theater._id, theaterName: theater.name, location: theater.location,
        screenNumber: screen.screenNumber, shows: shows.map(({ _id, startsAt, endsAt, availableSeats }) => ({ showId: _id, startsAt, endsAt, availableSeats })) });
    }
    const posterUrl = movie.posterUrl?.startsWith('movie-posters/') ? `/api/movies/${movie._id}/poster` : movie.posterUrl;
    return { ...movie, posterUrl, theaterCount: playingAt.length, theaters: playingAt };
  });
  res.json({ success: true, count: data.length, movies: data });
};

exports.update = async (req, res) => {
  const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!movie) throw new AppError('Movie not found', 404);
  res.json({ success: true, movie });
};

exports.remove = async (req, res) => {
  const movie = await Movie.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!movie) throw new AppError('Movie not found', 404);
  await Theater.updateMany({ 'screens.shows.movie': movie._id }, { $set: { 'screens.$[].shows.$[show].isActive': false } }, { arrayFilters: [{ 'show.movie': movie._id }] });
  res.json({ success: true, message: 'Movie and its future show listings deactivated' });
};

exports.uploadPoster = async (req, res) => {
  if (!req.file) throw new AppError('A JPEG, PNG or WebP poster image is required', 400);
  const movie = await Movie.findById(req.params.id);
  if (!movie || !movie.isActive) throw new AppError('Active movie not found', 404);
  const previousObject = movie.posterUrl;
  const objectName = await saveMoviePoster(movie.id, req.file);
  movie.posterUrl = objectName;
  try {
    await movie.save();
  } catch (error) {
    await deleteMoviePoster(objectName, movie.id).catch(() => {});
    throw error;
  }
  if (previousObject) await deleteMoviePoster(previousObject, movie.id).catch(error => console.error('Old poster cleanup failed:', error.message));
  res.json({ success: true, posterUrl: `/api/movies/${movie.id}/poster` });
};

exports.getPoster = async (req, res) => {
  const movie = await Movie.findOne({ _id: req.params.id, isActive: true }).select('posterUrl');
  if (!movie?.posterUrl?.startsWith('movie-posters/')) throw new AppError('Poster not found', 404);
  try {
    const { buffer, contentType } = await readMoviePoster(movie.posterUrl, movie.id);
    res.set({ 'Content-Type': contentType, 'Content-Length': buffer.length, 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' });
    res.send(buffer);
  } catch (error) {
    if (error.code === 404) throw new AppError('Poster not found', 404);
    throw error;
  }
};
