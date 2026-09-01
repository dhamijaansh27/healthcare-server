import express from "express";
import Appointment from "../model/Appointment.js";
import Patient from "../model/Patient.js";
import Doctor from "../model/Doctor.js";
import Hospital from "../model/Hospital.js";
import { sendEmail } from "../utils/sendEmail.js";
import authmiddleware from "../middleware/authmiddleware.js";

const router = express.Router();

router.post("/create",authmiddleware, async (req, res) => {

  try {

    const appointment =
      await Appointment.create(req.body);

    const patient = await Patient.findById(req.body.patientId);
    const doctor = await Doctor.findById(req.body.doctorId);
    const hospital = await Hospital.findById(req.body.hospitalId);

    if (!patient || !doctor || !hospital) {
      return res.status(404).json({
        message: "Patient, Doctor or Hospital not found"
      });
    }

    await sendEmail(
      patient.email,
      "Appointment Booking Confirmation",
      `Hello ${patient.name},

Your appointment has been successfully booked.

Hospital: ${hospital.name}
Doctor: ${doctor.name}
Date: ${req.body.appointmentDate}
Time: ${req.body.appointmentTime}

Status: Pending Approval

You will receive another email when your appointment is approved or rejected.

Thank you for choosing HealthCare+.`
    );

    res.status(201).json({
      message: "Appointment Created",
      appointment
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

    const appointments =
      await Appointment.find({
        patientId: req.params.patientId
      })
      .populate("doctorId")
      .populate("hospitalId");

    res.json(appointments);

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

    if (req.body.status === "Approved") {

      console.log("APPROVED → Sending email");

      await sendEmail(
        appointment.patientId.email,
        "Appointment Approved",
        `Hello ${appointment.patientId.name},

Your appointment has been approved.

Hospital:
${appointment.hospitalId.name}

Doctor:
${appointment.doctorId.name}

Date:
${appointment.appointmentDate}

Time:
${appointment.appointmentTime}

Thank you for choosing HealthCare+.`
      );

      console.log("APPROVAL EMAIL SENT");
    }

    if (req.body.status === "Rejected") {

      console.log("REJECTED → Sending email");

      await sendEmail(
        appointment.patientId.email,
        "Appointment Rejected",
        `Hello ${appointment.patientId.name},

Unfortunately, your appointment request has been rejected.

Please login and book another appointment.

Regards,
HealthCare+`
      );

      console.log("REJECTION EMAIL SENT");
    }

    res.json(appointment);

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

  await Appointment.findByIdAndUpdate(

    req.params.appointmentId,

    {
      prescriptionAdded: true
    }

  );

  res.json({
    message:
    "Prescription Updated"
  });

});

export default router;