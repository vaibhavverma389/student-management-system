const mongoose = require("mongoose");

const GRADE_THRESHOLDS = [
  { min: 90, grade: "A+", badge: "success", label: "Outstanding" },
  { min: 80, grade: "A", badge: "primary", label: "Excellent" },
  { min: 70, grade: "B+", badge: "info", label: "Very Good" },
  { min: 60, grade: "B", badge: "info", label: "Good" },
  { min: 50, grade: "C", badge: "warning", label: "Average" },
  { min: 40, grade: "D", badge: "secondary", label: "Pass" },
  { min: 0, grade: "F", badge: "danger", label: "Fail" }
];

function getGradeInfo(marks) {
  const numericMarks = Number(marks);
  if (Number.isNaN(numericMarks)) {
    return GRADE_THRESHOLDS[GRADE_THRESHOLDS.length - 1];
  }
  return (
    GRADE_THRESHOLDS.find((entry) => numericMarks >= entry.min) ||
    GRADE_THRESHOLDS[GRADE_THRESHOLDS.length - 1]
  );
}

const studentSchema = new mongoose.Schema(
  {
    roll_no: {
      type: Number,
      required: [true, "Roll number is required"],
      unique: true,
      min: [1, "Roll number must be at least 1"]
    },
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"]
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
      maxlength: [60, "Department cannot exceed 60 characters"]
    },
    age: {
      type: Number,
      required: [true, "Age is required"],
      min: [5, "Age must be between 5 and 100"],
      max: [100, "Age must be between 5 and 100"]
    },
    marks: {
      type: Number,
      required: [true, "Marks are required"],
      min: [0, "Marks must be between 0 and 100"],
      max: [100, "Marks must be between 0 and 100"]
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: "Please enter a valid email address"
      }
    },
    phone: {
      type: String,
      trim: true,
      default: "",
      maxlength: [20, "Phone number cannot exceed 20 characters"]
    },
    status: {
      type: String,
      enum: ["Active", "Inactive", "Graduated"],
      default: "Active"
    }
  },
  {
    timestamps: true
  }
);

studentSchema.virtual("gradeInfo").get(function () {
  return getGradeInfo(this.marks);
});

studentSchema.statics.getGradeInfo = getGradeInfo;
studentSchema.statics.PASS_MARKS = 40;

module.exports = mongoose.model("Student", studentSchema);
