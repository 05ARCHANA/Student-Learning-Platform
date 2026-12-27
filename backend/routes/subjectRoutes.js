const express = require("express");
const router = express.Router();

const {
    getAllSubjects,
    createSubject,
    updateSubject,
    deleteSubject,
    getTopicsBySubject,
    createTopic,
    updateTopic,
    deleteTopic
} = require("../controllers/subjectController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// View subjects - All roles
router.get(
    "/",
    verifyToken,
    authorizeRole("student", "instructor", "admin"),
    getAllSubjects
);

// Create subject - Admin only
router.post(
    "/",
    verifyToken,
    authorizeRole("admin"),
    createSubject
);

// Update subject - Admin only
router.put(
    "/:subject_id",
    verifyToken,
    authorizeRole("admin"),
    updateSubject
);

// Delete subject - Admin only
router.delete(
    "/:subject_id",
    verifyToken,
    authorizeRole("admin"),
    deleteSubject
);

// View topics of a subject - All roles
router.get(
    "/:subject_id/topics",
    verifyToken,
    authorizeRole("student", "instructor", "admin"),
    getTopicsBySubject
);

// Create topic - Admin only
router.post(
    "/topics",
    verifyToken,
    authorizeRole("admin"),
    createTopic
);

// Update topic - Admin only
router.put(
    "/topics/:topic_id",
    verifyToken,
    authorizeRole("admin"),
    updateTopic
);

// Delete topic - Admin only
router.delete(
    "/topics/:topic_id",
    verifyToken,
    authorizeRole("admin"),
    deleteTopic
);

module.exports = router;
