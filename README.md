# Student Management System

A modern, full-stack **Student Management System** built with Node.js, Express, MongoDB (Mongoose), and EJS. Designed with a dark glassmorphic dashboard to manage student records, compute grades automatically, filter and paginate results, and export reports.

---

## Features

- **Analytics Dashboard**: Live KPI cards for Total Students, Average Marks, Pass Rate, Top Performer, and Department Performance breakdown.
- **Add & Edit Students**: Server-side and client-side validation, duplicate Roll Number detection, live grade preview, department suggestions, optional contact info (`email`, `phone`), and enrollment `status` (`Active`, `Inactive`, `Graduated`).
- **Search, Filter, Sort & Pagination**:
  - Search across Name, Roll No, Department, and Email
  - Filter by Department, Status, and Marks range (Min / Max)
  - Sort by Roll No, Name, Marks, Age, Department, or Created Date (`asc` / `desc`)
  - Paginated table view preserving active filters
- **Student Profile Modal & Bulk Actions**:
  - Click any student name or eye icon to inspect full details in a modal
  - Multi-select checkboxes with bulk delete confirmation
- **CSV Export & JSON API**:
  - Export currently filtered/sorted students to CSV (`/students/export`)
  - Queryable JSON API endpoint (`/students/api`)

---

## Tech Stack

- **Backend**: Node.js, Express 5
- **Database**: MongoDB with Mongoose
- **Templating**: EJS with shared partials
- **Frontend**: Bootstrap 5, Bootstrap Icons, SweetAlert2, Custom CSS

---

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/vaibhavverma389/mongodb-student-app.git
   cd mongodb-student-app
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure `.env` with your MongoDB connection string:
   ```env
   MONGO_URI=your_mongodb_connection_string
   PORT=3000
   ```
4. Start the server:
   ```bash
   node app.js
   ```

---

## Author

**Vaibhav Verma**  
B.Tech – Computer Science & Engineering
