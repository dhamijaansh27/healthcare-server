import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  specialization: {
    type: String,
    required: true
  },
  experience: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  hospitalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: true
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  availableStartTime: {
    type: String,
    default: "09:00"
  },
  availableEndTime: {
    type: String,
    default: "17:00"
  },
  breakStartTime: {
    type: String,
    default: ""
  },
  breakEndTime: {
    type: String,
    default: ""
  },
  slotDuration: {
    type: Number,
    default: 30
  },
  unavailableSlots: {
    type: [String],
    default: []
  }
});

export default mongoose.model("Doctor", doctorSchema);