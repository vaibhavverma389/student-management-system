require("dotenv").config();
const express = require("express");
const app = express();
const connectDB = require("./config/db");
const studentRoutes = require("./routes/studentRoutes");

connectDB();

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true })); // form parsing
app.use(express.json());

app.get("/", (req, res) => {
  res.redirect("/students");
});

// app.use("/students", studentRoutes);
app.use("/students", studentRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
