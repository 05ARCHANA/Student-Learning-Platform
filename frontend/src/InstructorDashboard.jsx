import { useEffect, useState } from "react";
import API from "./services/api";

function InstructorDashboard({ user, onLogout }) {
    // Light and dark theme
  const [theme, setTheme] = useState(
    () => localStorage.getItem("instructor-theme") || "light"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("instructor-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((previous) =>
      previous === "light" ? "dark" : "light"
    );
  };
  const [courses, setCourses] = useState([]);
  const [exams, setExams] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [showSavedQuestions, setShowSavedQuestions] = useState(false);
  const [materials, setMaterials] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [creating, setCreating] = useState(false);
  const [publishingExamId, setPublishingExamId] = useState(null);

  // Course form
  const [courseName, setCourseName] = useState("");
  const [description, setDescription] = useState("");

  // Material form
  const [materialCourse, setMaterialCourse] = useState("");
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialFile, setMaterialFile] = useState(null);

  // Manual question form
  const [questionCourse, setQuestionCourse] = useState("");
  const [topic, setTopic] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("A");
  const [explanation, setExplanation] = useState("");
  const [difficulty, setDifficulty] = useState("Easy");

  // AI question generation
  const [aiCourse, setAiCourse] = useState("");
  const [aiMaterials, setAiMaterials] = useState([]);
  const [aiMaterial, setAiMaterial] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiDifficulty, setAiDifficulty] = useState("Medium");
  const [aiQuestionCount, setAiQuestionCount] = useState(5);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [approvedQuestions, setApprovedQuestions] = useState({});
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiSaving, setAiSaving] = useState(false);

  // Exam form
  const [examCourse, setExamCourse] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [examDescription, setExamDescription] = useState("");
  const [duration, setDuration] = useState(30);
  const [selectedQuestions, setSelectedQuestions] = useState({});
  const [questionMarks, setQuestionMarks] = useState({});

  // Fetch dashboard data
  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        courseResponse,
        examResponse,
        questionResponse
      ] = await Promise.all([
        API.get("/courses/my-courses"),
        API.get("/exams/my-exams"),
        API.get("/questions/my-questions")
      ]);

      const courseData = courseResponse.data;
      const examData = examResponse.data;
      const questionData = questionResponse.data;

      setCourses(
        Array.isArray(courseData)
          ? courseData
          : courseData.courses || courseData.my_courses || []
      );

      setExams(
        Array.isArray(examData)
          ? examData
          : examData.exams || examData.my_exams || []
      );

      setQuestions(
  Array.isArray(questionData)
    ? questionData
    : questionData.questions || []
);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load instructor dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

// Delete Course
const handleDeleteCourse = async (courseId, courseName) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${courseName}"?`
  );

  if (!confirmed) return;

  try {
    setError("");
    setMessage("");

    await API.delete(`/courses/${courseId}`);

    setMessage("Course deleted successfully!");
    await fetchDashboard();
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to delete course."
    );
  }
};

  // Fetch materials for upload section
  useEffect(() => {
    const fetchMaterials = async () => {
      if (!materialCourse) {
        setMaterials([]);
        return;
      }

      try {
        const response = await API.get(
          `/materials/course/${materialCourse}`
        );

        setMaterials(response.data.materials || []);
      } catch (err) {
        setMaterials([]);
        setError(
          err.response?.data?.message ||
          "Unable to load learning materials."
        );
      }
    };

    fetchMaterials();
  }, [materialCourse]);

  // Fetch materials for AI generation
  useEffect(() => {
    const fetchAiMaterials = async () => {
      setAiMaterials([]);
      setAiMaterial("");
      setGeneratedQuestions([]);
      setApprovedQuestions({});

      if (!aiCourse) return;

      try {
        const response = await API.get(
          `/materials/course/${aiCourse}`
        );

        setAiMaterials(response.data.materials || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load materials for AI generation."
        );
      }
    };

    fetchAiMaterials();
  }, [aiCourse]);

  // Create course
  const handleCreateCourse = async (event) => {
    event.preventDefault();

    try {
      setCreating(true);
      setError("");
      setMessage("");

      await API.post("/courses", {
        course_name: courseName,
        description
      });

      setMessage("Course created successfully!");

      setCourseName("");
      setDescription("");

      await fetchDashboard();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create course."
      );
    } finally {
      setCreating(false);
    }
  };

  // Upload learning material
  const handleUploadMaterial = async (event) => {
    event.preventDefault();

    if (!materialFile) {
      setError("Please select a file.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setMessage("");

      const formData = new FormData();

      formData.append("course_id", materialCourse);
      formData.append("material_title", materialTitle);
      formData.append("description", materialDescription);
      formData.append("file", materialFile);

      await API.post("/materials/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      setMessage("Learning material uploaded successfully!");

      setMaterialTitle("");
      setMaterialDescription("");
      setMaterialFile(null);

      event.target.reset();

      const response = await API.get(
        `/materials/course/${materialCourse}`
      );

      setMaterials(response.data.materials || []);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to upload learning material."
      );
    } finally {
      setCreating(false);
    }
  };

  // Generate AI questions
  const handleGenerateQuestions = async (event) => {
    event.preventDefault();

    if (!aiCourse || !aiMaterial) {
      setError("Please select a course and learning material.");
      return;
    }

    try {
      setAiGenerating(true);
      setError("");
      setMessage("");

      setGeneratedQuestions([]);
      setApprovedQuestions({});

      const response = await API.post(
        "/ai-questions/generate",
        {
          course_id: Number(aiCourse),
          material_id: Number(aiMaterial),
          topic: aiTopic,
          difficulty: aiDifficulty,
          numberOfQuestions: Number(aiQuestionCount)
        }
      );

      setGeneratedQuestions(response.data.questions || []);

      setMessage(
        `${response.data.total_questions} AI questions generated successfully. Review and approve them below.`
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to generate questions. Please try again."
      );
    } finally {
      setAiGenerating(false);
    }
  };

  // Select or deselect generated question
  const toggleApprovedQuestion = (index) => {
    setApprovedQuestions((previous) => ({
      ...previous,
      [index]: !previous[index]
    }));
  };

  // Save instructor-approved questions
  const handleSaveApprovedQuestions = async () => {
    const selected = generatedQuestions.filter(
      (_, index) => approvedQuestions[index]
    );

    if (selected.length === 0) {
      setError("Please approve at least one generated question.");
      return;
    }

    try {
      setAiSaving(true);
      setError("");
      setMessage("");

      await API.post("/ai-questions/save-approved", {
        course_id: Number(aiCourse),
        topic: aiTopic || "General",
        questions: selected
      });

      setMessage(
        `${selected.length} approved questions saved successfully to your Question Bank!`
      );

      setGeneratedQuestions([]);
      setApprovedQuestions({});

      await fetchDashboard();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save approved questions."
      );
    } finally {
      setAiSaving(false);
    }
  };

  // Create manual question
  const handleCreateQuestion = async (event) => {
    event.preventDefault();

    try {
      setCreating(true);
      setError("");
      setMessage("");

      await API.post("/questions", {
        course_id: Number(questionCourse),
        topic,
        question_text: questionText,
        option_a: optionA,
        option_b: optionB,
        option_c: optionC,
        option_d: optionD,
        correct_answer: correctAnswer,
        explanation,
        difficulty
      });

      setMessage("Question added successfully!");

      setTopic("");
      setQuestionText("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setOptionD("");
      setCorrectAnswer("A");
      setExplanation("");
      setDifficulty("Easy");

      await fetchDashboard();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create question."
      );
    } finally {
      setCreating(false);
    }
  };

  // Select or deselect exam question
  const toggleQuestion = (questionId) => {
    setSelectedQuestions((previous) => ({
      ...previous,
      [questionId]: !previous[questionId]
    }));
  };

  // Create exam
  const handleCreateExam = async (event) => {
    event.preventDefault();

    const selected = questions
      .filter(
        (question) =>
          Number(question.course_id) === Number(examCourse) &&
          selectedQuestions[question.question_id]
      )
      .map((question) => ({
        question_id: Number(question.question_id),
        marks: Number(questionMarks[question.question_id] || 1)
      }));

    if (selected.length === 0) {
      setError("Select at least one question.");
      return;
    }

    if (
      selected.some(
        (question) =>
          !Number.isInteger(question.marks) || question.marks <= 0
      )
    ) {
      setError("Each question must have positive whole-number marks.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setMessage("");

      await API.post("/exams", {
        course_id: Number(examCourse),
        exam_title: examTitle,
        description: examDescription,
        duration_minutes: Number(duration),
        questions: selected
      });

      setMessage("Exam created successfully! It is currently a Draft.");

      setExamTitle("");
      setExamDescription("");
      setDuration(30);
      setSelectedQuestions({});
      setQuestionMarks({});

      await fetchDashboard();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create exam."
      );
    } finally {
      setCreating(false);
    }
  };

  // Download material
  const handleDownload = async (material) => {
    try {
      const response = await API.get(
        `/materials/${material.material_id}/download`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(
        new Blob([response.data])
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = material.file_name;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

    } catch (err) {
      setError("Unable to download material.");
    }
  };

    // Delete Learning Material
  const handleDeleteMaterial = async (material) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${material.material_title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await API.delete(`/materials/${material.material_id}`);

      setMessage("Learning material deleted successfully!");

      const response = await API.get(`/materials/course/${materialCourse}`);
      setMaterials(response.data.materials || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete learning material."
      );
    }
  };

// Publish Exam
const handlePublishExam = async (exam) => {
  const confirmed = window.confirm(
    `Publish "${exam.exam_title}"? Students enrolled in this course will be able to access it.`
  );

  if (!confirmed) return;

  try {
    setError("");
    setMessage("");
    setPublishingExamId(exam.exam_id);

    const response = await API.put(`/exams/${exam.exam_id}/publish`);

    setMessage(response.data?.message || "Exam published successfully!");
    await fetchDashboard();
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to publish exam."
    );
  } finally {
    setPublishingExamId(null);
  }
};

// Delete Exam
const handleDeleteExam = async (exam) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${exam.exam_title}"?`
  );

  if (!confirmed) return;

  try {
    setError("");
    setMessage("");

    await API.delete(`/exams/${exam.exam_id}`);

    setMessage("Exam deleted successfully!");
    await fetchDashboard();
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to delete exam."
    );
  }
};

  const courseQuestions = questions.filter(
    (question) =>
      Number(question.course_id) === Number(examCourse)
  );

  return (
    <div className="dashboard-layout">

      <aside className="sidebar">
        <h2>LearnSmart AI</h2>
        <p>Instructor Portal</p>

        <nav>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            Dashboard
          </button>

          <button onClick={() => document.getElementById("create-course")?.scrollIntoView({ behavior: "smooth" })}>
            Create Course
          </button>

          <button onClick={() => document.getElementById("upload-material")?.scrollIntoView({ behavior: "smooth" })}>
            Upload Materials
          </button>

          <button onClick={() => document.getElementById("ai-generation")?.scrollIntoView({ behavior: "smooth" })}>
            AI Question Generator
          </button>

          <button onClick={() => document.getElementById("question-bank")?.scrollIntoView({ behavior: "smooth" })}>
            Question Bank
          </button>

          <button onClick={() => document.getElementById("create-exam")?.scrollIntoView({ behavior: "smooth" })}>
            Create Exam
          </button>

          <button onClick={() => document.getElementById("my-courses")?.scrollIntoView({ behavior: "smooth" })}>
            My Courses
          </button>

          <button onClick={() => document.getElementById("my-exams")?.scrollIntoView({ behavior: "smooth" })}>
            My Exams
          </button>
        </nav>

        <button onClick={onLogout}>Logout</button>
      </aside>

      <main className="dashboard-main">

        <header className="topbar">
          <div>
            <h2>Instructor Dashboard</h2>
            <p>Manage courses, materials and assessments.</p>
          </div>
          <div className="profile-area">
            <button
              className="theme-toggle"
              onClick={toggleTheme}
            >
              {theme === "light" ? "🌙 Dark Mode" : "☀️ Light Mode"}
            </button>

            <div className="profile-avatar">
              {user.full_name?.charAt(0).toUpperCase()}
            </div>

            <div>
              <h4>{user.full_name}</h4>
              <span>Instructor</span>
            </div>
          </div>
        </header>

        <div className="dashboard-content">

          {loading ? (
            <h3>Loading instructor dashboard...</h3>
          ) : (
            <>

              {error && (
                <p className="error-message">{error}</p>
              )}

              {message && (
                <p className="message">{message}</p>
              )}

              {/* STATISTICS */}

              <section className="stats-grid">
                <div className="stat-card">
                  <h3>My Courses</h3>
                  <h1>{courses.length}</h1>
                </div>

                <div className="stat-card">
                  <h3>My Exams</h3>
                  <h1>{exams.length}</h1>
                </div>

                <div className="stat-card">
                  <h3>Question Bank</h3>
                  <h1>{questions.length}</h1>
                </div>
              </section>

              {/* CREATE COURSE */}

              <section className="section-block" id="create-course">
                <div className="section-heading">
                  <div>
                    <h2>Create New Course</h2>
                    <p>Add a course to your teaching portfolio.</p>
                  </div>
                </div>

                <form onSubmit={handleCreateCourse}>
                  <div className="form-group">
                    <label>Course Name</label>
                    <input
                      value={courseName}
                      onChange={(e) => setCourseName(e.target.value)}
                      required
                      placeholder="Enter course name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows="3"
                      placeholder="Enter course description"
                    />
                  </div>

                  <button type="submit" disabled={creating}>
                    {creating ? "Creating..." : "Create Course"}
                  </button>
                </form>
              </section>

              {/* UPLOAD MATERIAL */}

              <section className="section-block" id="upload-material">
                <div className="section-heading">
                  <div>
                    <h2>Upload Learning Materials</h2>
                    <p>Share study resources with enrolled students.</p>
                  </div>
                </div>

                <form onSubmit={handleUploadMaterial}>
                  <div className="form-group">
                    <label>Select Course</label>
                    <select
                      value={materialCourse}
                      onChange={(e) => setMaterialCourse(e.target.value)}
                      required
                    >
                      <option value="">Choose a course</option>

                      {courses.map((course) => (
                        <option key={course.course_id} value={course.course_id}>
                          {course.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Material Title</label>
                    <input
                      value={materialTitle}
                      onChange={(e) => setMaterialTitle(e.target.value)}
                      required
                      placeholder="Enter material title"
                    />
                  </div>

                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      value={materialDescription}
                      onChange={(e) => setMaterialDescription(e.target.value)}
                      rows="3"
                      placeholder="Enter description"
                    />
                  </div>

                  <div className="form-group">
                    <label>Select File (PDF, DOC, DOCX, PPT, PPTX)</label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.ppt,.pptx"
                      onChange={(e) => setMaterialFile(e.target.files[0])}
                      required
                    />
                  </div>

                  <button type="submit" disabled={creating}>
                    {creating ? "Uploading..." : "Upload Material"}
                  </button>
                </form>

                {materialCourse && (
                  <>
                    <h3 style={{ marginTop: "25px" }}>
                      Uploaded Materials
                    </h3>

                    {materials.length === 0 ? (
                      <p>No materials uploaded for this course.</p>
                    ) : (
                      <div className="course-grid">
                       {materials.map((material) => (
  <div className="course-card" key={material.material_id}>
    <h3>{material.material_title}</h3>
    <p>{material.file_name}</p>

    <button
      type="button"
      onClick={() => handleDownload(material)}
    >
      Download
    </button>

    <button
      type="button"
      onClick={() => handleDeleteMaterial(material)}
      style={{
        backgroundColor: "#dc2626",
        color: "white",
        marginLeft: "10px"
      }}
    >
      Delete Material
    </button>
  </div>
))}                      </div>
                    )}
                  </>
                )}
              </section>

              {/* AI QUESTION GENERATOR */}

              <section className="section-block" id="ai-generation">
                <div className="section-heading">
                  <div>
                    <h2>AI Question Generator</h2>
                    <p>Generate MCQs automatically from your uploaded learning materials.</p>
                  </div>
                </div>

                <form onSubmit={handleGenerateQuestions}>

                  <div className="form-group">
                    <label>Select Course</label>
                    <select
                      value={aiCourse}
                      onChange={(e) => setAiCourse(e.target.value)}
                      required
                    >
                      <option value="">Choose a course</option>

                      {courses.map((course) => (
                        <option key={course.course_id} value={course.course_id}>
                          {course.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Select Learning Material</label>
                    <select
                      value={aiMaterial}
                      onChange={(e) => setAiMaterial(e.target.value)}
                      required
                      disabled={!aiCourse || aiMaterials.length === 0}
                    >
                      <option value="">Choose uploaded material</option>

                      {aiMaterials.map((material) => (
                        <option
                          key={material.material_id}
                          value={material.material_id}
                        >
                          {material.material_title}
                        </option>
                      ))}
                    </select>

                    {aiCourse && aiMaterials.length === 0 && (
                      <p>No learning materials available for this course.</p>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Topic (Optional)</label>
                    <input
                      value={aiTopic}
                      onChange={(e) => setAiTopic(e.target.value)}
                      placeholder="Example: Supervised Learning"
                    />
                  </div>

                  <div className="form-group">
                    <label>Difficulty</label>
                    <select
                      value={aiDifficulty}
                      onChange={(e) => setAiDifficulty(e.target.value)}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Number of Questions (1–20)</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={aiQuestionCount}
                      onChange={(e) => setAiQuestionCount(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={aiGenerating || !aiCourse || !aiMaterial}
                  >
                    {aiGenerating ? "Generating Questions..." : "Generate AI Questions"}
                  </button>

                </form>

                {generatedQuestions.length > 0 && (
                  <div style={{ marginTop: "30px" }}>

                    <h3>
                      Generated Questions ({generatedQuestions.length})
                    </h3>

                    <p>
                      Review the questions and select the ones you approve.
                    </p>

                    {generatedQuestions.map((question, index) => (
                      <div
                        className="course-card"
                        key={index}
                        style={{ marginBottom: "18px" }}
                      >
                        <label style={{ display: "flex", gap: "10px" }}>
                          <input
                            type="checkbox"
                            checked={!!approvedQuestions[index]}
                            onChange={() => toggleApprovedQuestion(index)}
                          />

                          <strong>
                            Question {index + 1}: {question.question_text}
                          </strong>
                        </label>

                        <div style={{ marginTop: "15px" }}>
                          <p>A. {question.option_a}</p>
                          <p>B. {question.option_b}</p>
                          <p>C. {question.option_c}</p>
                          <p>D. {question.option_d}</p>

                          <p>
                            <strong>Correct Answer:</strong>{" "}
                            {question.correct_answer}
                          </p>

                          <p>
                            <strong>Explanation:</strong>{" "}
                            {question.explanation || "Not provided"}
                          </p>

                          <p>
                            <strong>Difficulty:</strong>{" "}
                            {question.difficulty}
                          </p>
                        </div>
                      </div>
                    ))}

                    <p>
                      Approved Questions:{" "}
                      {Object.values(approvedQuestions).filter(Boolean).length}
                    </p>

                    <button
                      type="button"
                      onClick={handleSaveApprovedQuestions}
                      disabled={
                        aiSaving ||
                        Object.values(approvedQuestions).filter(Boolean).length === 0
                      }
                    >
                      {aiSaving ? "Saving..." : "Save Approved Questions"}
                    </button>

                  </div>
                )}
              </section>

              {/* QUESTION BANK */}

              <section className="section-block" id="question-bank">
                <div className="section-heading">
                  <div>
                    <h2>Question Bank</h2>
                    <p>Create multiple-choice questions manually or use AI-generated questions.</p>
                  </div>
                </div>

                <form onSubmit={handleCreateQuestion}>
                  <div className="form-group">
                    <label>Select Course</label>
                    <select
                      value={questionCourse}
                      onChange={(e) => setQuestionCourse(e.target.value)}
                      required
                    >
                      <option value="">Choose a course</option>

                      {courses.map((course) => (
                        <option key={course.course_id} value={course.course_id}>
                          {course.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Topic</label>
                    <input
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      required
                      placeholder="Example: Java OOP"
                    />
                  </div>

                  <div className="form-group">
                    <label>Question</label>
                    <textarea
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      required
                      rows="3"
                      placeholder="Enter your question"
                    />
                  </div>

                  <div className="form-group">
                    <label>Option A</label>
                    <input value={optionA} onChange={(e) => setOptionA(e.target.value)} required />
                  </div>

                  <div className="form-group">
                    <label>Option B</label>
                    <input value={optionB} onChange={(e) => setOptionB(e.target.value)} required />
                  </div>

                  <div className="form-group">
                    <label>Option C</label>
                    <input value={optionC} onChange={(e) => setOptionC(e.target.value)} required />
                  </div>

                  <div className="form-group">
                    <label>Option D</label>
                    <input value={optionD} onChange={(e) => setOptionD(e.target.value)} required />
                  </div>

                  <div className="form-group">
                    <label>Correct Answer</label>
                    <select
                      value={correctAnswer}
                      onChange={(e) => setCorrectAnswer(e.target.value)}
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Explanation</label>
                    <textarea
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                      rows="2"
                    />
                  </div>

                  <div className="form-group">
                    <label>Difficulty</label>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>

                  <button type="submit" disabled={creating}>
                    {creating ? "Adding..." : "Add Question"}
                  </button>
                </form>

              <div style={{ marginTop: "25px", marginBottom: "15px" }}>
  <button
    type="button"
    className="saved-questions-toggle"
    onClick={() => setShowSavedQuestions((prev) => !prev)}
  >
    {showSavedQuestions
      ? "Hide Saved Questions"
      : `View Saved Questions (${questions.length})`}
  </button>
</div>

{showSavedQuestions && (
  questions.length === 0 ? (
    <p>No questions saved yet.</p>
  ) : (
    <div className="course-grid">
      {questions.map((question) => (
        <div
          className="course-card"
          key={question.question_id}
        >
          <h3>{question.question_text}</h3>
          <p>Topic: {question.topic}</p>
          <p>Difficulty: {question.difficulty}</p>
          <span>Question ID: {question.question_id}</span>
        </div>
      ))}
    </div>
  )
)}
              </section>

              {/* CREATE EXAM */}

              <section className="section-block" id="create-exam">
                <div className="section-heading">
                  <div>
                    <h2>Create Exam</h2>
                    <p>Select saved questions to build an assessment.</p>
                  </div>
                </div>

                <form onSubmit={handleCreateExam}>
                  <div className="form-group">
                    <label>Select Course</label>
                    <select
                      value={examCourse}
                      onChange={(e) => {
                        setExamCourse(e.target.value);
                        setSelectedQuestions({});
                        setQuestionMarks({});
                      }}
                      required
                    >
                      <option value="">Choose a course</option>

                      {courses.map((course) => (
                        <option key={course.course_id} value={course.course_id}>
                          {course.course_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Exam Title</label>
                    <input
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      required
                      placeholder="Enter exam title"
                    />
                  </div>

                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      value={examDescription}
                      onChange={(e) => setExamDescription(e.target.value)}
                      rows="2"
                    />
                  </div>

                  <div className="form-group">
                    <label>Duration (minutes)</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      required
                    />
                  </div>

                  <h3>Select Questions</h3>

                  {!examCourse ? (
                    <p>Select a course first.</p>
                  ) : courseQuestions.length === 0 ? (
                    <p>No questions available for this course. Add questions to the question bank first.</p>
                  ) : (
                    courseQuestions.map((question) => (
                      <div
                        key={question.question_id}
                        className="course-card"
                        style={{ marginBottom: "12px" }}
                      >
                        <label style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                          <input
                            type="checkbox"
                            checked={!!selectedQuestions[question.question_id]}
                            onChange={() => toggleQuestion(question.question_id)}
                          />

                          <strong>{question.question_text}</strong>
                        </label>

                        <p>Question ID: {question.question_id}</p>

                        {selectedQuestions[question.question_id] && (
                          <div className="form-group">
                            <label>Marks</label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={questionMarks[question.question_id] || 1}
                              onChange={(e) =>
                                setQuestionMarks((previous) => ({
                                  ...previous,
                                  [question.question_id]: Number(e.target.value)
                                }))
                              }
                            />
                          </div>
                        )}
                      </div>
                    ))
                  )}

                  <p>
                    Selected Questions:{" "}
                    {Object.values(selectedQuestions).filter(Boolean).length}
                  </p>

                  <button
                    type="submit"
                    disabled={creating || !examCourse || courseQuestions.length === 0}
                  >
                    {creating ? "Creating..." : "Create Exam"}
                  </button>
                </form>
              </section>

              {/* MY COURSES */}

              <section className="section-block" id="my-courses">
                <div className="section-heading">
                  <div>
                    <h2>My Courses</h2>
                    <p>Courses created by you.</p>
                  </div>

                  <button onClick={fetchDashboard}>
                    Refresh
                  </button>
                </div>

                {courses.length === 0 ? (
                  <p>No courses created yet.</p>
                ) : (
                  <div className="course-grid">
                    {courses.map((course) => (
  <div className="course-card" key={course.course_id}>
    <h3>{course.course_name}</h3>

    <p>{course.description || "No description available."}</p>

    <span>Course ID: {course.course_id}</span>

    <br />

    <button
      type="button"
      onClick={() =>
        handleDeleteCourse(course.course_id, course.course_name)
      }
      style={{
        backgroundColor: "#dc2626",
        color: "white",
        marginTop: "12px"
      }}
    >
      Delete Course
    </button>
  </div>
))}
                  </div>
                )}
              </section>

              {/* MY EXAMS */}

              <section className="section-block" id="my-exams">
                <div className="section-heading">
                  <div>
                    <h2>My Exams</h2>
                    <p>Assessments created by you.</p>
                  </div>
                </div>

                {exams.length === 0 ? (
                  <p>No exams created yet.</p>
                ) : (
                  <div className="course-grid">
                   {exams.map((exam) => (
  <div className="course-card" key={exam.exam_id}>
    <h3>{exam.exam_title}</h3>

    <p>Status: {exam.status || "Draft"}</p>

    <p>Total Marks: {exam.total_marks ?? "--"}</p>

    {exam.status === "Draft" && (
      <button
        type="button"
        onClick={() => handlePublishExam(exam)}
        disabled={publishingExamId === exam.exam_id}
        style={{
          backgroundColor: "#16a34a",
          color: "white",
          marginTop: "12px",
          marginRight: "10px",
          opacity: publishingExamId === exam.exam_id ? 0.7 : 1
        }}
      >
        {publishingExamId === exam.exam_id ? "Publishing..." : "Publish Exam"}
      </button>
    )}

    {exam.status === "Published" && (
      <p style={{ color: "#15803d", fontWeight: 600 }}>✓ Published</p>
    )}

    <button
      type="button"
      onClick={() => handleDeleteExam(exam)}
      style={{
        backgroundColor: "#dc2626",
        color: "white",
        marginTop: "12px"
      }}
    >
      Delete Exam
    </button>
  </div>
))}
                  </div>
                )}
              </section>

            </>
          )}

        </div>
      </main>
    </div>
  );
}

export default InstructorDashboard;