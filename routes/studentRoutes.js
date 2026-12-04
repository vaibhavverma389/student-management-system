const express = require("express");
const router = express.Router();
const {
  getAllStudents,
  getStudentsAPI,
  exportStudentsCSV,
  addStudentForm,
  addStudent,
  editStudentForm,
  updateStudent,
  deleteStudent,
  bulkDeleteStudents
} = require("../controllers/studentController");

router.get("/", getAllStudents);

router.get("/add", addStudentForm);
router.post("/add", addStudent);

router.get("/edit/:id", editStudentForm);
router.post("/edit/:id", updateStudent);

router.post("/delete/:id", deleteStudent);
router.post("/bulk-delete", bulkDeleteStudents);

router.get("/export", exportStudentsCSV);
router.get("/api", getStudentsAPI);

module.exports = router;
