import express from "express";
import Appointment from "../model/Appointment.js";
import Patient from "../model/Patient.js";
import Doctor from "../model/Doctor.js";
import Hospital from "../model/Hospital.js";
import { sendEmail } from "../utils/sendEmail.js";
import authmiddleware from "../middleware/authmiddleware.js";
import { buildDoctorSlots } from "../utils/slots.js";

const router = express.Router();

router.post("/create", authmiddleware, async (req, res) => {
  try {
    const patientId = req.body.patientId || req.user?.id;
    const {
      hospitalId,
      doctorId,
      appointmentDate,
      appointmentTime,
      problem,
      reportImage = ""
    } = req.body;

    if (reportImage) {
      const isValidDataImage =
        typeof reportImage === "string" &&
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(reportImage);

      if (!isValidDataImage || reportImage.length > 4 * 1024 * 1024) {
        return res.status(400).json({
          message: "Invalid report image format or file too large (max ~2 MB image)."
        });
      }
    }

    const [patient, doctor, hospital] = await Promise.all([
      Patient.findById(patientId),
      Doctor.findById(doctorId),
      Hospital.findById(hospitalId)
    ]);

    if (!patient || !doctor || !hospital) {
      return res.status(404).json({
        message: "Patient, Doctor or Hospital not found"
      });
    }

    if (doctor.isAvailable === false) {
      return res.status(400).json({
        message: "Selected doctor is currently unavailable for appointments."
      });
    }

    const allowedSlots = buildDoctorSlots(doctor);
    const matchingSlot = allowedSlots.find(
      (slot) => slot.time === appointmentTime && slot.available
    );

    if (!matchingSlot) {
      return res.status(400).json({
        message: "Selected time slot is not available in this doctor's schedule."
      });
    }

    const existingSlot = await Appointment.findOne({
      doctorId,
      appointmentDate,
      appointmentTime,
      status: { $ne: "Rejected" }
    });

    if (existingSlot) {
      return res.status(409).json({
        message: "This time slot is already booked. Please choose another slot."
      });
    }

    const appointment = await Appointment.create({
      patientId,
      hospitalId,
      doctorId,
      appointmentDate,
      appointmentTime,
      problem,
      reportImage
    });

    res.status(201).json({
      message: "Appointment Created",
      appointment
    });

    sendEmail(
      patient.email,
      "Appointment Booking Confirmation",
      `Hello ${patient.name},

Your appointment has been successfully booked.

Hospital: ${hospital.name}
Doctor: ${doctor.name}
Date: ${appointmentDate}
Time: ${appointmentTime}

Status: Pending Approval

You will receive another email when your appointment is approved or rejected.

Thank you for choosing HealthCare+.`
    ).catch((err) => {
      console.error("Appointment confirmation email error:", err.message);
    });
  } catch (error) {
    console.error("Appointment Error:", error);

    res.status(500).json({
      message: error.message
    });
  }
});

router.get(
  "/hospital/:hospitalId",
  async (req, res) => {

     try {

    const appointments = await Appointment.find({
      hospitalId: req.params.hospitalId
    })
    .populate("patientId")
    .populate("doctorId");

    res.json(appointments);

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});

router.get(
  "/patient/:patientId",
  async (req, res) => {

    try {

      const appointments =
        await Appointment.find({
          patientId: req.params.patientId
        })
        .populate("doctorId")
        .populate("hospitalId");

      res.json(appointments);

    } catch (error) {

      res.status(500).json({
        message: error.message
      });

    }

});

router.put("/:id/status", async (req, res) => {

  try {

    console.log("STATUS UPDATE REQUEST");
    console.log("Appointment ID:", req.params.id);
    console.log("New Status:", req.body.status);

    const appointment = await Appointment.findById(req.params.id)
      .populate("patientId")
      .populate("doctorId")
      .populate("hospitalId");

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    console.log("Patient:", appointment.patientId);
    console.log("Patient Email:", appointment.patientId?.email);

    appointment.status = req.body.status;

    await appointment.save();

    res.json(appointment);

    if (req.body.status === "Approved" && appointment.patientId?.email) {

      console.log("APPROVED → Sending email");

      sendEmail(
        appointment.patientId.email,
        "Appointment Approved",
        `Hello ${appointment.patientId.name},

Your appointment has been approved.

Hospital:
${appointment.hospitalId?.name || "N/A"}

Doctor:
${appointment.doctorId?.name || "N/A"}

Date:
${appointment.appointmentDate}

Time:
${appointment.appointmentTime}

Thank you for choosing HealthCare+.`
      ).then(() => console.log("APPROVAL EMAIL SENT"))
      .catch((err) => console.error("APPROVAL EMAIL ERROR:", err.message));
    }

    if (req.body.status === "Rejected" && appointment.patientId?.email) {

      console.log("REJECTED → Sending email");

      sendEmail(
        appointment.patientId.email,
        "Appointment Rejected",
        `Hello ${appointment.patientId.name},

Unfortunately, your appointment request has been rejected.

Please login and book another appointment.

Regards,
HealthCare+`
      ).then(() => console.log("REJECTION EMAIL SENT"))
      .catch((err) => console.error("REJECTION EMAIL ERROR:", err.message));
    }

  } catch (error) {

    console.error("STATUS UPDATE ERROR:", error);

    res.status(500).json({
      message: error.message
    });
  }
});


router.get(
  "/hospital/:hospitalId/patients",
  async (req, res) => {

    try {

      const appointments = await Appointment.find({
        hospitalId: req.params.hospitalId,
        status:"Approved"
      })
      .populate("patientId")
      .populate("doctorId");

      res.json(appointments);

    } catch (error) {

      res.status(500).json({
        message: error.message
      });

    }

});

router.put(
"/:appointmentId/prescription",
async (req,res) => {

  try {

    const appointment = await Appointment.findByIdAndUpdate(

      req.params.appointmentId,

      {
        prescriptionAdded: true
      },

      { new: true }

    );

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    res.json({
      message:
      "Prescription Updated"
    });

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});

export default router;