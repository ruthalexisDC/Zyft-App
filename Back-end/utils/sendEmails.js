
import nodemailer from "nodemailer";

export const sendEmail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: false,
    family: 4, // Force IPv4
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  // Test Gmail SMTP connection
  await transporter.verify();

  console.log("SMTP server is ready to send emails");

  const info = await transporter.sendMail({
    from: `"Zyft" <${process.env.EMAIL_FROM}>`,
    to,
    subject,
    html,
  });

  console.log("Email sent:", {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
  });

  return info;
};
