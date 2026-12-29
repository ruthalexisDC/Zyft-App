
// import nodemailer from "nodemailer";

// export const sendEmail = async ({ to, subject, html }) => {
//   const transporter = nodemailer.createTransport({
//     host: process.env.EMAIL_HOST,
//     port: Number(process.env.EMAIL_PORT),
//     secure: false,
//     family: 4, // Force IPv4
//     auth: {
//       user: process.env.EMAIL_USER,
//       pass: process.env.EMAIL_PASS,
//     },
//   });

//   // Test Gmail SMTP connection
//   await transporter.verify();

//   console.log("SMTP server is ready to send emails");

//   const info = await transporter.sendMail({
//     from: `"Zyft" <${process.env.EMAIL_FROM}>`,
//     to,
//     subject,
//     html,
//   });

//   console.log("Email sent:", {
//     messageId: info.messageId,
//     accepted: info.accepted,
//     rejected: info.rejected,
//   });

//   return info;
// };



import { Resend } from "resend";

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  return new Resend(apiKey);
};

export const sendEmail = async ({ to, subject, html }) => {
  if (!to || !subject || !html) {
    throw new Error("Email recipient, subject, and HTML are required");
  }

  const resend = getResendClient();

  const { data, error } = await resend.emails.send({
    from: "Zyft <onboarding@resend.dev>",
    to: [to],
    subject,
    html,
  });

  if (error) {
    console.error("Resend email failed:", error.message);
    throw new Error(error.message || "Failed to send email");
  }

  console.log("Email sent through Resend:", {
    id: data?.id,
  });

  return data;
};
