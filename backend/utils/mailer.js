// Gửi email bằng nodemailer.
// - Có cấu hình SMTP_HOST trong .env (vd Gmail + mật khẩu ứng dụng): gửi thật tới hộp thư người nhận.
// - Không cấu hình: dùng hộp thư thử nghiệm Ethereal (https://ethereal.email). Mail KHÔNG tới người thật;
//   backend in ra link để mở xem từng email — tiện khi phát triển và demo.
const nodemailer = require('nodemailer');

let transporterPromise = null;

function getTransporter() {
  if (!transporterPromise) {
    transporterPromise = process.env.SMTP_HOST
      ? Promise.resolve(nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: Number(process.env.SMTP_PORT) === 465, // cổng 465 dùng SSL, 587 dùng STARTTLS
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        }))
      : nodemailer.createTestAccount().then((account) => {
          console.log('[Email] Chưa cấu hình SMTP => dùng hộp thư thử nghiệm Ethereal');
          return nodemailer.createTransport({
            host: account.smtp.host,
            port: account.smtp.port,
            secure: account.smtp.secure,
            auth: { user: account.user, pass: account.pass },
          });
        });
    // Lỗi (vd mất mạng) thì lần gửi sau thử tạo lại
    transporterPromise.catch(() => { transporterPromise = null; });
  }
  return transporterPromise;
}

async function sendMail({ to, subject, html }) {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || 'Mộc <no-reply@moc.vn>',
    to,
    subject,
    html,
  });
  const previewUrl = nodemailer.getTestMessageUrl(info); // chỉ có khi dùng Ethereal
  if (previewUrl) console.log(`[Email] "${subject}" -> ${to}\n        Xem: ${previewUrl}`);
  return previewUrl || null;
}

// Gửi nền, không chờ: email lỗi chỉ ghi log, KHÔNG làm hỏng thao tác chính (đơn đã đặt vẫn thành công)
function sendMailInBackground(mail) {
  sendMail(mail).catch((err) => console.error(`[Email] Gửi "${mail.subject}" tới ${mail.to} thất bại:`, err.message));
}

module.exports = { sendMail, sendMailInBackground };
