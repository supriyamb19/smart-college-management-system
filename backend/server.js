
const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const db = new Database("college.db");
const SECRET = "smart-college-secret-key";

app.use(cors());
app.use(express.json());

// DATABASE
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'student', 'faculty'))
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('Present', 'Absent')),
    date TEXT NOT NULL,
    UNIQUE(user_id, date),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// CREATE DEFAULT ADMIN
const adminExists = db.prepare(
  "SELECT id FROM users WHERE email = ?"
).get("admin@smartcollege.com");

if (!adminExists) {
  const password = bcrypt.hashSync("Admin@123", 10);

  db.prepare(`
    INSERT INTO users (name, email, password, role)
    VALUES (?, ?, ?, ?)
  `).run(
    "Administrator",
    "admin@smartcollege.com",
    password,
    "admin"
  );
}

// AUTHENTICATION
function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Login required" });
  }

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}

// ADMIN CHECK
function adminOnly(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access only" });
  }
  next();
}

// HOME
app.get("/", (req, res) => {
  res.send("Smart College Management System API is running!");
});

// SIGNUP
app.post("/api/signup", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (!["student", "faculty"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = db.prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, ?)
    `).run(name, email, hashedPassword, role);

    res.status(201).json({
      message: "Account created successfully",
      userId: result.lastInsertRowid
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    console.error(error);
    res.status(500).json({ message: "Signup failed" });
  }
});

// LOGIN
app.post("/api/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const user = db.prepare(
      "SELECT * FROM users WHERE email = ? AND role = ?"
    ).get(email, role);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email, password or role"
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        role: user.role
      },
      SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed" });
  }
});

// MY ATTENDANCE
app.get("/api/attendance", authenticate, (req, res) => {
  const records = db.prepare(`
    SELECT id, status, date
    FROM attendance
    WHERE user_id = ?
    ORDER BY date DESC
  `).all(req.user.id);

  res.json(records);
});

// MARK ATTENDANCE
app.post("/api/attendance", authenticate, (req, res) => {
  if (!["student", "faculty"].includes(req.user.role)) {
    return res.status(403).json({
      message: "Only students and faculty can mark attendance"
    });
  }

  const { status } = req.body;

  if (!["Present", "Absent"].includes(status)) {
    return res.status(400).json({
      message: "Choose Present or Absent"
    });
  }

  const date = new Date().toISOString().slice(0, 10);

  try {
    db.prepare(`
      INSERT INTO attendance (user_id, status, date)
      VALUES (?, ?, ?)
    `).run(req.user.id, status, date);

    res.status(201).json({
      message: "Attendance marked successfully",
      status,
      date
    });
  } catch {
    res.status(409).json({
      message: "Attendance already marked today"
    });
  }
});

// ADMIN - ALL ATTENDANCE
app.get(
  "/api/admin/attendance",
  authenticate,
  adminOnly,
  (req, res) => {
    const records = db.prepare(`
      SELECT attendance.id, users.name, users.email, users.role,
             attendance.status, attendance.date
      FROM attendance
      JOIN users ON users.id = attendance.user_id
      ORDER BY attendance.date DESC
    `).all();

    res.json(records);
  }
);

// ADMIN - DELETE ATTENDANCE
app.delete(
  "/api/admin/attendance/:id",
  authenticate,
  adminOnly,
  (req, res) => {
    const result = db.prepare(
      "DELETE FROM attendance WHERE id = ?"
    ).run(req.params.id);

    if (!result.changes) {
      return res.status(404).json({
        message: "Attendance record not found"
      });
    }

    res.json({
      message: "Attendance deleted successfully"
    });
  }
);

// ADMIN - ALL STUDENTS AND FACULTY
app.get(
  "/api/admin/users",
  authenticate,
  adminOnly,
  (req, res) => {
    const users = db.prepare(`
      SELECT id, name, email, role
      FROM users
      WHERE role IN ('student', 'faculty')
      ORDER BY id DESC
    `).all();

    res.json(users);
  }
);

// ADMIN - DELETE STUDENT OR FACULTY
app.delete(
  "/api/admin/users/:id",
  authenticate,
  adminOnly,
  (req, res) => {
    const user = db.prepare(
      "SELECT id, role FROM users WHERE id = ?"
    ).get(req.params.id);

    if (!user || !["student", "faculty"].includes(user.role)) {
      return res.status(404).json({
        message: "Student or faculty not found"
      });
    }

    const deleteAccount = db.transaction((id) => {
      db.prepare(
        "DELETE FROM attendance WHERE user_id = ?"
      ).run(id);

      db.prepare(
        "DELETE FROM users WHERE id = ?"
      ).run(id);
    });

    deleteAccount(user.id);

    res.json({
      message: "Account deleted successfully"
    });
  }
);

// SERVER
app.listen(5000, () => {
  console.log("Backend running on http://localhost:5000");
});
