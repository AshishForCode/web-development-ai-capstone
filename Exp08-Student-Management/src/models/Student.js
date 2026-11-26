const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      maxlength: [80, "Name must be 80 characters or fewer."]
    },
    rollNo: {
      type: String,
      required: [true, "Roll number is required."],
      trim: true,
      uppercase: true,
      unique: true,
      match: [/^[A-Z0-9-]{3,20}$/, "Roll number must be 3–20 uppercase letters, digits, or hyphens."]
    },
    email: {
      type: String,
      required: [true, "Email is required."],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."]
    },
    course: {
      type: String,
      required: [true, "Course is required."],
      enum: {
        values: ["CSE", "ECE", "ME", "CE"],
        message: "Course must be CSE, ECE, ME, or CE."
      }
    },
    year: {
      type: Number,
      required: [true, "Year is required."],
      min: [1, "Year must be between 1 and 4."],
      max: [4, "Year must be between 1 and 4."],
      validate: { validator: Number.isInteger, message: "Year must be an integer." }
    },
    gpa: {
      type: Number,
      required: [true, "GPA is required."],
      min: [0, "GPA must be between 0 and 10."],
      max: [10, "GPA must be between 0 and 10."]
    }
  },
  { timestamps: true }
);

studentSchema.index({ course: 1, gpa: -1 });

module.exports = mongoose.model("Student", studentSchema);
