const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const DB_FILE = path.join(__dirname, 'college-data.json');

const secret =
  process.env.JWT_SECRET || 'change-this-secret-before-deployment';

let db = {
  users: [],
  students: [],
  faculty: [],
  attendance: []
};

if (fs.existsSync(DB_FILE)) {
  db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function saveDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function nextId(items) {
  return items.length
    ? Math.max(...items.map(item => item.id)) + 1
    : 1;
}

// Default admin account
if (db.users.length === 0) {
  db.users.push({
    id: 1,
    name: 'System Administrator',
    email: 'admin@college.edu',
    password: bcrypt.hashSync('admin123', 10),
    role: 'Super Admin'
  });
  saveDB();
}

// Authentication
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');

  try {
    req.user = jwt.verify(token, secret);
    next();
  } catch {
    return res.status(401).json({
      message: 'Please sign in again'
    });
  }
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Smart College Management System'
  });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  const user = db.users.find(item => item.email === email);

  if (!user || !bcrypt.compareSync(password || '', user.password)) {
    return res.status(401).json({
      message: 'Invalid email or password'
    });
  }

  const token = jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role
    },
    secret,
    { expiresIn: '12h' }
  );

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// Dashboard
app.get('/api/dashboard', auth, (req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  res.json({
    students: db.students.length,
    faculty: db.faculty.length,
    attendance: db.attendance.filter(
      item => item.date === today
    ).length,
    modules: 5
  });
});

// Student and Faculty APIs
const modules = {
  students: ['name', 'email', 'department', 'year'],
  faculty: ['name', 'email', 'department', 'designation']
};

for (const [table, fields] of Object.entries(modules)) {
  app.get(`/api/${table}`, auth, (req, res) => {
    res.json([...db[table]].reverse());
  });

  app.post(`/api/${table}`, auth, (req, res) => {
    const values = {};

    fields.forEach(field => {
      values[field] = req.body[field] ?? '';
    });

    if (!String(values.name).trim()) {
      return res.status(400).json({
        message: 'Name is required'
      });
    }

    const item = {
      id: nextId(db[table]),
      ...values
    };

    db[table].push(item);
    saveDB();

    res.status(201).json(item);
  });

  app.put(`/api/${table}/:id`, auth, (req, res) => {
    const item = db[table].find(
      record => record.id === Number(req.params.id)
    );

    if (!item) {
      return res.status(404).json({
        message: 'Record not found'
      });
    }

    fields.forEach(field => {
      item[field] = req.body[field] ?? '';
    });

    saveDB();

    res.json({
      message: 'Updated',
      item
    });
  });

  app.delete(`/api/${table}/:id`, auth, (req, res) => {
    const id = Number(req.params.id);
    const exists = db[table].some(item => item.id === id);

    if (!exists) {
      return res.status(404).json({
        message: 'Record not found'
      });
    }

    db[table] = db[table].filter(item => item.id !== id);

    if (table === 'students') {
      db.attendance = db.attendance.filter(
        item => item.student_id !== id
      );
    }

    saveDB();

    res.json({
      message: 'Deleted'
    });
  });
}

// Attendance
app.get('/api/attendance', auth, (req, res) => {
  const records = db.attendance.map(item => {
    const student = db.students.find(
      student => student.id === item.student_id
    );

    return {
      ...item,
      name: student ? student.name : '',
      department: student ? student.department : ''
    };
  });

  res.json(records.reverse());
});

app.post('/api/attendance', auth, (req, res) => {
  const { student_id, date, status } = req.body;

  const student = db.students.find(
    item => item.id === Number(student_id)
  );

  if (
    !student ||
    !date ||
    !['Present', 'Absent'].includes(status)
  ) {
    return res.status(400).json({
      message: 'Student, date and valid status are required'
    });
  }

  const item = {
    id: nextId(db.attendance),
    student_id: Number(student_id),
    date,
    status
  };

  db.attendance.push(item);
  saveDB();

  res.status(201).json({
    id: item.id,
    message: 'Attendance saved'
  });
});

app.delete('/api/attendance/:id', auth, (req, res) => {
  const id = Number(req.params.id);
  const exists = db.attendance.some(item => item.id === id);

  if (!exists) {
    return res.status(404).json({
      message: 'Attendance record not found'
    });
  }

  db.attendance = db.attendance.filter(
    item => item.id !== id
  );

  saveDB();

  res.json({
    message: 'Deleted'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Smart College API running on port ${PORT}`);
});