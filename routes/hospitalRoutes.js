import express from "express";
import Hospital from "../model/Hospital.js";

const router = express.Router();

router.get("/", async(req,res) => {
  try {
    const hospitals = await Hospital.find();

    res.json(hospitals);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
})

router.post("/hospital-register", async (req, res) => {

  try {

    const hospital =
      await Hospital.create(req.body);

    res.status(201).json({
      message:
      "Hospital Registered Successfully",
      hospital
    });

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});

// Get hospital by id
router.get("/:id", async (req, res) => {

  try {

    const hospital = await Hospital.findById(
      req.params.id
    );

    if (!hospital) {
      return res.status(404).json({
        message: "Hospital not found"
      });
    }

    res.json(hospital);

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});


// Hospital Login
router.post("/login", async (req, res) => {

  try {

    const { email, password } = req.body;

    const hospital = await Hospital.findOne({
      email
    });

    if (!hospital) {
      return res.status(400).json({
        message: "Hospital not found"
      });
    }

    if (hospital.password !== password) {
      return res.status(400).json({
        message: "Invalid password"
      });
    }

    res.json({
      message: "Login Successful",
      hospital
    });

  } catch (error) {

    res.status(500).json({
      message: error.message
    });

  }

});

export default router;