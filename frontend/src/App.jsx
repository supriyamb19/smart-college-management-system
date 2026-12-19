
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000";

function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
  });

  const [attendance, setAttendance] = useState([]);
  const [allAttendance, setAllAttendance] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  async function submitForm(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const endpoint = page === "signup" ? "/api/signup" : "/api/login";

      const response = await fetch(API + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      if (page === "signup") {
        setMessage("Account created! Please login.");
        setPage("login");
        setForm({ ...form, name: "" });
      } else {
        setToken(data.token);
        setUser(data.user);
        setMessage("Login successful!");
      }
    } catch (error) {
      setMessage(error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user && token) {
      loadAttendance();
      if (user.role === "admin") {
        loadUsers();
      }
    }
  }, [user, token]);

  async function loadAttendance() {
    try {
      const endpoint =
        user.role === "admin"
          ? "/api/admin/attendance"
          : "/api/attendance";

      const response = await fetch(API + endpoint, { headers });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      if (user.role === "admin") {
        setAllAttendance(data);
      } else {
        setAttendance(data);
      }
    } catch (error) {
      setMessage(error.message || "Could not load attendance");
    }
  }

  async function loadUsers() {
    try {
      const response = await fetch(API + "/api/admin/users", {
        headers,
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setUsers(data);
    } catch (error) {
      setMessage(error.message || "Could not load users");
    }
  }

  async function markAttendance(status) {
    setMessage("");

    try {
      const response = await fetch(API + "/api/attendance", {
        method: "POST",
        headers,
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setMessage(data.message);
      loadAttendance();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteAttendance(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this attendance record?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        API + "/api/admin/attendance/" + id,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setMessage("Attendance deleted successfully!");
      loadAttendance();
    } catch (error) {
      setMessage(error.message || "Attendance deletion failed");
    }
  }

  async function deleteUser(id, name) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${name}'s account and attendance records?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        API + "/api/admin/users/" + id,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message);

      setMessage("Account deleted successfully!");

      loadUsers();
      loadAttendance();
    } catch (error) {
      setMessage(error.message || "Account deletion failed");
    }
  }

  function logout() {
    setUser(null);
    setToken("");
    setAttendance([]);
    setAllAttendance([]);
    setUsers([]);
    setPage("login");
    setMessage("You have logged out.");
    setForm({
      name: "",
      email: "",
      password: "",
      role: "student",
    });
  }

  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-logo">🎓</div>
          <h1>Smart Campus</h1>
          <p className="auth-subtitle">
            Smart College Management System
          </p>

          <div className="auth-tabs">
            <button
              className={page === "login" ? "selected" : ""}
              onClick={() => {
                setPage("login");
                setMessage("");
              }}
            >
              Login
            </button>

            <button
              className={page === "signup" ? "selected" : ""}
              onClick={() => {
                setPage("signup");
                setMessage("");
              }}
            >
              Sign Up
            </button>
          </div>

          <h2>
            {page === "login" ? "Welcome Back!" : "Create Account"}
          </h2>

          <p className="form-description">
            {page === "login"
              ? "Login to access your college dashboard"
              : "Register as a student or faculty member"}
          </p>

          <form onSubmit={submitForm}>
            {page === "signup" && (
              <label>
                Full Name
                <input
                  required
                  value={form.name}
                  placeholder="Enter your name"
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </label>
            )}

            <label>
              Email Address
              <input
                type="email"
                required
                value={form.email}
                placeholder="Enter your email"
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                minLength="6"
                value={form.password}
                placeholder="Minimum 6 characters"
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </label>

            <label>
              Select Role
              <select
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value })
                }
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>

                {page === "login" && (
                  <option value="admin">Admin</option>
                )}
              </select>
            </label>

            <button
              className="primary-button"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : page === "login"
                ? "Login"
                : "Create Account"}
            </button>
          </form>

          {message && <p className="message">{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>🎓 Smart Campus</h1>
          <p>College Management System</p>
        </div>

        <button className="logout-button" onClick={logout}>
          Logout
        </button>
      </header>

      <main className="dashboard-main">
        <section className="welcome-panel">
          <div>
            <h2>Welcome, {user.name}!</h2>
            <p>Your role: {user.role.toUpperCase()}</p>
          </div>
          <span>🏫</span>
        </section>

        {message && <p className="message">{message}</p>}

        {user.role !== "admin" && (
          <section className="attendance-panel">
            <h2>My Attendance</h2>
            <p>Select your attendance status for today.</p>

            <div className="attendance-buttons">
              <button onClick={() => markAttendance("Present")}>
                ✓ Present
              </button>

              <button onClick={() => markAttendance("Absent")}>
                ✕ Absent
              </button>
            </div>

            <h3>My Attendance History</h3>

            {attendance.length === 0 ? (
              <p>No attendance records yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {attendance.map((item) => (
                      <tr key={item.id}>
                        <td>{item.date}</td>
                        <td>{item.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {user.role === "admin" && (
          <>
            <section className="attendance-panel">
              <h2>All Attendance Records</h2>

              <button
                className="refresh-button"
                onClick={loadAttendance}
              >
                Refresh Records
              </button>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {allAttendance.map((item) => (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>{item.role}</td>
                        <td>{item.date}</td>
                        <td>{item.status}</td>
                        <td>
                          <button
                            className="delete-button"
                            onClick={() => deleteAttendance(item.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {allAttendance.length === 0 && (
                  <p>No attendance records available.</p>
                )}
              </div>
            </section>

            <section className="attendance-panel">
              <h2>Student & Faculty Management</h2>
              <button className="refresh-button" onClick={loadUsers}>
                Refresh Users
              </button>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((item) => (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td>{item.role}</td>
                        <td>
                          <button
                            className="delete-button"
                            onClick={() =>
                              deleteUser(item.id, item.name)
                            }
                          >
                            Delete Account
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {users.length === 0 && (
                  <p>No student or faculty accounts available.</p>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
