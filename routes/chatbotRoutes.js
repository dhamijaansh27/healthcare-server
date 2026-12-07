import express from "express";
import authmiddleware from "../middleware/authmiddleware.js";
import {
  fetchPatientChatbotContext,
  generatePatientChatReply
} from "../utils/chatbotService.js";

const router = express.Router();

router.get("/context", authmiddleware, async (req, res) => {
  try {
    const patientId = req.user?.id;
    if (!patientId || (req.user?.role && req.user.role !== "patient")) {
      return res.status(403).json({
        message: "Patient access required"
      });
    }

    const context = await fetchPatientChatbotContext(patientId);
    if (!context) {
      return res.status(404).json({
        message: "Patient not found"
      });
    }

    res.json({
      patient: context.patient,
      firstName: context.firstName,
      summaryCounts: context.summaryCounts
    });
  } catch (error) {
    console.error("CHATBOT CONTEXT ERROR:", error);
    res.status(500).json({
      message: error.message || "Failed to load chatbot context"
    });
  }
});

router.post("/chat", authmiddleware, async (req, res) => {
  try {
    const patientId = req.user?.id;
    if (!patientId || (req.user?.role && req.user.role !== "patient")) {
      return res.status(403).json({
        message: "Patient access required"
      });
    }

    const { message, history, reportImage } = req.body || {};
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Message is required"
      });
    }

    const result = await generatePatientChatReply({
      patientId,
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
      reportImage: typeof reportImage === "string" ? reportImage : ""
    });

    if (!result) {
      return res.status(404).json({
        message: "Patient not found"
      });
    }

    res.json({
      reply: result.reply,
      patientName: result.patientName,
      firstName: result.firstName,
      appointmentBooked: result.appointmentBooked,
      bookedAppointment: result.bookedAppointment
    });
  } catch (error) {
    console.error("CHATBOT CHAT ERROR:", error);
    res.status(500).json({
      message: error.message || "Something went wrong while generating a reply"
    });
  }
});

export default router;
