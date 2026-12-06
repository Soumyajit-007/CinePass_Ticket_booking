const nodemailer = require('nodemailer');

function getTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    if (process.env.NODE_ENV !== 'production') return null;
    throw new Error('SMTP is required in production');
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}

exports.sendMail = async ({ to, subject, text, html, attachments = [] }) => {
  const transport = getTransport();
  if (!transport) {
    const attachmentNames = attachments.map(file => file.filename || file.name || 'file').join(', ');
    console.log(`[development mail preview] To: ${to}\nSubject: ${subject}\n${text}${attachmentNames ? `\nAttachments: ${attachmentNames}` : ''}`);
    return { sent: false, preview: true };
  }
  await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text, html, attachments });
  return { sent: true, preview: false };
};
