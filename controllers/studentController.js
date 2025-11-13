const Student = require("../models/Student");

// Show students with optional search & minMarks filter
exports.getAllStudents = async (req, res) => {
  try {
    const { q, department, minMarks } = req.query;
    const filter = {};

    if (q) {
      // case-insensitive name or roll_no search
      const regex = new RegExp(q, "i");
      filter.$or = [{ name: regex }, { department: regex }];
      // if q is number-like, also check roll_no
      if (!Number.isNaN(Number(q))) {
        filter.$or.push({ roll_no: Number(q) });
      }
    }

    if (department) {
      filter.department = department;
    }

    if (minMarks) {
      filter.marks = { $gte: Number(minMarks) };
    }

    const students = await Student.find(filter).sort({ roll_no: 1 });
    res.render("students", {
      students,
      query: { q: q || "", department: department || "", minMarks: minMarks || "" }
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

// JSON API
exports.getStudentsAPI = async (req, res) => {
  const students = await Student.find({});
  res.json(students);
};

// Render Add Form
exports.addStudentForm = (req, res) => {
  res.render("addStudent");
};

// Handle Add POST
exports.addStudent = async (req, res) => {
  const { roll_no, name, department, age, marks } = req.body;
  try {
    await Student.create({
      roll_no,
      name,
      department,
      age,
      marks
    });
    // send a query param to show success alert in frontend if you want
    res.redirect("/students?added=1");
  } catch (error) {
    console.error(error);
    res.status(500).send("Unable to add student");
  }
};

// Render Edit Form
exports.editStudentForm = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).send("Student not found");
    res.render("editStudent", { student });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

// Handle Update POST
exports.updateStudent = async (req, res) => {
  try {
    const { roll_no, name, department, age, marks } = req.body;
    await Student.findByIdAndUpdate(req.params.id, {
      roll_no,
      name,
      department,
      age,
      marks
    }, { new: true });
    res.redirect("/students?updated=1");
  } catch (err) {
    console.error(err);
    res.status(500).send("Update failed");
  }
};

// Handle Delete POST
exports.deleteStudent = async (req, res) => {
  try {
    await Student.findByIdAndDelete(req.params.id);
    // respond with redirect param; since delete triggered via form POST we redirect
    res.redirect("/students?deleted=1");
  } catch (err) {
    console.error(err);
    res.status(500).send("Delete failed");
  }
};
