const Student = require("../models/Student");

exports.getAllStudents = async (req, res) => {
  try {
    const { q, department, minMarks } = req.query;
    const filter = {};

    if (q) {
      const regex = new RegExp(q, "i");
      filter.$or = [{ name: regex }, { department: regex }];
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

exports.getStudentsAPI = async (req, res) => {
  const students = await Student.find({});
  res.json(students);
};

exports.addStudentForm = (req, res) => {
  res.render("addStudent");
};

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
    res.redirect("/students?added=1");
  } catch (error) {
    console.error(error);
    res.status(500).send("Unable to add student");
  }
};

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

exports.deleteStudent = async (req, res) => {
  try {
    await Student.findByIdAndDelete(req.params.id);
    res.redirect("/students?deleted=1");
  } catch (err) {
    console.error(err);
    res.status(500).send("Delete failed");
  }
};
