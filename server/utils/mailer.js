import nodemailer from "nodemailer";

export function emailConfigured() {
  return Boolean(
    process.env.EMAIL_HOST && process.env.EMAIL_PORT && process.env.EMAIL_USER && process.env.EMAIL_PASSWORD && process.env.EMAIL_FROM,
  );
}

let transporter = null;
let transporterKey = "";

function getTransporter() {
  const key = [process.env.EMAIL_HOST, process.env.EMAIL_PORT, process.env.EMAIL_USER].join("|");
  if (!transporter || transporterKey !== key) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    transporterKey = key;
  }
  return transporter;
}

async function sendMail(to, subject, text, html) {
  if (!emailConfigured()) throw new Error("Email service is not configured.");
  await getTransporter().sendMail({ from: process.env.EMAIL_FROM, to, subject, text, html });
}

export async function sendVerificationEmail(email, otp) {
  const subject = "Your Meet My Teacher verification code";
  const text = `Your Meet My Teacher verification code is ${otp}.\n\nIt expires in 5 minutes. Do not share this code with anyone.`;
  const html = `<p>Your Meet My Teacher verification code is:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px">${otp}</p>
<p>It expires in 5 minutes. Do not share this code with anyone.</p>`;
  await sendMail(email, subject, text, html);
}

export async function sendPasswordResetEmail(email, otp) {
  const subject = "Reset your Meet My Teacher password";
  const text = `Your Meet My Teacher password reset code is ${otp}.\n\nIt expires in 15 minutes. If you did not ask for this, ignore this email. Do not share this code with anyone.`;
  const html = `<p>Your Meet My Teacher password reset code is:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px">${otp}</p>
<p>It expires in 15 minutes. If you did not ask for this, ignore this email. Do not share this code with anyone.</p>`;
  await sendMail(email, subject, text, html);
}
