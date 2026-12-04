import express from "express";
import Prescription from "../model/Prescription.js";
import PDFDocument from "pdfkit";


const router = express.Router();

router.post("/create", async (req, res) => {

  try {

    const { medicines } = req.body;

    if (!Array.isArray(medicines) || medicines.length === 0) {
      return res.status(400).json({
        message: "At least one medicine is required"
      });
    }

    const validMedicines = medicines.every(
      (med) =>
        med &&
        typeof med.medicineName === "string" &&
        med.medicineName.trim() &&
        typeof med.dosage === "string" &&
        med.dosage.trim() &&
        typeof med.duration === "string" &&
        med.duration.trim()
    );

    if (!validMedicines) {
      return res.status(400).json({
        message: "Each medicine must include medicineName, dosage, and duration"
      });
    }

    const prescription = new Prescription(req.body);

    await prescription.save();

    res.status(201).json({
      message: "Prescription Created",
      prescription
    });

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});

router.get("/patient/:patientId", async (req, res) => {

  try {

    const prescriptions =
      await Prescription.find({
        patientId: req.params.patientId
      })
      .populate("doctorId")
      .populate("hospitalId");

    res.json(prescriptions);

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});

router.get(
  "/download/:id",
  async (req, res) => {

    try {

      const prescription =
      await Prescription.findById(
        req.params.id
      )
      .populate("patientId")
      .populate("doctorId")
      .populate("hospitalId");

      if (!prescription) {

        return res.status(404).json({
          message: "Prescription not found"
        });

      }

      const doc = new PDFDocument({
        margin: 50
      });

      res.setHeader(
        "Content-Type",
        "application/pdf"
      );

      res.setHeader(
        "Content-Disposition",
        `attachment; filename=Prescription-${prescription._id}.pdf`
      );

      doc.pipe(res);

      // ==================================
      // HOSPITAL HEADER
      // ==================================

      doc
        .rect(40, 30, 520, 90)
        .stroke();

      doc
        .fontSize(24)
        .text(
          prescription.hospitalId?.name || "Hospital",
          40,
          45,
          {
            align: "center"
          }
        );

      doc
        .fontSize(12)
        .text(
          `${prescription.hospitalId?.location || ""}, ${prescription.hospitalId?.city || ""}, ${prescription.hospitalId?.state || ""}`,
          {
            align: "center"
          }
        );

      doc
        .text(
          `Contact : ${prescription.hospitalId?.contact || "N/A"}`,
          {
            align: "center"
          }
        );

      doc.moveDown(3);

      // ==================================
      // TITLE
      // ==================================

      doc
        .fontSize(18)
        .text(
          "MEDICAL PRESCRIPTION",
          {
            align: "center",
            underline: true
          }
        );

      doc.moveDown(1);

      // ==================================
      // PRESCRIPTION INFO
      // ==================================

      doc.fontSize(12);

      doc.text(
        `Prescription ID : ${prescription._id}`
      );

      doc.text(
        `Date : ${new Date(
          prescription.createdAt
        ).toLocaleDateString()}`
      );

      doc.moveDown();

      // ==================================
      // PATIENT DETAILS
      // ==================================

      doc
        .fontSize(14)
        .text(
          "PATIENT DETAILS",
          {
            underline: true
          }
        );

      doc.moveDown(0.5);

      doc
        .fontSize(12)
        .text(
          `Name : ${prescription.patientId?.name || "N/A"}`
        );

      doc.text(
        `Age : ${prescription.patientId?.age ?? "N/A"}`
      );

      doc.text(
        `Gender : ${prescription.patientId?.gender || "N/A"}`
      );

      doc.text(
        `Phone : ${prescription.patientId?.phone || "N/A"}`
      );

      doc.moveDown();

      // ==================================
      // DOCTOR DETAILS
      // ==================================

      doc
        .fontSize(14)
        .text(
          "DOCTOR DETAILS",
          {
            underline: true
          }
        );

      doc.moveDown(0.5);

      doc
        .fontSize(12)
        .text(
          `Doctor : ${prescription.doctorId?.name || "N/A"}`
        );

      doc.text(
        `Specialization : ${prescription.doctorId?.specialization || "N/A"}`
      );

      doc.moveDown();

      // ==================================
      // MEDICINES TABLE
      // ==================================

      doc
        .fontSize(14)
        .text(
          "MEDICATIONS",
          {
            underline: true
          }
        );

      doc.moveDown();

      const drawMedicineHeader = (topY) => {
        doc.rect(
          50,
          topY,
          500,
          25
        ).stroke();

        doc.text(
          "Medicine",
          60,
          topY + 7
        );

        doc.text(
          "Dosage",
          260,
          topY + 7
        );

        doc.text(
          "Duration",
          410,
          topY + 7
        );
      };

      const tableTop = doc.y;

      drawMedicineHeader(tableTop);

      let y = tableTop + 25;

      prescription.medicines.forEach(
        (medicine) => {

          if (y + 25 > doc.page.height - 80) {
            doc.addPage();
            const newTop = doc.y;
            drawMedicineHeader(newTop);
            y = newTop + 25;
          }

          doc.rect(
            50,
            y,
            500,
            25
          ).stroke();

          doc.text(
            medicine.medicineName || "",
            60,
            y + 7,
            { width: 190, ellipsis: true }
          );

          doc.text(
            medicine.dosage || "",
            260,
            y + 7,
            { width: 140, ellipsis: true }
          );

          doc.text(
            medicine.duration || "",
            410,
            y + 7,
            { width: 130, ellipsis: true }
          );

          y += 25;

        }
      );

      doc.y = y + 20;

      // ==================================
      // NOTES
      // ==================================
      doc.moveDown();
      doc.x = 40;
      doc
        .fontSize(14)
        .text(
          "DOCTOR NOTES",
          {
            underline: true,
            align:"left"
          }
        );

      doc.moveDown();

      doc
        .fontSize(12)
        .text(
          prescription.notes ||
          "No additional notes.",
          {
            width: 500,
            align: "left"
          }
        );

      doc.moveDown(4);

      // ==================================
      // SIGNATURE
      // ==================================

      

      doc.text(
        prescription.doctorId?.name || "Doctor",
        {
          align: "right"
        }
      );

      doc.text(
        "Authorized Doctor",
        {
          align: "right"
        }
      );

      doc.moveDown(3);

      // ==================================
      // FOOTER
      // ==================================

    
    doc
      .strokeColor("#cccccc")
      .moveTo(50, doc.y)
      .lineTo(550, doc.y)
      .stroke();

    doc.moveDown();

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("gray")
      .text(
        "Generated by HealthCare+ | Digital Prescription System",
        {
          align: "center"
        }
      );

      doc.end();

    } catch (error) {

      console.log(error);

      res.status(500).json({
        message: error.message
      });

    }

});

export default router;