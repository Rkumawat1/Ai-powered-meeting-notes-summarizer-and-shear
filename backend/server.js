// // server.js
// import express from "express";
// import bodyParser from "body-parser";
// import cors from "cors";
// import dotenv from "dotenv";
// import nodemailer from "nodemailer";
// import { GoogleGenerativeAI } from "@google/generative-ai";

// dotenv.config();
// const app = express();
// const port = 5000;

// app.use(cors());
// app.use(bodyParser.json({ limit: "10mb" }));

// // ✅ Gemini setup
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// // -----------------------------
// // API: Summarize
// // -----------------------------
// app.post("/api/summarize", async (req, res) => {
//   try {
//     const { transcript, prompt } = req.body;
//     if (!transcript) {
//       return res.status(400).json({ error: "Transcript is required." });
//     }

//     const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

//     const result = await model.generateContent(
//       `${prompt || "Summarize this meeting transcript"}:\n\n${transcript}`
//     );

//     res.json({ summary: result.response.text() });
//   } catch (err) {
//     console.error("❌ Summarization error:", err);
//     res.status(500).json({ error: "Failed to summarize transcript." });
//   }
// });

// // -----------------------------
// // API: Send Email
// // -----------------------------
// app.post("/api/send-email", async (req, res) => {
//   try {
//     const { recipients, subject, body, sender } = req.body;

//     if (!recipients?.length || !sender || !body) {
//       return res.status(400).json({ error: "Missing required fields." });
//     }

//     // ✅ Gmail SMTP using App Password (recommended)
//     const transporter = nodemailer.createTransport({
//       service: "gmail",
//       auth: {
//         user: process.env.SMTP_USER, // your Gmail
//         pass: process.env.SMTP_PASS, // app password, NOT Gmail password
//       },
//     });

//     const info = await transporter.sendMail({
//       from: sender,
//       to: recipients.join(", "),
//       subject: subject || "Meeting Summary",
//       html: body,
//     });

//     console.log("✅ Email sent:", info.messageId);
//     res.json({ message: "Email sent successfully!" });
//   } catch (err) {
//     console.error("❌ Email error:", err);
//     res.status(500).json({ error: "Failed to send email." });
//   }
// });

// // -----------------------------
// app.listen(port, () => {
//   console.log(`✅ Server running at http://localhost:${port}`);
// });


// server.js
// server.js
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import axios from "axios";

dotenv.config();
const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: "10mb" }));

// -------------------------
// /api/summarize
// -------------------------
app.post("/api/summarize", async (req, res) => {
  try {
    const { transcript, prompt } = req.body;
    if (!transcript?.trim()) return res.status(400).json({ error: "Transcript is required." });

    const modelName = process.env.GEMINI_MODEL || "gemini-1.5-flash";
    const instruction = prompt?.trim() || "Summarize the following meeting transcript into bullet points.";

    const fullPrompt = `${instruction}\n\nTranscript:\n${transcript}`;
    const url = `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const payload = { contents: [{ parts: [{ text: fullPrompt }] }] };
    const response = await axios.post(url, payload, { timeout: 60000 });

    const summary = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!summary) return res.status(500).json({ error: "No summary returned from Gemini." });

    res.json({ summary });
  } catch (err) {
    console.error(err.response?.data || err.message || err);
    res.status(500).json({ error: "Failed to generate summary." });
  }
});

// -------------------------
// /api/send-email
// -------------------------
app.post("/api/send-email", async (req, res) => {
  try {
    const { recipients, subject, body } = req.body;
    if (!recipients || recipients.length === 0) return res.status(400).json({ error: "Recipients are required." });
    if (!body?.trim()) return res.status(400).json({ error: "Email body is required." });

    const verifiedSender = process.env.SENDGRID_VERIFIED_EMAIL; // your verified SendGrid email
    if (!verifiedSender) return res.status(500).json({ error: "Verified sender email not set in .env" });

    // SendGrid SMTP
    const transporter = nodemailer.createTransport({
      host: "smtp.sendgrid.net",
      port: 587,
      secure: false,
      auth: {
        user: process.env.SENDGRID_USER || "apikey",
        pass: process.env.SENDGRID_PASS
      }
    });

    await transporter.sendMail({
      from: verifiedSender,
      to: recipients.join(", "),
      subject: subject || "Meeting Summary",
      html: body
    });

    res.json({ message: "Email sent successfully!" });
  } catch (err) {
    console.error("Error sending email:", err.message || err);
    res.status(500).json({ error: err.message || "Failed to send email." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));

