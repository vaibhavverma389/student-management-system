const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
    roll_no: {
        type: Number,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    department: {
        type: String,
        required: true
    },
    age: {
        type: Number,
        required: true
    },
    marks: {
        type: Number,
        required: true
    }
});

module.exports = mongoose.model("Student", studentSchema);
