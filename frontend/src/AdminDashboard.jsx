import { useEffect, useState } from "react";
import API from "./services/api";

function AdminDashboard({ user, onLogout }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetailsLoading, setUserDetailsLoading] = useState(false);

  const [theme, setTheme] = useState(
    () => localStorage.getItem("admin-theme") || "light"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("admin-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((previous) =>
      previous === "light" ? "dark" : "light"
    );
  };

 const fetchDashboard = async () => {
  try {
    setLoading(true);
    setError("");

    const [statsResponse, usersResponse] = await Promise.all([
      API.get("/admin/dashboard"),
      API.get("/admin/users"),
    ]);

    setStats(statsResponse.data.statistics);
    setUsers(usersResponse.data.users || []);

  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to load admin dashboard."
    );
  } finally {
    setLoading(false);
  }

  // Load courses separately
  try {
    setCoursesLoading(true);
    setCoursesError("");

    const coursesResponse = await API.get("/courses");

    setCourses(coursesResponse.data.courses || []);

  } catch (err) {
    setCoursesError(
      err.response?.data?.message ||
        "Unable to load courses."
    );
  } finally {
    setCoursesLoading(false);
  }
};

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchUserDetails = async (userId) => {
    try {
      setUserDetailsLoading(true);
      setSelectedUser(null);

      const response = await API.get(`/admin/users/${userId}`);

      setSelectedUser(response.data.user);
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to retrieve user details."
      );
    } finally {
      setUserDetailsLoading(false);
    }
  };

  // Block or unblock a user
const handleAccountStatus = async (userId, currentStatus) => {
  const action = currentStatus === "active" ? "block" : "unblock";

  const confirmed = window.confirm(
    `Are you sure you want to ${action} this user?`
  );

  if (!confirmed) return;

  try {
    await API.put(`/admin/users/${userId}/${action}`);

    alert(`User ${action === "block" ? "blocked" : "unblocked"} successfully.`);

    await fetchDashboard();

    if (selectedUser?.user_id === userId) {
      setSelectedUser(null);
    }
  } catch (err) {
    alert(
      err.response?.data?.message ||
        `Unable to ${action} user.`
    );
  }
};

  const filteredUsers = users.filter((item) => {
    const matchesSearch =
      item.full_name
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      item.email
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesRole =
      roleFilter === "all" || item.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  const studentCount = users.filter(
    (item) => item.role === "student"
  ).length;

  const instructorCount = users.filter(
    (item) => item.role === "instructor"
  ).length;

  const adminCount = users.filter(
    (item) => item.role === "admin"
  ).length;

  return (
   <div className="dashboard-layout admin-dashboard">
      <aside className="sidebar">
        <h2>LearnSmart AI</h2>
        <p>Administration</p>

        <nav>
          <button
            onClick={() =>
              window.scrollTo({ top: 0, behavior: "smooth" })
            }
          >
            Dashboard
          </button>

          <button
            onClick={() =>
              document
                .getElementById("user-management")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            User Management
          </button>
<button
  onClick={() =>
    document
      .getElementById("course-management")
      ?.scrollIntoView({ behavior: "smooth" })
  }
>
  Course Management
</button>
          <button
            onClick={() =>
              document
                .getElementById("platform-overview")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Platform Overview
          </button>
        </nav>

        <div className="sidebar-bottom">
          <button onClick={onLogout}>Logout</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <h2>Admin Dashboard</h2>
            <p>Manage and monitor the learning platform.</p>
          </div>

          <div className="profile-area">
            <button
              className="theme-toggle"
              onClick={toggleTheme}
            >
              {theme === "light" ? "🌙 Dark Mode" : "☀️ Light Mode"}
            </button>

            <div className="profile-avatar">
              {user.full_name?.charAt(0).toUpperCase() || "A"}
            </div>

            <div>
              <h4>{user.full_name}</h4>
              <span>Administrator</span>
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          {loading ? (
            <h3>Loading dashboard...</h3>
          ) : error ? (
            <div>
              <p className="error-message">{error}</p>
              <button onClick={fetchDashboard}>Retry</button>
            </div>
          ) : (
            <>
              {/* PLATFORM STATISTICS */}

              <section
                className="stats-grid"
                id="platform-overview"
              >
                <div className="stat-card">
                  <h3>Total Users</h3>
                  <h1>{stats?.total_users ?? 0}</h1>
                </div>

                <div className="stat-card">
                  <h3>Students</h3>
                  <h1>{stats?.total_students ?? 0}</h1>
                </div>

                <div className="stat-card">
                  <h3>Instructors</h3>
                  <h1>{stats?.total_instructors ?? 0}</h1>
                </div>

                <div className="stat-card">
                  <h3>Total Courses</h3>
                  <h1>{stats?.total_courses ?? 0}</h1>
                </div>

                <div className="stat-card">
                  <h3>Total Exams</h3>
                  <h1>{stats?.total_exams ?? 0}</h1>
                </div>

                <div className="stat-card">
                  <h3>Exam Attempts</h3>
                  <h1>{stats?.total_exam_attempts ?? 0}</h1>
                </div>
              </section>

              {/* USER SUMMARY */}

              <section className="section-block">
                <div className="section-heading">
                  <div>
                    <h2>User Summary</h2>
                    <p>Registered platform members.</p>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <h3>Students</h3>
                    <h1>{studentCount}</h1>
                  </div>

                  <div className="stat-card">
                    <h3>Instructors</h3>
                    <h1>{instructorCount}</h1>
                  </div>

                  <div className="stat-card">
                    <h3>Administrators</h3>
                    <h1>{adminCount}</h1>
                  </div>
                </div>
              </section>

              {/* USER MANAGEMENT */}

              <section
                className="section-block"
                id="user-management"
              >
                <div className="section-heading">
                  <div>
                    <h2>User Management</h2>
                    <p>
                      Search, filter and view registered users.
                    </p>
                  </div>

                  <button
                    className="course-button"
                    onClick={fetchDashboard}
                  >
                    ↻ Refresh
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "12px",
                    flexWrap: "wrap",
                    marginBottom: "22px",
                  }}
                >
                  <input
                    type="text"
                    placeholder="Search by name or email..."
                    value={searchTerm}
                    onChange={(e) =>
                      setSearchTerm(e.target.value)
                    }
                    style={{
                      flex: "1",
                      minWidth: "220px",
                      padding: "12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                    }}
                  />

                  <select
                    value={roleFilter}
                    onChange={(e) =>
                      setRoleFilter(e.target.value)
                    }
                    style={{
                      padding: "12px",
                      borderRadius: "8px",
                      minWidth: "160px",
                    }}
                  >
                    <option value="all">All Roles</option>
                    <option value="student">Students</option>
                    <option value="instructor">Instructors</option>
                    <option value="admin">Administrators</option>
                  </select>
                </div>

                <p>
                  Showing {filteredUsers.length} of {users.length} users
                </p>

                <div className="table-container">
                  <table>
                   <thead>
  <tr>
    <th>ID</th>
    <th>Full Name</th>
    <th>Email</th>
    <th>Role</th>
    <th>Account Status</th>
    <th>Actions</th>
  </tr>
</thead>

                    <tbody>
                      {filteredUsers.length > 0 ? (
                        filteredUsers.map((item) => (
                          <tr key={item.user_id}>
  <td>{item.user_id}</td>
  <td>{item.full_name}</td>
  <td>{item.email}</td>

  <td>
    <span className={`user-role ${item.role}`}>
      {item.role}
    </span>
  </td>

  <td>
    <span className={`account-status ${item.account_status}`}>
      {item.account_status}
    </span>
  </td>
 <td>
  <div className="admin-user-actions">
    <button
      className="admin-view-btn"
      onClick={() => fetchUserDetails(item.user_id)}
    >
      View Details
    </button>

    {item.role !== "admin" && (
      <button
        className={
          item.account_status === "active"
            ? "admin-block-btn"
            : "admin-unblock-btn"
        }
        onClick={() =>
          handleAccountStatus(item.user_id, item.account_status)
        }
      >
        {item.account_status === "active" ? "Block" : "Unblock"}
      </button>
    )}
  </div>
</td>
</tr>
                        ))
                      ) : (
                        <tr><td colSpan="6">No users found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
{/* COURSE MANAGEMENT */}

<section
  className="section-block"
  id="course-management"
>
  <div className="section-heading">
    <div>
      <h2>Course Management</h2>
      <p>View and manage all courses created by instructors.</p>
    </div>

    <button
      className="course-button"
      onClick={fetchDashboard}
    >
      Refresh Courses
    </button>
  </div>

  {coursesLoading ? (
    <p>Loading courses...</p>
  ) : coursesError ? (
    <p className="error-message">{coursesError}</p>
  ) : courses.length === 0 ? (
    <p>No courses available.</p>
  ) : (
    <>
      <p>Total Courses: {courses.length}</p>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Course ID</th>
              <th>Course Name</th>
              <th>Description</th>
              <th>Instructor</th>
              <th>Instructor ID</th>
              <th>Created At</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {courses.map((course) => (
              <tr key={course.course_id}>
                <td>{course.course_id}</td>
                <td>{course.course_name}</td>
                <td>{course.description || "No description"}</td>
                <td>{course.instructor_name || "Unknown"}</td>
                <td>{course.instructor_id}</td>
                <td>
                  {course.created_at
                    ? new Date(course.created_at).toLocaleDateString()
                    : "N/A"}
                </td>
                <td>
                  <button
                    className="admin-block-btn"
                    onClick={async () => {
                      const confirmed = window.confirm(
                        `Are you sure you want to delete "${course.course_name}"?`
                      );

                      if (!confirmed) return;

                      try {
                        await API.delete(`/courses/${course.course_id}`);
                        alert("Course deleted successfully.");
                        await fetchDashboard();
                      } catch (err) {
                        alert(
                          err.response?.data?.message ||
                            "Unable to delete course."
                        );
                      }
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )}
</section>
              {/* INDIVIDUAL USER DETAILS */}

              {userDetailsLoading && (
                <section className="section-block">
                  <p>Loading user details...</p>
                </section>
              )}

              {selectedUser && (
                <section className="section-block">
                  <div className="section-heading">
                    <h2>User Details</h2>

                    <button
                      className="course-button"
                      onClick={() => setSelectedUser(null)}
                    >
                      Close
                    </button>
                  </div>

                  <p>
                    <strong>User ID:</strong>{" "}
                    {selectedUser.user_id}
                  </p>

                  <p>
                    <strong>Name:</strong>{" "}
                    {selectedUser.full_name}
                  </p>

                  <p>
                    <strong>Email:</strong>{" "}
                    {selectedUser.email}
                  </p>

                  <p>
                    <strong>Role:</strong>{" "}
                    {selectedUser.role}
                  </p>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;