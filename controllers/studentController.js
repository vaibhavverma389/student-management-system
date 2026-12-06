const mongoose = require("mongoose");
const Student = require("../models/Student");

const ALLOWED_SORT_FIELDS = new Set([
  "roll_no",
  "name",
  "department",
  "age",
  "marks",
  "createdAt"
]);

const DEFAULT_DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Electronics & Communication",
  "Mechanical Engineering",
  "Civil Engineering",
  "Artificial Intelligence & Data Science"
];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function asString(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return String(value[0] || "");
  return "";
}

function parseOptionalNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return undefined;
  }
  return Number(value);
}

function buildFilter(query) {
  const q = asString(query.q);
  const department = asString(query.department);
  const minMarks = asString(query.minMarks);
  const maxMarks = asString(query.maxMarks);
  const status = asString(query.status);
  const filter = {};
  const andConditions = [];

  if (q.trim()) {
    const trimmed = q.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const orConditions = [{ name: regex }, { department: regex }, { email: regex }];
    const numericQuery = Number(trimmed);
    if (!Number.isNaN(numericQuery)) {
      orConditions.push({ roll_no: numericQuery });
    }
    andConditions.push({ $or: orConditions });
  }

  if (department.trim()) {
    filter.department = new RegExp(`^${escapeRegex(department.trim())}$`, "i");
  }

  const marksFilter = {};
  if (minMarks.trim() !== "" && !Number.isNaN(Number(minMarks))) {
    marksFilter.$gte = Number(minMarks);
  }
  if (maxMarks.trim() !== "" && !Number.isNaN(Number(maxMarks))) {
    marksFilter.$lte = Number(maxMarks);
  }
  if (Object.keys(marksFilter).length > 0) {
    filter.marks = marksFilter;
  }

  if (status && ["Active", "Inactive", "Graduated"].includes(status)) {
    if (status === "Active") {
      andConditions.push({
        $or: [{ status: "Active" }, { status: { $exists: false } }]
      });
    } else {
      filter.status = status;
    }
  }

  if (andConditions.length > 0) {
    filter.$and = andConditions;
  }

  return filter;
}

function buildSort(sortBy, order) {
  const field = ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : "roll_no";
  const direction = order === "desc" ? -1 : 1;
  return { [field]: direction, roll_no: 1 };
}

async function getDepartmentSuggestions() {
  const existing = await Student.distinct("department");
  const merged = new Set([...DEFAULT_DEPARTMENTS, ...existing.filter(Boolean)]);
  return Array.from(merged).sort((a, b) => a.localeCompare(b));
}

async function getDashboardAnalytics() {
  const [summaryAgg, departmentAgg, topStudent] = await Promise.all([
    Student.aggregate([
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          avgMarks: { $avg: "$marks" },
          highestMarks: { $max: "$marks" },
          passCount: {
            $sum: { $cond: [{ $gte: ["$marks", Student.PASS_MARKS] }, 1, 0] }
          }
        }
      }
    ]),
    Student.aggregate([
      {
        $group: {
          _id: "$department",
          count: { $sum: 1 },
          avgMarks: { $avg: "$marks" },
          passCount: {
            $sum: { $cond: [{ $gte: ["$marks", Student.PASS_MARKS] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1, avgMarks: -1 } }
    ]),
    Student.findOne().sort({ marks: -1, roll_no: 1 }).lean()
  ]);

  const summary = summaryAgg[0] || {
    totalStudents: 0,
    avgMarks: 0,
    highestMarks: 0,
    passCount: 0
  };

  const passRate =
    summary.totalStudents > 0
      ? Math.round((summary.passCount / summary.totalStudents) * 100)
      : 0;

  return {
    totalStudents: summary.totalStudents,
    avgMarks: summary.totalStudents > 0 ? Number(summary.avgMarks.toFixed(1)) : 0,
    passRate,
    topStudent: topStudent
      ? { name: topStudent.name, marks: topStudent.marks, roll_no: topStudent.roll_no }
      : null,
    departments: departmentAgg.map((dept) => ({
      name: dept._id || "Unassigned",
      count: dept.count,
      avgMarks: Number(dept.avgMarks.toFixed(1)),
      passRate: Math.round((dept.passCount / dept.count) * 100)
    }))
  };
}

function extractStudentPayload(body) {
  return {
    roll_no: parseOptionalNumber(body.roll_no),
    name: body.name ? String(body.name).trim() : "",
    department: body.department ? String(body.department).trim() : "",
    age: parseOptionalNumber(body.age),
    marks: parseOptionalNumber(body.marks),
    email: body.email ? String(body.email).trim().toLowerCase() : "",
    phone: body.phone ? String(body.phone).trim() : "",
    status: ["Active", "Inactive", "Graduated"].includes(body.status)
      ? body.status
      : "Active"
  };
}

function formatStudentError(err) {
  if (err && err.code === 11000) {
    return "A student with this Roll Number already exists.";
  }
  if (err && err.name === "ValidationError") {
    return Object.values(err.errors)
      .map((e) => e.message)
      .join(" ");
  }
  return "Unable to save student record. Please check your inputs.";
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

exports.getAllStudents = async (req, res) => {
  try {
    const filter = buildFilter(req.query);
    const sortBy = ALLOWED_SORT_FIELDS.has(req.query.sortBy)
      ? req.query.sortBy
      : "roll_no";
    const order = req.query.order === "desc" ? "desc" : "asc";
    const sort = buildSort(sortBy, order);

    const limit = Math.min(50, Math.max(5, parseInt(req.query.limit, 10) || 10));
    const requestedPage = Math.max(1, parseInt(req.query.page, 10) || 1);

    const [filteredCount, distinctDepartments, analytics] = await Promise.all([
      Student.countDocuments(filter),
      Student.distinct("department"),
      getDashboardAnalytics()
    ]);

    const totalPages = Math.max(1, Math.ceil(filteredCount / limit));
    const currentPage = Math.min(requestedPage, totalPages);
    const skip = (currentPage - 1) * limit;

    const rawStudents = await Student.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();

    const students = rawStudents.map((s) => ({
      ...s,
      status: s.status || "Active",
      gradeInfo: Student.getGradeInfo(s.marks)
    }));

    const departments = distinctDepartments
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    res.render("students", {
      students,
      departments,
      analytics,
      pagination: {
        currentPage,
        totalPages,
        limit,
        filteredCount
      },
      query: {
        q: asString(req.query.q),
        department: asString(req.query.department),
        minMarks: asString(req.query.minMarks),
        maxMarks: asString(req.query.maxMarks),
        status: asString(req.query.status),
        sortBy,
        order,
        limit
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

exports.getStudentsAPI = async (req, res) => {
  try {
    const filter = buildFilter(req.query);
    const sort = buildSort(req.query.sortBy, req.query.order);
    const students = await Student.find(filter).sort(sort).lean();
    res.json(students);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server Error" });
  }
};

exports.exportStudentsCSV = async (req, res) => {
  try {
    const filter = buildFilter(req.query);
    const sort = buildSort(req.query.sortBy, req.query.order);
    const students = await Student.find(filter).sort(sort).lean();

    const headers = [
      "Roll No",
      "Name",
      "Department",
      "Age",
      "Marks",
      "Grade",
      "Status",
      "Email",
      "Phone"
    ];

    const rows = students.map((s) => {
      const grade = Student.getGradeInfo(s.marks).grade;
      return [
        s.roll_no,
        s.name,
        s.department,
        s.age,
        s.marks,
        grade,
        s.status || "Active",
        s.email || "",
        s.phone || ""
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="students-export.csv"'
    );
    res.send(csvContent);
  } catch (err) {
    console.error(err);
    res.status(500).send("Unable to export CSV");
  }
};

exports.addStudentForm = async (req, res) => {
  try {
    const departments = await getDepartmentSuggestions();
    res.render("addStudent", {
      errorMessage: null,
      formData: {},
      departments
    });
  } catch (err) {
    console.error(err);
    res.render("addStudent", {
      errorMessage: null,
      formData: {},
      departments: DEFAULT_DEPARTMENTS
    });
  }
};

exports.addStudent = async (req, res) => {
  const payload = extractStudentPayload(req.body);
  try {
    if (payload.roll_no !== undefined && !Number.isNaN(payload.roll_no)) {
      const duplicate = await Student.findOne({ roll_no: payload.roll_no }).lean();
      if (duplicate) {
        const departments = await getDepartmentSuggestions();
        return res.status(400).render("addStudent", {
          errorMessage: `Roll Number ${payload.roll_no} is already assigned to ${duplicate.name}.`,
          formData: payload,
          departments
        });
      }
    }

    await Student.create(payload);
    res.redirect("/students?added=1");
  } catch (error) {
    console.error(error);
    const departments = await getDepartmentSuggestions().catch(() => DEFAULT_DEPARTMENTS);
    res.status(400).render("addStudent", {
      errorMessage: formatStudentError(error),
      formData: payload,
      departments
    });
  }
};

exports.editStudentForm = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).send("Student not found");
    }
    const [student, departments] = await Promise.all([
      Student.findById(req.params.id).lean(),
      getDepartmentSuggestions()
    ]);
    if (!student) return res.status(404).send("Student not found");
    res.render("editStudent", {
      student: { ...student, status: student.status || "Active" },
      errorMessage: null,
      departments
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

exports.updateStudent = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).send("Student not found");
  }
  const payload = extractStudentPayload(req.body);
  try {
    if (payload.roll_no !== undefined && !Number.isNaN(payload.roll_no)) {
      const duplicate = await Student.findOne({
        roll_no: payload.roll_no,
        _id: { $ne: req.params.id }
      }).lean();

      if (duplicate) {
        const departments = await getDepartmentSuggestions();
        return res.status(400).render("editStudent", {
          student: { _id: req.params.id, ...payload },
          errorMessage: `Roll Number ${payload.roll_no} is already assigned to ${duplicate.name}.`,
          departments
        });
      }
    }

    const updated = await Student.findByIdAndUpdate(req.params.id, payload, {
      returnDocument: "after",
      runValidators: true
    });
    if (!updated) return res.status(404).send("Student not found");

    res.redirect("/students?updated=1");
  } catch (err) {
    console.error(err);
    const departments = await getDepartmentSuggestions().catch(() => DEFAULT_DEPARTMENTS);
    res.status(400).render("editStudent", {
      student: { _id: req.params.id, ...payload },
      errorMessage: formatStudentError(err),
      departments
    });
  }
};

exports.deleteStudent = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).send("Student not found");
    }
    await Student.findByIdAndDelete(req.params.id);
    res.redirect("/students?deleted=1");
  } catch (err) {
    console.error(err);
    res.status(500).send("Delete failed");
  }
};

exports.bulkDeleteStudents = async (req, res) => {
  try {
    let rawIds = req.body.ids;
    if (typeof rawIds === "string") {
      rawIds = rawIds.split(",").map((id) => id.trim());
    }
    if (!Array.isArray(rawIds)) {
      return res.redirect("/students");
    }

    const validIds = rawIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      return res.redirect("/students");
    }

    const result = await Student.deleteMany({ _id: { $in: validIds } });
    res.redirect(`/students?bulkDeleted=${result.deletedCount}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Bulk delete failed");
  }
};
