const PDFDocument = require('pdfkit');

const bookingReference = booking => `CP-${String(booking._id).slice(-8).toUpperCase()}`;
const formatUtc = value => new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  timeZone: 'UTC', timeZoneName: 'short'
}).format(new Date(value));

function generateTicketPdf(booking) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 0, compress: true });
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = 52;
    const width = 491;
    doc.rect(0, 0, 595, 842).fill('#f6f4ef');
    doc.roundedRect(left, 48, width, 746, 10).fill('#ffffff');

    doc.fillColor('#262622').font('Helvetica-Bold').fontSize(14).text('CINEPASS', left + 30, 78, { characterSpacing: 2 });
    doc.fillColor('#a74635').font('Helvetica-Bold').fontSize(9).text('BOOKING CONFIRMATION', left + 30, 113, { characterSpacing: 1.6 });
    doc.moveTo(left + 30, 140).lineTo(left + width - 30, 140).lineWidth(1).strokeColor('#e6e3dc').stroke();

    doc.fillColor('#262622').font('Helvetica').fontSize(10).text('YOUR FILM', left + 30, 165, { characterSpacing: 1.2 });
    doc.font('Helvetica-Bold').fontSize(27).text(booking.movie?.name || 'Movie', left + 30, 188, { width: width - 60 });
    const detail = [booking.movie?.language, booking.movie?.durationMinutes ? `${booking.movie.durationMinutes} min` : null].filter(Boolean).join('  /  ');
    if (detail) doc.fillColor('#72716b').font('Helvetica').fontSize(11).text(detail, left + 30, doc.y + 8);

    const top = 292;
    doc.roundedRect(left + 30, top, width - 60, 112, 6).fill('#f3f1eb');
    doc.fillColor('#a74635').font('Helvetica-Bold').fontSize(9).text('SHOWTIME', left + 48, top + 19, { characterSpacing: 1.2 });
    doc.fillColor('#262622').font('Helvetica-Bold').fontSize(18).text(formatUtc(booking.startsAt), left + 48, top + 42, { width: width - 96 });
    doc.fillColor('#72716b').font('Helvetica').fontSize(10).text('Time shown in UTC', left + 48, top + 77);

    const infoTop = 442;
    const label = (text, x, y) => doc.fillColor('#77766f').font('Helvetica-Bold').fontSize(8).text(text.toUpperCase(), x, y, { characterSpacing: 1 });
    const value = (text, x, y, w = 205) => doc.fillColor('#262622').font('Helvetica').fontSize(12).text(String(text || '—'), x, y, { width: w });
    label('Cinema', left + 30, infoTop); value(booking.theater?.name, left + 30, infoTop + 17);
    label('Location', left + 275, infoTop); value(booking.theater?.location, left + 275, infoTop + 17, 175);
    label('Screen', left + 30, infoTop + 70); value(booking.screenNumber, left + 30, infoTop + 87);
    label('Tickets', left + 275, infoTop + 70); value(booking.ticketCount, left + 275, infoTop + 87);
    label('Booked for', left + 30, infoTop + 140); value(booking.user?.name || booking.user?.email, left + 30, infoTop + 157, width - 60);

    doc.moveTo(left + 30, 664).lineTo(left + width - 30, 664).lineWidth(1).strokeColor('#e6e3dc').stroke();
    label('Booking reference', left + 30, 686);
    doc.fillColor('#262622').font('Helvetica-Bold').fontSize(18).text(bookingReference(booking), left + 30, 704);
    const status = booking.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED';
    doc.roundedRect(left + width - 145, 700, 115, 28, 4).fill(booking.status === 'cancelled' ? '#f2e9e6' : '#eaf1e8');
    doc.fillColor(booking.status === 'cancelled' ? '#8d5145' : '#466540').font('Helvetica-Bold').fontSize(9).text(status, left + width - 145, 710, { width: 115, align: 'center', characterSpacing: 1 });
    doc.fillColor('#77766f').font('Helvetica').fontSize(9).text('Keep this confirmation for your records. Present it at the cinema if requested.', left + 30, 754, { width: width - 60, align: 'center' });

    doc.end();
  });
}

module.exports = { generateTicketPdf, bookingReference };
