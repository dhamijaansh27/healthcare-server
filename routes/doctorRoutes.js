import express from "express";
import Doctor from "../model/Doctor.js";
import Appointment from "../model/Appointment.js";
import { buildDoctorSlots } from "../utils/slots.js";

const router = express.Router();

// Get all doctors
router.get("/", async (req, res) => {
  try {
    const doctors = await Doctor.find()
    .populate("hospitalId");

    res.status(200).json(doctors);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

router.post(
  "/create",
  async (req, res) => {

    try {

      const doctor =
      await Doctor.create({

        name:
        req.body.name,

        specialization:
        req.body.specialization,

        experience:
        req.body.experience,

        image:
        req.body.image,

        hospitalId:
        req.body.hospitalId,

        availableStartTime: req.body.availableStartTime || "09:00",
        availableEndTime: req.body.availableEndTime || "17:00",
        breakStartTime: req.body.breakStartTime || "",
        breakEndTime: req.body.breakEndTime || "",
        slotDuration: Number(req.body.slotDuration) || 30,
        unavailableSlots: Array.isArray(req.body.unavailableSlots)
          ? req.body.unavailableSlots
          : []

      });

      res.status(201).json({

        message:
        "Doctor Added",

        doctor

      });

    } catch (error) {

      res.status(500).json({

        message:
        error.message

      });

    }

});

router.get("/hospital/:hospitalId", async (req, res) => {

  try {

    const filter = { hospitalId: req.params.hospitalId };
    if (req.query.includeUnavailable !== "true") {
      filter.isAvailable = true;
    }

    const doctors = await Doctor.find(filter);

    res.json(doctors);

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});

// Get available/booked time slots for a doctor on a given date
router.get("/:doctorId/slots", async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        message: "Date query parameter is required (YYYY-MM-DD)"
      });
    }

    const doctor = await Doctor.findById(req.params.doctorId);

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found"
      });
    }

    const existingAppointments = await Appointment.find({
      doctorId: doctor._id,
      appointmentDate: date,
      status: { $ne: "Rejected" }
    }).select("appointmentTime");

    const bookedTimesSet = new Set(
      existingAppointments.map((appt) => appt.appointmentTime)
    );

    const slots = buildDoctorSlots(doctor, bookedTimesSet);

    res.json({
      doctor: {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        isAvailable: doctor.isAvailable,
        availableStartTime: doctor.availableStartTime || "09:00",
        availableEndTime: doctor.availableEndTime || "17:00",
        breakStartTime: doctor.breakStartTime || "",
        breakEndTime: doctor.breakEndTime || "",
        slotDuration: doctor.slotDuration || 30
      },
      isDoctorAvailable: doctor.isAvailable,
      slots
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// Update doctor availability & schedule
router.put("/:id/schedule", async (req, res) => {
  try {
    const updates = {};

    if (typeof req.body.isAvailable === "boolean") {
      updates.isAvailable = req.body.isAvailable;
    }
    if (typeof req.body.availableStartTime === "string") {
      updates.availableStartTime = req.body.availableStartTime;
    }
    if (typeof req.body.availableEndTime === "string") {
      updates.availableEndTime = req.body.availableEndTime;
    }
    if (typeof req.body.breakStartTime === "string") {
      updates.breakStartTime = req.body.breakStartTime;
    }
    if (typeof req.body.breakEndTime === "string") {
      updates.breakEndTime = req.body.breakEndTime;
    }
    if (req.body.slotDuration !== undefined) {
      updates.slotDuration = Number(req.body.slotDuration) || 30;
    }
    if (Array.isArray(req.body.unavailableSlots)) {
      updates.unavailableSlots = req.body.unavailableSlots;
    }

    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found"
      });
    }

    res.json({
      message: "Doctor schedule updated",
      doctor
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

export default router;