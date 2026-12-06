const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Theater = require('../models/Theater');
const Movie = require('../models/Movie');
const AppError = require('../utils/AppError');
const { sendMail } = require('../utils/mailer');
const { generateTicketPdf, bookingReference } = require('../services/ticketPdf');

async function getTicketBooking(id) {
  return Booking.findById(id)
    .populate('movie', 'name language durationMinutes')
    .populate('theater', 'name location')
    .populate('user', 'name email');
}

function assertBookingAccess(booking, user) {
  if (user.role?.name !== 'admin' && (!booking.user || String(booking.user._id) !== String(user._id))) {
    throw new AppError('You do not have access to this booking', 403);
  }
}

async function emailTicket(booking, email) {
  const pdf = await generateTicketPdf(booking);
  const reference = bookingReference(booking);
  return sendMail({
    to: email,
    subject: `Your CinePass ticket: ${booking.movie?.name || 'Movie'}`,
    text: `Your booking is confirmed. The ticket PDF for ${booking.movie?.name || 'your movie'} is attached. Booking reference: ${reference}.`,
    attachments: [{ filename: `cinepass-ticket-${reference}.pdf`, content: pdf, contentType: 'application/pdf' }]
  });
}

exports.create = async (req, res) => {
  const { movieId, theaterId, showId, ticketCount } = req.body;
  const count = Number(ticketCount);
  if (!mongoose.isValidObjectId(movieId) || !mongoose.isValidObjectId(theaterId) || !mongoose.isValidObjectId(showId) || !Number.isInteger(count) || count < 1) throw new AppError('movieId, theaterId, showId and positive integer ticketCount are required', 400);
  const theater = await Theater.findOneAndUpdate(
    { _id: theaterId, 'screens.shows._id': showId, 'screens.shows.movie': movieId, 'screens.shows.isActive': true, 'screens.shows.availableSeats': { $gte: count } },
    { $inc: { 'screens.$[].shows.$[show].availableSeats': -count } },
    { new: true, arrayFilters: [{ 'show._id': showId, 'show.movie': movieId, 'show.isActive': true }] }
  );
  if (!theater) throw new AppError('Show not found or not enough seats available', 409);
  const screen = theater.screens.find(s => s.shows.id(showId));
  const show = screen.shows.id(showId);
  try {
    const booking = await Booking.create({ user: req.user._id, movie: movieId, theater: theaterId, screenNumber: screen.screenNumber, showId, startsAt: show.startsAt, ticketCount: count });
    let ticketEmailSent = false;
    try {
      const populatedBooking = await getTicketBooking(booking._id);
      const delivery = await emailTicket(populatedBooking, req.user.email);
      ticketEmailSent = delivery.sent;
    } catch (mailError) {
      console.error(`Ticket email failed for booking ${booking.id}:`, mailError.message);
    }
    res.status(201).json({
      success: true,
      booking,
      ticketDownloadUrl: `/api/bookings/${booking.id}/ticket.pdf`,
      ticketEmailSent,
      message: ticketEmailSent
        ? 'Booking confirmed. Your ticket PDF was emailed.'
        : 'Booking confirmed. Download the ticket from your account; email delivery is unavailable.'
    });
  } catch (error) {
    await Theater.updateOne({ _id: theaterId }, { $inc: { 'screens.$[].shows.$[show].availableSeats': count } }, { arrayFilters: [{ 'show._id': showId }] });
    throw error;
  }
};

exports.downloadTicket = async (req, res) => {
  const booking = await getTicketBooking(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  assertBookingAccess(booking, req.user);
  const pdf = await generateTicketPdf(booking);
  const filename = `cinepass-ticket-${bookingReference(booking)}.pdf`;
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': pdf.length,
    'Cache-Control': 'private, no-store'
  });
  res.send(pdf);
};

exports.emailTicket = async (req, res) => {
  const booking = await getTicketBooking(req.params.id);
  if (!booking) throw new AppError('Booking not found', 404);
  assertBookingAccess(booking, req.user);
  if (booking.status !== 'confirmed') throw new AppError('Only confirmed bookings can receive a ticket email', 409);
  const delivery = await emailTicket(booking, booking.user.email);
  res.json({
    success: true,
    sent: delivery.sent,
    message: delivery.sent ? 'Ticket PDF sent to your email.' : 'Email is not configured yet; download the ticket from your account.'
  });
};

exports.cancel = async (req, res) => {
  const booking = await Booking.findOneAndUpdate({ _id: req.params.id, user: req.user._id, status: 'confirmed' }, { $set: { status: 'cancelled', cancelledAt: new Date() } }, { new: true });
  if (!booking) throw new AppError('Active booking not found', 404);
  await Theater.updateOne({ _id: booking.theater }, { $inc: { 'screens.$[].shows.$[show].availableSeats': booking.ticketCount } }, { arrayFilters: [{ 'show._id': booking.showId }] });
  res.json({ success: true, booking });
};

exports.history = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id }).populate('movie', 'name language').populate('theater', 'name location').sort({ createdAt: -1 });
  res.json({ success: true, bookings });
};

exports.movieReport = async (req, res) => {
  const report = await Booking.aggregate([{ $match: { status: 'confirmed' } }, { $group: { _id: '$movie', totalTickets: { $sum: '$ticketCount' }, bookingCount: { $sum: 1 } } }, { $lookup: { from: 'movies', localField: '_id', foreignField: '_id', as: 'movie' } }, { $unwind: '$movie' }, { $project: { _id: 0, movieId: '$_id', movieName: '$movie.name', totalTickets: 1, bookingCount: 1 } }, { $sort: { totalTickets: -1 } }]);
  res.json({ success: true, report });
};

exports.theaterReport = async (req, res) => {
  const report = await Booking.aggregate([{ $match: { status: 'confirmed' } }, { $group: { _id: { theater: '$theater', movie: '$movie', showId: '$showId', startsAt: '$startsAt', screenNumber: '$screenNumber' }, totalTickets: { $sum: '$ticketCount' }, bookingCount: { $sum: 1 } } }, { $lookup: { from: 'theaters', localField: '_id.theater', foreignField: '_id', as: 'theater' } }, { $lookup: { from: 'movies', localField: '_id.movie', foreignField: '_id', as: 'movie' } }, { $unwind: '$theater' }, { $unwind: '$movie' }, { $project: { _id: 0, theaterId: '$_id.theater', theaterName: '$theater.name', movieName: '$movie.name', showId: '$_id.showId', startsAt: '$_id.startsAt', screenNumber: '$_id.screenNumber', totalTickets: 1, bookingCount: 1 } }, { $sort: { theaterName: 1, startsAt: 1 } }]);
  res.json({ success: true, report });
};

exports.emailSummary = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id }).populate('movie', 'name').populate('theater', 'name location').sort({ createdAt: -1 });
  const lines = bookings.map(b => `${b.status.toUpperCase()}: ${b.movie?.name || 'Movie'} at ${b.theater?.name || 'Theater'}, ${b.startsAt.toISOString()} — ${b.ticketCount} ticket(s)`).join('\n') || 'No bookings found.';
  const delivery = await sendMail({ to: req.user.email, subject: 'Your CinePass booking summary', text: lines });
  res.json({ success: true, sent: delivery.sent, message: delivery.sent ? 'Booking summary sent to your email' : 'Email is not configured; the summary was logged by the development server.' });
};
