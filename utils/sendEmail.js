import dns from "dns";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

dns.setDefaultResultOrder("ipv4first");

dns.setServers([
  "8.8.8.8",
  "1.1.1.1"
]);

const transporter = nodemailer.createTransport({

  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  family: 4, // Force IPv4
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASSWORD
  }

});

export const sendEmail = async (to, subject, text) => {
  try {

    const info = await transporter.sendMail({
      from: process.env.EMAIL,
      to,
      subject,
      text
    });

    console.log("Email sent:", info.messageId);

  } catch (error) {

    console.error("EMAIL ERROR:", error);

    throw error;
  }
};