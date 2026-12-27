import { useState, useEffect, useRef } from "react";
import API from "./services/api";
import AdminDashboard from "./AdminDashboard";
import InstructorDashboard from "./InstructorDashboard";
import "./App.css";

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [selectedRole, setSelectedRole] = useState("student");
  const [loading, setLoading] = useState(false);

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Course states
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState("");
  const [availableCourses, setAvailableCourses] = useState([]);
  const [availableCoursesLoading, setAvailableCoursesLoading] = useState(false);
  const [availableCoursesError, setAvailableCoursesError] = useState("");
  const [enrollingCourseId, setEnrollingCourseId] = useState(null);

  // Learning materials states
const [selectedCourse, setSelectedCourse] = useState(null);
const [courseMaterials, setCourseMaterials] = useState([]);
const [materialsLoading, setMaterialsLoading] = useState(false);
const [materialsError, setMaterialsError] = useState("");
const [downloadingMaterialId, setDownloadingMaterialId] = useState(null);
  // Exam states
  const [exams, setExams] = useState([]);
  const [examsLoading, setExamsLoading] = useState(false);
  const [examsError, setExamsError] = useState("");
  const [startingExam, setStartingExam] = useState(null);
  const [examMessage, setExamMessage] = useState("");

  // Results states
  const [results, setResults] = useState([]);
  const [resultsSummary, setResultsSummary] = useState({
    completed_exams: 0,
    average_score: 0,
  });
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState("");

  // Performance analytics states
  const [topicAnalytics, setTopicAnalytics] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  // Personalized recommendation states
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] =
    useState(false);
  const [recommendationsError, setRecommendationsError] = useState("");

  // Active exam states
  const [activeExam, setActiveExam] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [examSubmitting, setExamSubmitting] = useState(false);
  const [examError, setExamError] = useState("");
  const [examResult, setExamResult] = useState(null);

  // Exam countdown
const [remainingSeconds, setRemainingSeconds] = useState(null);
const autoSubmitTriggered = useRef(false);

// Light and dark theme
const [theme, setTheme] = useState(
  () => localStorage.getItem("student-theme") || "light"
);

useEffect(() => {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("student-theme", theme);
}, [theme]);

const toggleTheme = () => {
  setTheme((previous) =>
    previous === "light" ? "dark" : "light"
  );
};
  // Open course and fetch its learning materials
const handleViewCourse = async (course) => {
  try {
    setSelectedCourse(course);
    setCourseMaterials([]);
    setMaterialsLoading(true);
    setMaterialsError("");

    const response = await API.get(
      `/materials/course/${course.course_id}`
    );

    setCourseMaterials(response.data.materials || []);
  } catch (err) {
    setMaterialsError(
      err.response?.data?.message ||
      "Unable to load course materials."
    );
  } finally {
    setMaterialsLoading(false);
  }
};
  // Fetch student courses and exams
  useEffect(() => {
    if (!user || user.role !== "student") {
      return;
    }

    const fetchMyCourses = async () => {
      try {
        setCoursesLoading(true);
        setCoursesError("");

        const response = await API.get("/enrollments/my-enrollments");
        const data = response.data;

        const enrolledCourses = Array.isArray(data)
          ? data
          : data.enrollments ||
            data.courses ||
            data.enrolled_courses ||
            [];

        setCourses(enrolledCourses);
      } catch (err) {
        setCoursesError(
          err.response?.data?.message ||
            "Unable to load your courses."
        );
      } finally {
        setCoursesLoading(false);
      }
    };

    const fetchAllCourses = async () => {
      try {
        setAvailableCoursesLoading(true);
        setAvailableCoursesError("");

        const response = await API.get("/courses");
        const data = response.data;
        const allCourses = Array.isArray(data)
          ? data
          : data.courses || data.available_courses || data.data || [];

        setAvailableCourses(allCourses);
      } catch (err) {
        setAvailableCoursesError(
          err.response?.data?.message ||
            "Unable to load available courses."
        );
      } finally {
        setAvailableCoursesLoading(false);
      }
    };

    const fetchAvailableExams = async () => {
      try {
        setExamsLoading(true);
        setExamsError("");

        const response = await API.get("/exams/available");
        const data = response.data;

        const availableExams = Array.isArray(data)
          ? data
          : data.exams || data.available_exams || [];

        setExams(availableExams);
      } catch (err) {
        setExamsError(
          err.response?.data?.message ||
            "Unable to load available exams."
        );
      } finally {
        setExamsLoading(false);
      }
    };

    fetchMyCourses();
    fetchAllCourses();
    fetchAvailableExams();
    fetchMyResults();
    fetchRecommendations();
  }, [user]);

  // Fetch latest topic analytics
  useEffect(() => {
    if (!results.length || !results[0].attempt_id) {
      setTopicAnalytics([]);
      return;
    }

    const fetchLatestAnalytics = async () => {
      try {
        setAnalyticsLoading(true);
        setAnalyticsError("");

        const response = await API.get(
          `/exams/attempt/${results[0].attempt_id}/analytics`
        );

        setTopicAnalytics(response.data.analytics || []);
      } catch (err) {
        setAnalyticsError(
          err.response?.data?.message ||
            "Unable to load performance analytics."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    };

    fetchLatestAnalytics();
  }, [results]);

  // Download learning material
const handleDownloadMaterial = async (material) => {
  try {
    setDownloadingMaterialId(material.material_id);

    const response = await API.get(
      `/materials/${material.material_id}/download`,
      {
        responseType: "blob",
      }
    );

    const blob = new Blob([response.data]);
    const downloadUrl = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = material.file_name;
    document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(downloadUrl);

  } catch (err) {
    alert("Unable to download this material. Please try again.");
  } finally {
    setDownloadingMaterialId(null);
  }
};
  // Enroll the logged-in student in a course
  const handleEnrollCourse = async (courseId) => {
    try {
      setEnrollingCourseId(courseId);
      setAvailableCoursesError("");

      await API.post("/enrollments", {
        course_id: Number(courseId),
      });

      const [coursesResponse, examsResponse] = await Promise.all([
        API.get("/enrollments/my-enrollments"),
        API.get("/exams/available"),
      ]);

      const enrolledData = coursesResponse.data;
      setCourses(
        Array.isArray(enrolledData)
          ? enrolledData
          : enrolledData.enrollments ||
            enrolledData.courses ||
            enrolledData.enrolled_courses ||
            []
      );

      const examData = examsResponse.data;
      setExams(
        Array.isArray(examData)
          ? examData
          : examData.exams || examData.available_exams || []
      );
    } catch (err) {
      setAvailableCoursesError(
        err.response?.data?.message ||
          "Unable to enroll in this course."
      );
    } finally {
      setEnrollingCourseId(null);
    }
  };

  // Fetch student results
  const fetchMyResults = async () => {
    try {
      setResultsLoading(true);
      setResultsError("");

      const response = await API.get("/exams/my-results");
      const data = response.data;

      setResults(
        Array.isArray(data.results) ? data.results : []
      );

      setResultsSummary(
        data.summary || {
          completed_exams: 0,
          average_score: 0,
        }
      );
    } catch (err) {
      setResultsError(
        err.response?.data?.message ||
          "Unable to load your results."
      );
    } finally {
      setResultsLoading(false);
    }
  };

  // Fetch personalized recommendations
  const fetchRecommendations = async () => {
    try {
      setRecommendationsLoading(true);
      setRecommendationsError("");

      const response = await API.get("/recommendations");

      setRecommendations(
        Array.isArray(response.data.recommendations)
          ? response.data.recommendations
          : []
      );
    } catch (err) {
      setRecommendationsError(
        err.response?.data?.message ||
          "Unable to load personalized recommendations."
      );
    } finally {
      setRecommendationsLoading(false);
    }
  };

  // Start exam and retrieve questions
  const handleStartExam = async (examId) => {
    try {
      setStartingExam(examId);
      setExamMessage("");
      setExamsError("");
      setExamError("");
      setExamResult(null);

      const startResponse = await API.post(
        `/exams/${examId}/start`
      );

      const attempt =
        startResponse.data.attempt ||
        startResponse.data.exam_attempt ||
        {};

      const attemptId =
        attempt.attempt_id || startResponse.data.attempt_id;

      if (!attemptId) {
        throw new Error(
          "The server did not return an exam attempt ID."
        );
      }

      const questionsResponse = await API.get(
        `/exams/attempt/${attemptId}/questions`
      );

      const examData = questionsResponse.data;

      if (
        !examData ||
        !Array.isArray(examData.questions)
      ) {
        throw new Error(
          "Unable to retrieve the exam questions."
        );
      }

    setActiveExam({
  ...examData.exam,
  questions: examData.questions,
  attempt_id: attemptId,
  started_at:
    examData.exam.started_at || attempt.started_at,
});

autoSubmitTriggered.current = false;

      setSelectedAnswers({});
      setCurrentQuestionIndex(0);
      setExamMessage("");
    } catch (err) {
      setExamsError(
        err.response?.data?.message ||
          err.message ||
          "Unable to start the exam."
      );
    } finally {
      setStartingExam(null);
    }
  };

  // Select an answer
  const handleAnswerSelect = (questionId, option) => {
    setSelectedAnswers((previousAnswers) => ({
      ...previousAnswers,
      [questionId]: option,
    }));
  };

  // Move to next question
  const handleNextQuestion = () => {
    if (
      activeExam &&
      currentQuestionIndex < activeExam.questions.length - 1
    ) {
      setCurrentQuestionIndex(
        (previousIndex) => previousIndex + 1
      );
    }
  };

  // Move to previous question
  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(
        (previousIndex) => previousIndex - 1
      );
    }
  };

  // Submit exam
const handleSubmitExam = async (autoSubmit = false) => {
  if (!activeExam || examSubmitting || autoSubmitTriggered.current) {
    return;
  }

  if (!autoSubmit) {
    const confirmed = window.confirm(
      "Are you sure you want to submit your exam?"
    );

    if (!confirmed) {
      return;
    }
  }

  autoSubmitTriggered.current = true;

  try {
    setExamSubmitting(true);
    setExamError("");

    const answers = activeExam.questions.map((question) => ({
      question_id: question.question_id,
      selected_answer:
        selectedAnswers[question.question_id] || null,
    }));

    const response = await API.post(
      `/exams/attempt/${activeExam.attempt_id}/submit`,
      { answers }
    );

    setExamResult(response.data);
    setActiveExam(null);
    setSelectedAnswers({});
    setCurrentQuestionIndex(0);
    setRemainingSeconds(null);
  } catch (err) {
    setExamError(
      err.response?.data?.message ||
        "Unable to submit the exam. Please try again."
    );

    autoSubmitTriggered.current = false;
  } finally {
    setExamSubmitting(false);
  }
};

// Calculate remaining exam time using the server start time
useEffect(() => {
  if (!activeExam) {
    setRemainingSeconds(null);
    return;
  }

  const duration = Number(activeExam.duration_minutes);

  if (
    !activeExam.started_at ||
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    setExamError("Unable to determine the exam deadline.");
    return;
  }

  const deadline =
    new Date(activeExam.started_at).getTime() +
    duration * 60 * 1000;

  const updateTimer = () => {
    const remaining = Math.max(
      0,
      Math.ceil((deadline - Date.now()) / 1000)
    );

    setRemainingSeconds(remaining);

    if (remaining <= 0 && !autoSubmitTriggered.current) {
      handleSubmitExam(true);
    }
  };

  updateTimer();

  const timerInterval = setInterval(updateTimer, 1000);

  return () => clearInterval(timerInterval);
}, [activeExam, selectedAnswers, examSubmitting]);

  // Return to dashboard after exam
  const handleBackToDashboard = () => {
    setActiveExam(null);
    setExamResult(null);
    setSelectedAnswers({});
    setCurrentQuestionIndex(0);
    setExamError("");
  };

  // Handle form changes
  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  // Login and registration
  // Login and registration
  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        if (!["student", "instructor", "admin"].includes(selectedRole)) {
          setError("Please select a valid account type.");
          return;
        }

        const response = await API.post("/auth/login", {
          email: formData.email.trim(),
          password: formData.password,
        });

        if (!response.data.user) {
          setError("User information was not returned by the server.");
          return;
        }

        if (response.data.user.role !== selectedRole) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setError(
            `This account is not registered as ${selectedRole}.`
          );
          return;
        }

        localStorage.setItem("token", response.data.token);
        localStorage.setItem(
          "user",
          JSON.stringify(response.data.user)
        );

        setUser(response.data.user);
      } else {
        const response = await API.post("/auth/register", {
          full_name: formData.full_name.trim(),
          email: formData.email.trim(),
          password: formData.password,
        });

        setMessage(
          response.data.message || "Registration successful!"
        );

        setIsLogin(true);
        setSelectedRole("student");

        setFormData({
          full_name: "",
          email: formData.email,
          password: "",
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };
  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setCourses([]);
    setAvailableCourses([]);
    setExams([]);
    setResults([]);
    setRecommendations([]);
    setMessage("");
    setError("");
    setExamMessage("");
    setActiveExam(null);
    setExamResult(null);
    setSelectedAnswers({});
  };

  // Login and registration page
  if (!user) {
    return (
      <div className="app-container">
        <header className="app-header">
          <h2>LearnSmart AI</h2>
          <p>AI-Powered Student Learning Platform</p>
        </header>

<main className="auth-container">
  <div className="auth-card">

    <h1>
      {isLogin ? "Welcome Back!" : "Create Student Account"}
    </h1>

    <p className="subtitle">
      {isLogin
        ? "Select your account type to continue."
        : "Register to get started with LearnSmart AI."}
    </p>

    {isLogin && (
      <div className="role-selection">
        <label>Select Account Type</label>

        <div className="role-options">
          {["student", "instructor", "admin"].map((role) => (
            <button
              key={role}
              type="button"
              className={`role-option ${
                selectedRole === role ? "active" : ""
              }`}
              onClick={() => {
                setSelectedRole(role);
                setError("");
                setMessage("");
              }}
            >
              {role.charAt(0).toUpperCase() + role.slice(1)}
            </button>
          ))}
        </div>
      </div>
    )}

    <form onSubmit={handleSubmit}>

      {!isLogin && (
        <div className="form-group">
          <label>Full Name</label>
          <input
            type="text"
            name="full_name"
            placeholder="Enter your full name"
            value={formData.full_name}
            onChange={handleChange}
            required
          />
        </div>
      )}

      <div className="form-group">
        <label>Email Address</label>
        <input
          type="email"
          name="email"
          placeholder="Enter your email"
          value={formData.email}
          onChange={handleChange}
          required
        />
      </div>

      <div className="form-group">
        <label>Password</label>
        <input
          type="password"
          name="password"
          placeholder="Enter your password"
          value={formData.password}
          onChange={handleChange}
          required
        />
      </div>

      <button
        type="submit"
        className="auth-button"
        disabled={loading}
      >
        {loading
          ? "Please wait..."
          : isLogin
          ? `Login as ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}`
          : "Register as Student"}
      </button>

    </form>

    {message && <p className="message">{message}</p>}

    {error && <p className="error-message">{error}</p>}

    <div className="auth-switch">
      {isLogin
        ? "New to LearnSmart AI?"
        : "Already have an account?"}

      <button
        type="button"
        onClick={() => {
          setIsLogin(!isLogin);
          setMessage("");
          setError("");
        }}
      >
        {isLogin ? "Create Student Account" : "Login"}
      </button>
    </div>

    {isLogin && (
      <p className="auth-note">
        Instructor and Admin accounts are created through the administrator.
      </p>
    )}

  </div>
</main>

        <footer className="app-footer">
          © 2026 LearnSmart AI | Smart Learning, Better Results
        </footer>
      </div>
    );
  }

  // Exam screen
  if (activeExam) {
    const currentQuestion =
      activeExam.questions[currentQuestionIndex];

    if (!currentQuestion) {
      return (
        <div className="dashboard-layout">
          <div className="dashboard-main">
            <div className="dashboard-content">
              <h2>No questions found.</h2>

              <button
                className="course-button"
                onClick={handleBackToDashboard}
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }

    const totalQuestions = activeExam.questions.length;

    const selectedAnswer =
      selectedAnswers[currentQuestion.question_id] || "";

    return (
      <div className="dashboard-layout">
        <div className="dashboard-main">
          <header className="topbar">
            <div>
              <h2>{activeExam.exam_title || "Exam"}</h2>
              <p>Answer all questions before submitting.</p>
            </div>

            <div className="profile-area">
              <div className="profile-avatar">
                {user.full_name?.charAt(0).toUpperCase() || "S"}
              </div>

              <div>
                <h4>{user.full_name}</h4>
                <span>Student</span>
              </div>
            </div>
          </header>

          <main className="dashboard-content">
            <section className="section-block">
              <div className="section-heading">
                <div>
                  <h2>
                    Question {currentQuestionIndex + 1} of{" "}
                    {totalQuestions}
                  </h2>
                  <p>{activeExam.exam_title}</p>
                </div>

               <span className={`exam-timer ${
  remainingSeconds !== null && remainingSeconds <= 60
    ? "timer-warning"
    : ""
}`}>
  Time Left:{" "}
  {remainingSeconds !== null
    ? `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`
    : "--:--"}
</span>
              </div>

              <div className="course-card">
                <h3>{currentQuestion.question_text}</h3>

                <div style={{ marginTop: "20px" }}>
                  {["A", "B", "C", "D"].map((option) => {
                    const optionText =
                      currentQuestion[
                        `option_${option.toLowerCase()}`
                      ];

                    if (!optionText) {
                      return null;
                    }

                    return (
              <button
  key={option}
  type="button"
  className={`exam-option ${
    selectedAnswer === option ? "selected" : ""
  }`}
  onClick={() =>
    handleAnswerSelect(
      currentQuestion.question_id,
      option
    )
  }
>
  <strong>{option}.</strong> {optionText}
</button>
                    );
                  })}
                </div>
              </div>
<div className="exam-navigation">
                <button
                 className="exam-nav-btn previous-btn"
                  onClick={handlePreviousQuestion}
                  disabled={currentQuestionIndex === 0}
                >
                  Previous
                </button>

                {currentQuestionIndex < totalQuestions - 1 ? (
                  <button
                   className="exam-nav-btn next-btn"
                    onClick={handleNextQuestion}
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                   className="exam-nav-btn submit-btn"
                    onClick={handleSubmitExam}
                    disabled={examSubmitting}
                  >
                    {examSubmitting
                      ? "Submitting..."
                      : "Submit Exam"}
                  </button>
                )}
              </div>

              <div style={{ marginTop: "20px" }}>
                <p>
                  Answered: {Object.keys(selectedAnswers).length} /{" "}
                  {totalQuestions}
                </p>
              </div>

              {examError && (
                <p className="error-message">{examError}</p>
              )}
            </section>
          </main>
        </div>
      </div>
    );
  }

  // Exam result screen
  if (examResult) {
    const evaluation = examResult.evaluation || {};
    const result = examResult.result || {};

    return (
      <div className="dashboard-layout">
        <div className="dashboard-main">
          <header className="topbar">
            <div>
              <h2>Exam Result</h2>
              <p>Your exam has been evaluated.</p>
            </div>
          </header>

          <main className="dashboard-content">
            <section className="section-block">
              <div className="course-card">
                <h2>Exam Submitted Successfully!</h2>

                <p>
                  Total Questions:{" "}
                  {evaluation.total_questions ??
                    result.total_questions ??
                    "--"}
                </p>

                <p>
                  Correct Answers:{" "}
                  {evaluation.correct_answers ??
                    result.correct_answers ??
                    "--"}
                </p>

                <p>
                  Incorrect Answers:{" "}
                  {evaluation.incorrect_answers ??
                    result.incorrect_answers ??
                    "--"}
                </p>

                <p>
                  Marks Obtained:{" "}
                  {evaluation.marks_obtained ??
                    result.marks_obtained ??
                    "--"}
                </p>

                <p>
                  Total Marks:{" "}
                  {evaluation.total_marks ??
                    result.total_marks ??
                    "--"}
                </p>

                <p>
                  Percentage:{" "}
                  {evaluation.percentage ??
                    result.percentage ??
                    "--"}
                  %
                </p>

                <button
                  className="course-button"
                  onClick={handleBackToDashboard}
                >
                  Back to Dashboard
                </button>
              </div>
            </section>
          </main>
        </div>
      </div>
    );
  }

  // ==================================
  // STUDENT PROGRESS CALCULATIONS
  // ==================================

  const progressResults = [...results].sort(
    (a, b) =>
      new Date(a.completed_at) - new Date(b.completed_at)
  );

  const progressScores = progressResults.map(
    (item) => Number(item.percentage) || 0
  );

  const bestPerformance =
    progressScores.length > 0
      ? Math.max(...progressScores)
      : 0;

  const latestPerformance =
    progressScores.length > 0
      ? progressScores[progressScores.length - 1]
      : 0;

  const previousPerformance =
    progressScores.length > 1
      ? progressScores[progressScores.length - 2]
      : null;

  const performanceDifference =
    previousPerformance !== null
      ? latestPerformance - previousPerformance
      : 0;

  const progressStatus =
    previousPerformance === null
      ? "Not enough data"
      : performanceDifference > 1
      ? "Improving"
      : performanceDifference < -1
      ? "Declining"
      : "Consistent";

// Role-based dashboard routing
if (user.role === "admin") {
  return (
    <AdminDashboard
      user={user}
      onLogout={handleLogout}
    />
  );
}

if (user.role === "instructor") {
  return (
    <InstructorDashboard
      user={user}
      onLogout={handleLogout}
    />
  );
}

  // Student dashboard
  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">L</div>

          <div>
            <h2>LearnSmart</h2>
            <span>AI Learning Platform</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-heading">MENU</p>

          <a href="#dashboard" className="nav-link active">
            <span>▦</span> Dashboard
          </a>

          <a href="#browse-courses" className="nav-link">
            <span>＋</span> Browse Courses
          </a>

          <a href="#courses" className="nav-link">
            <span>▤</span> My Courses
          </a>

          <a href="#exams" className="nav-link">
            <span>✎</span> Available Exams
          </a>

          <a href="#results" className="nav-link">
            <span>▥</span> My Results
          </a>

          <a href="#progress" className="nav-link">
            <span>↗</span> Progress Tracking
          </a>

          <a href="#analytics" className="nav-link">
            <span>▧</span> Performance Analytics
          </a>

          <a href="#recommendations" className="nav-link">
            <span>✦</span> Recommendations
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <h4>Need Help?</h4>
            <p>
              Keep learning and improving every day.
            </p>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div>
            <h2>Student Dashboard</h2>
            <p>Welcome to your learning workspace</p>
          </div>

<button
  type="button"
  className="theme-toggle"
  onClick={toggleTheme}
>
  {theme === "light" ? "🌙 Dark Mode" : "☀️ Light Mode"}
</button>

          <div className="profile-area">
            <div className="profile-avatar">
              {user.full_name?.charAt(0).toUpperCase() || "S"}
            </div>

            <div>
              <h4>{user.full_name}</h4>
              <span>Student</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content" id="dashboard">
          <section className="welcome-banner">
            <div>
              <span className="banner-tag">
                YOUR LEARNING JOURNEY
              </span>

              <h1>Hello, {user.full_name}!</h1>

              <p>
                Learn something new today. Track your progress
                and achieve your learning goals.
              </p>
            </div>

            <div className="banner-decoration">✦</div>
          </section>

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon blue">▤</div>
              <div>
                <p>My Courses</p>
                <h2>{courses.length}</h2>
                <span>Enrolled courses</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon purple">✎</div>
              <div>
                <p>Available Exams</p>
                <h2>{exams.length}</h2>
                <span>Ready to attempt</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon green">✓</div>
              <div>
                <p>Completed Exams</p>
                <h2>
                  {resultsSummary.completed_exams ?? results.length}
                </h2>
                <span>Submitted attempts</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon orange">★</div>
              <div>
                <p>Average Score</p>
                <h2>
                  {Number(
                    resultsSummary.average_score || 0
                  ).toFixed(2)}
                  %
                </h2>
                <span>Overall performance</span>
              </div>
            </div>
          </section>

          {/* BROWSE AVAILABLE COURSES */}
          <section className="section-block" id="browse-courses">
            <div className="section-heading">
              <div>
                <h2>Browse Courses</h2>
                <p>Explore courses created by instructors and enroll to access their learning materials and exams.</p>
              </div>
            </div>

            {availableCoursesLoading ? (
              <div className="empty-state">
                <h3>Loading available courses...</h3>
              </div>
            ) : availableCoursesError ? (
              <div className="empty-state">
                <h3>{availableCoursesError}</h3>
              </div>
            ) : availableCourses.length > 0 ? (
              <div className="course-grid">
                {availableCourses.map((course) => {
                  const isEnrolled = courses.some(
                    (enrolledCourse) =>
                      Number(enrolledCourse.course_id) === Number(course.course_id)
                  );

                  return (
                    <div className="course-card" key={course.course_id}>
                      <div className="course-card-icon">▤</div>
                      <h3>{course.course_name}</h3>
                      <p>
                        {course.description ||
                          "Explore this course and improve your knowledge."}
                      </p>
                      <div className="course-instructor">
                        Instructor: {course.instructor_name || "Not available"}
                      </div>
                      <button
                        type="button"
                        className="course-button"
                        onClick={() => handleEnrollCourse(course.course_id)}
                        disabled={isEnrolled || enrollingCourseId === course.course_id}
                      >
                        {isEnrolled
                          ? "Enrolled"
                          : enrollingCourseId === course.course_id
                          ? "Enrolling..."
                          : "Enroll Now"}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <h3>No courses are available yet.</h3>
                <p>Courses created by instructors will appear here.</p>
              </div>
            )}
          </section>

          {/* MY COURSES */}
          <section className="section-block" id="courses">
            <div className="section-heading">
              <div>
                <h2>My Learning</h2>
                <p>
                  Continue learning from your enrolled courses.
                </p>
              </div>

              <a href="#courses">View all</a>
            </div>

            {coursesLoading ? (
              <div className="empty-state">
                <h3>Loading your courses...</h3>
              </div>
            ) : coursesError ? (
              <div className="empty-state">
                <h3>{coursesError}</h3>
              </div>
            ) : courses.length > 0 ? (
              <div className="course-grid">
                {courses.map((course) => (
                  <div
                    className="course-card"
                    key={course.course_id}
                  >
                    <div className="course-card-icon">▤</div>

                    <h3>{course.course_name}</h3>

                    <p>
                      {course.description ||
                        "Explore this course and improve your knowledge."}
                    </p>

                    <div className="course-instructor">
                      Instructor:{" "}
                      {course.instructor_name || "Not available"}
                    </div>

                  <button
  className="course-button"
  onClick={() => handleViewCourse(course)}
>
  View Course
</button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">▤</div>
                <h3>
                  You haven't enrolled in any courses yet.
                </h3>
                <p>
                  Enroll in courses to start your learning journey.
                </p>
              </div>
            )}
          </section>

{/* COURSE LEARNING MATERIALS */}
{selectedCourse && (
  <section className="section-block" id="course-materials">

    <div className="section-heading">
      <div>
        <h2>{selectedCourse.course_name} - Learning Materials</h2>
        <p>Study materials uploaded by your instructor.</p>
      </div>

      <button
        className="course-button"
        onClick={() => {
          setSelectedCourse(null);
          setCourseMaterials([]);
          setMaterialsError("");
        }}
      >
        Close
      </button>
    </div>

    {materialsLoading ? (
      <div className="empty-state">
        <h3>Loading learning materials...</h3>
      </div>
    ) : materialsError ? (
      <div className="empty-state">
        <h3>{materialsError}</h3>
      </div>
    ) : courseMaterials.length > 0 ? (
      <div className="course-grid">

        {courseMaterials.map((material) => (
          <div
            className="course-card"
            key={material.material_id}
          >
            <div className="course-card-icon">📚</div>

            <h3>{material.material_title}</h3>

            <p>
              {material.description ||
                "Learning resource for this course."}
            </p>

            <div className="course-instructor">
              File: {material.file_name}
            </div>

            <div className="course-instructor">
              Type: {material.file_type || "Document"}
            </div>

            <button
              className="course-button"
              disabled={
                downloadingMaterialId === material.material_id
              }
              onClick={() => handleDownloadMaterial(material)}
            >
              {downloadingMaterialId === material.material_id
                ? "Downloading..."
                : "Download Material"}
            </button>

          </div>
        ))}

      </div>
    ) : (
      <div className="empty-state">
        <h3>No learning materials available yet.</h3>
        <p>
          Your instructor has not uploaded materials for this course.
        </p>
      </div>
    )}

  </section>
)}

          {/* AVAILABLE EXAMS */}
          <section className="section-block" id="exams">
            <div className="section-heading">
              <div>
                <h2>Available Exams</h2>
                <p>
                  Test your knowledge and improve your skills.
                </p>
              </div>
            </div>

            {examsLoading ? (
              <div className="empty-state">
                <h3>Loading available exams...</h3>
              </div>
            ) : examsError ? (
              <div className="empty-state">
                <h3>{examsError}</h3>
              </div>
            ) : exams.length > 0 ? (
              <div className="course-grid">
                {exams.map((exam) => (
                  <div
                    className="course-card"
                    key={exam.exam_id}
                  >
                    <div className="course-card-icon">✎</div>

                    <h3>{exam.exam_title}</h3>

                    <p>
                      {exam.description ||
                        "Test your understanding of this course."}
                    </p>

                    <div className="course-instructor">
                      Course: {exam.course_name || "Course exam"}
                    </div>

                    <div className="course-instructor">
                      Duration: {exam.duration_minutes} minutes
                    </div>

                    <div className="course-instructor">
                      Total Marks: {exam.total_marks}
                    </div>

                    <button
                      className="course-button"
                      onClick={() =>
                        handleStartExam(exam.exam_id)
                      }
                      disabled={startingExam === exam.exam_id}
                    >
                      {startingExam === exam.exam_id
                        ? "Starting..."
                        : "Start Exam"}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">✎</div>
                <h3>No exams available right now.</h3>
                <p>
                  Published exams for your enrolled courses
                  will appear here.
                </p>
              </div>
            )}

            {examMessage && (
              <p className="message">{examMessage}</p>
            )}
          </section>
                    {/* RESULTS */}
          <section className="section-block" id="results">
            <div className="section-heading">
              <div>
                <h2>Recent Results</h2>
                <p>Review your examination performance.</p>
              </div>
            </div>

            {resultsLoading ? (
              <div className="empty-state">
                <h3>Loading your results...</h3>
              </div>
            ) : resultsError ? (
              <div className="empty-state">
                <h3>{resultsError}</h3>
              </div>
            ) : results.length > 0 ? (
              <div className="course-grid">
                {results.map((result) => (
                  <div
                    className="course-card"
                    key={result.result_id}
                  >
                    <h3>{result.exam_title}</h3>

                    <p className="course-instructor">
                      Attempt #{result.attempt_id}
                    </p>

                    <p>
                      <strong>Date:</strong>{" "}
                      {new Date(
                        result.completed_at
                      ).toLocaleDateString()}
                    </p>

                    <p>
                      <strong>Marks:</strong>{" "}
                      {result.marks_obtained} / {result.total_marks}
                    </p>

                    <p>
                      <strong>Correct Answers:</strong>{" "}
                      {result.correct_answers}
                    </p>

                    <p>
                      <strong>Incorrect Answers:</strong>{" "}
                      {result.incorrect_answers}
                    </p>

                    <p>
                      <strong>Percentage:</strong>{" "}
                      {Number(result.percentage).toFixed(2)}%
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h3>No completed exams yet</h3>
                <p>
                  Complete an exam to view your results here.
                </p>
              </div>
            )}
          </section>

          {/* STUDENT PROGRESS TRACKING */}
          <section className="section-block" id="progress">
            <div className="section-heading">
              <div>
                <h2>Student Progress Tracking</h2>
                <p>
                  Track your performance across completed exam attempts.
                </p>
              </div>
            </div>

            {resultsLoading ? (
              <div className="empty-state">
                <h3>Loading progress...</h3>
              </div>
            ) : results.length > 0 ? (
              <>
                <div className="progress-summary-grid">
                  <div className="progress-summary-card">
                    <h3>Average Score</h3>
                    <p>
                      {Number(
                        resultsSummary.average_score || 0
                      ).toFixed(2)}%
                    </p>
                  </div>

                  <div className="progress-summary-card">
                    <h3>Best Performance</h3>
                    <p>{bestPerformance.toFixed(2)}%</p>
                  </div>

                  <div className="progress-summary-card">
                    <h3>Latest Performance</h3>
                    <p>{latestPerformance.toFixed(2)}%</p>
                  </div>

                  <div className="progress-summary-card">
                    <h3>Progress Status</h3>
                    <p>{progressStatus}</p>
                  </div>
                </div>

                <div className="progress-chart-card">
                  <h3>Performance Over Attempts</h3>
                  <p>
                    Your exam scores from oldest to latest attempt.
                  </p>

                  <div className="progress-chart">
                    {progressResults.map((item, index) => {
                      const score = Math.max(
                        0,
                        Math.min(
                          100,
                          Number(item.percentage) || 0
                        )
                      );

                      return (
                        <div
                          className="progress-bar-item"
                          key={item.result_id}
                        >
                          <div className="progress-bar-value">
                            {score.toFixed(0)}%
                          </div>

                          <div className="progress-bar-track">
                            <div
                              className="progress-bar-fill"
                              style={{
                                height: `${score}%`,
                              }}
                            />
                          </div>

                          <span>Attempt {index + 1}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {previousPerformance !== null && (
                  <div className="progress-comparison">
                    <h3>Latest Attempt Comparison</h3>

                    <p>
                      Your latest score is{" "}
                      <strong>
                        {Math.abs(
                          performanceDifference
                        ).toFixed(2)}{" "}
                        percentage points
                      </strong>{" "}
                      {performanceDifference > 0
                        ? "higher"
                        : performanceDifference < 0
                        ? "lower"
                        : "the same"}{" "}
                      than your previous attempt.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <h3>No progress data available</h3>
                <p>
                  Complete an exam to start tracking your progress.
                </p>
              </div>
            )}
          </section>

          {/* PERSONALIZED RECOMMENDATIONS */}
          <section
            className="section-block"
            id="recommendations"
          >
            <div className="section-heading">
              <div>
                <h2>Personalized Recommendations</h2>
                <p>
                  Improve your learning with suggestions based on
                  your exam performance.
                </p>
              </div>
            </div>

            {recommendationsLoading ? (
              <div className="empty-state">
                <h3>Generating your recommendations...</h3>
              </div>
            ) : recommendationsError ? (
              <div className="empty-state">
                <h3>{recommendationsError}</h3>
              </div>
            ) : recommendations.length > 0 ? (
              <div className="recommendation-grid">
                {recommendations.map((item) => {
                  const score =
                    Number(item.performance_score) || 0;

                  const level =
                    score < 60
                      ? "weak"
                      : score < 80
                      ? "average"
                      : "strong";

                  const levelLabel =
                    score < 60
                      ? "Needs Improvement"
                      : score < 80
                      ? "Good Progress"
                      : "Excellent";

                  const total =
                    Number(item.total_questions) || 0;

                  const correct =
                    Number(item.correct_answers) || 0;

                  const incorrect = Math.max(
                    0,
                    total - correct
                  );

                  return (
                    <div
                      className={`recommendation-card ${level}`}
                      key={item.recommendation_id}
                    >
                      <div className="recommendation-top">
                        <div className="recommendation-icon">
                          ✦
                        </div>

                        <span
                          className={`performance-badge ${level}`}
                        >
                          {levelLabel}
                        </span>
                      </div>

                      <h3>{item.topic}</h3>

                      <p className="recommendation-level">
                        Topic Performance Analysis
                      </p>

                      <div className="performance-info">
                        <span>Overall Performance</span>
                        <strong>
                          {score.toFixed(2)}%
                        </strong>
                      </div>

                      <div className="performance-track">
                        <div
                          className={`performance-fill ${level}`}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(score, 100)
                            )}%`,
                          }}
                        />
                      </div>

                      <div className="recommendation-stats">
                        <div className="recommendation-stat">
                          <strong>{total}</strong>
                          <span>Total Questions</span>
                        </div>

                        <div className="recommendation-stat">
                          <strong>{correct}</strong>
                          <span>Correct</span>
                        </div>

                        <div className="recommendation-stat">
                          <strong>{incorrect}</strong>
                          <span>Incorrect</span>
                        </div>
                      </div>

                      <div className="recommendation-suggestion">
                        <h4>Recommended Next Step</h4>
                        <p>{item.recommendation_text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">
                <h3>No recommendations available yet.</h3>
                <p>
                  Complete an exam to receive personalized learning
                  suggestions.
                </p>
              </div>
            )}
          </section>

          {/* ANALYTICS */}
          <section className="section-block" id="analytics">
            <div className="section-heading">
              <div>
                <h2>Performance Analytics</h2>
                <p>
                  Understand your strengths and areas for improvement.
                </p>
              </div>
            </div>

            {analyticsLoading ? (
              <div className="empty-state">
                <h3>Loading performance analytics...</h3>
              </div>
            ) : analyticsError ? (
              <div className="empty-state">
                <h3>{analyticsError}</h3>
              </div>
            ) : topicAnalytics.length > 0 ? (
              <div className="course-grid">
                {topicAnalytics.map((item, index) => (
                  <div
                    className="course-card"
                    key={index}
                  >
                    <h3>{item.topic}</h3>

                    <p>
                      <strong>Total Questions:</strong>{" "}
                      {item.total_questions}
                    </p>

                    <p>
                      <strong>Correct Answers:</strong>{" "}
                      {item.correct_answers}
                    </p>

                    <p>
                      <strong>Incorrect Answers:</strong>{" "}
                      {item.incorrect_answers}
                    </p>

                    <p>
                      <strong>Marks:</strong>{" "}
                      {item.marks_obtained} / {item.total_marks}
                    </p>

                    <p>
                      <strong>Performance:</strong>{" "}
                      {Number(item.percentage).toFixed(2)}%
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h3>No analytics available yet</h3>
                <p>
                  Complete an exam to view your topic-wise performance.
                </p>
              </div>
            )}
          </section>
        </main>

        <footer className="dashboard-footer">
          © 2026 LearnSmart AI. All rights reserved.
        </footer>
      </div>
    </div>
  );
}

export default App;