const express = require("express");
const router = express.Router();
const {
  getAllStudents,
  getStudentsAPI,
  addStudentForm,
  addStudent,
  editStudentForm,
  updateStudent,
  deleteStudent
} = require("../controllers/studentController");

router.get("/", getAllStudents);

router.get("/add", addStudentForm);
router.post("/add", addStudent);

router.get("/edit/:id", editStudentForm);
router.post("/edit/:id", updateStudent);

router.post("/delete/:id", deleteStudent);

router.get("/api", getStudentsAPI);

module.exports = router;
