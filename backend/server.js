const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
require("dotenv").config();
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 5001;

// Add role column if it does not exist
const userColumns = db.prepare("PRAGMA table_info(users)").all();

if (!userColumns.some((column) => column.name === "role")) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'");
}

// Make the configured account an admin
if (process.env.ADMIN_EMAIL) {
  db.prepare(`
    UPDATE users
    SET role = 'admin'
    WHERE LOWER(email) = LOWER(?)
  `).run(process.env.ADMIN_EMAIL.trim());
}

// Check admin account
const checkAdmin = process.env.ADMIN_EMAIL
  ? db.prepare(`
      SELECT id, email, role
      FROM users
      WHERE LOWER(email) = LOWER(?)
    `).get(process.env.ADMIN_EMAIL.trim())
  : undefined;

console.log("ADMIN ACCOUNT CHECK:", checkAdmin);

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// PROFILE PICTURE UPLOAD SETUP
const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.use("/uploads", express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    cb(
      null,
      `profile-${req.params.id}-${Date.now()}${extension}`
    );
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    cb(null, true);
  }
});

// PASSWORD RESET TABLE
db.exec(`
  CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL
  )
`);

// NOTIFICATION FUNCTION
function createNotification(userId, message) {
  if (!userId) return;

  db.prepare(`
    INSERT INTO notifications (user_id, message)
    VALUES (?, ?)
  `).run(userId, message);
}

// TEST BACKEND
app.get("/", (req, res) => {
  res.send("SkillSwap Backend is Running!");
});

// REGISTER
app.post("/api/register", (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill in all fields."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const existing = db.prepare(
      "SELECT id FROM users WHERE email = ?"
    ).get(cleanEmail);

    if (existing) {
      return res.status(409).json({
        message: "Email already registered."
      });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const result = db.prepare(`
      INSERT INTO users (name, email, password)
      VALUES (?, ?, ?)
    `).run(name.trim(), cleanEmail, hashedPassword);

    res.status(201).json({
      message: "Registration successful!",
      userId: result.lastInsertRowid
    });

  } catch (error) {
    console.error("Register error:", error);

    res.status(500).json({
      message: "Registration failed."
    });
  }
});

// LOGIN
app.post("/api/login", (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter email and password."
      });
    }

    const user = db.prepare(
      "SELECT * FROM users WHERE email = ?"
    ).get(email.trim().toLowerCase());

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    let matches = false;

    try {
      matches = bcrypt.compareSync(password, user.password);
    } catch {
      matches = false;
    }

    // Upgrade old plain-text passwords
    if (!matches && user.password === password) {
      const hash = bcrypt.hashSync(password, 10);

      db.prepare(
        "UPDATE users SET password = ? WHERE id = ?"
      ).run(hash, user.id);

      matches = true;
    }

    if (!matches) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    res.json({
      message: "Login successful!",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        profile_picture: user.profile_picture || null,
        role: user.role || "user"
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Login failed."
    });
  }
});

// ADD SKILLS
app.post("/api/skills", (req, res) => {
  try {
    const { teach, learn, user_id, category } = req.body;

    if (!teach || !learn || !user_id) {
      return res.status(400).json({
        message: "Please provide all required fields."
      });
    }

    const allowedCategories = [
      "Programming",
      "Design",
      "Languages",
      "Music",
      "Business",
      "Other"
    ];

    const selectedCategory = allowedCategories.includes(category)
      ? category
      : "Other";

    const result = db.prepare(`
      INSERT INTO skills (teach, learn, user_id, category)
      VALUES (?, ?, ?, ?)
    `).run(
      teach.trim(),
      learn.trim(),
      user_id,
      selectedCategory
    );

    res.status(201).json({
      message: "Skill added successfully!",
      skillId: result.lastInsertRowid
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not add skill."
    });
  }
});

// GET SKILLS FOR EXPLORE
app.get("/api/skills", (req, res) => {
  try {
    const skills = db.prepare(`
      SELECT
        skills.id,
        skills.teach,
        skills.learn,
        skills.user_id,
        users.name AS user_name
      FROM skills
      LEFT JOIN users ON skills.user_id = users.id
      ORDER BY skills.id DESC
    `).all();

    res.json(skills);

  } catch (error) {
    console.error("Get skills error:", error);

    res.status(500).json({
      message: "Could not load skills."
    });
  }
});

// SEND EXCHANGE REQUEST
app.post("/api/requests", (req, res) => {
  try {
    const { skill_id, user_id } = req.body;

    if (!skill_id || !user_id) {
      return res.status(400).json({
        message: "Skill ID and user ID are required."
      });
    }

    const skill = db.prepare(
      "SELECT * FROM skills WHERE id = ?"
    ).get(skill_id);

    if (!skill) {
      return res.status(404).json({
        message: "Skill not found."
      });
    }

    const requester = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(user_id);

    if (!requester) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    if (Number(skill.user_id) === Number(user_id)) {
      return res.status(400).json({
        message: "You cannot request your own skill."
      });
    }

    const existing = db.prepare(`
      SELECT id FROM requests
      WHERE skill_id = ? AND user_id = ? AND status = 'Pending'
    `).get(skill_id, user_id);

    if (existing) {
      return res.status(409).json({
        message: "You have already sent a pending request for this skill."
      });
    }

    const result = db.prepare(`
      INSERT INTO requests (skill_id, user_id, message, status)
      VALUES (?, ?, ?, 'Pending')
    `).run(skill_id, user_id, "I want to exchange skills!");

    if (skill.user_id) {
      createNotification(
        skill.user_id,
        "Someone has sent you a new skill exchange request!"
      );
    }

    res.status(201).json({
      message: "Request sent successfully!",
      requestId: result.lastInsertRowid
    });

  } catch (error) {
    console.error("Send request error:", error);

    res.status(500).json({
      message: "Could not send request."
    });
  }
});
// ===============================
// GET ALL REQUESTS
// ===============================

app.get("/api/requests", (req, res) => {
  try {
    const requests = db.prepare(`
      SELECT
        requests.id,
        requests.skill_id,
        requests.user_id,
        requests.message,
        requests.status,
        skills.teach,
        skills.learn,
        skills.user_id AS skill_owner_id,
        users.name AS requester_name
      FROM requests
      LEFT JOIN skills ON requests.skill_id = skills.id
      LEFT JOIN users ON requests.user_id = users.id
      ORDER BY requests.id DESC
    `).all();

    res.json(requests);

  } catch (error) {
    console.error("Get requests error:", error);

    res.status(500).json({
      message: "Could not load requests."
    });
  }
});

// ===============================
// ACCEPT OR REJECT REQUEST
// ===============================

app.patch("/api/requests/:id", (req, res) => {
  try {
    const { status, owner_id } = req.body;

    if (!["Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Accepted or Rejected."
      });
    }

    if (!owner_id) {
      return res.status(400).json({
        message: "Skill owner ID is required."
      });
    }

    const request = db.prepare(`
      SELECT
        requests.*,
        skills.user_id AS skill_owner_id
      FROM requests
      JOIN skills ON requests.skill_id = skills.id
      WHERE requests.id = ?
    `).get(req.params.id);

    if (!request) {
      return res.status(404).json({
        message: "Request not found."
      });
    }

    if (Number(request.skill_owner_id) !== Number(owner_id)) {
      return res.status(403).json({
        message: "Only the skill owner can accept or reject this request."
      });
    }

    if (request.status !== "Pending") {
      return res.status(400).json({
        message: "This request has already been handled."
      });
    }

    db.prepare(`
      UPDATE requests
      SET status = ?
      WHERE id = ?
    `).run(status, req.params.id);

    createNotification(
      request.user_id,
      `Your skill exchange request has been ${status.toLowerCase()}.`
    );

    res.json({
      message: `Request ${status.toLowerCase()} successfully!`
    });

  } catch (error) {
    console.error("Update request error:", error);

    res.status(500).json({
      message: "Could not update request."
    });
  }
});

// ===============================
// MY SENT REQUESTS
// ===============================

app.get("/api/my-requests/:userId", (req, res) => {
  try {
    const requests = db.prepare(`
      SELECT
        requests.id,
        requests.skill_id,
        requests.user_id,
        requests.message,
        requests.status,
        skills.teach,
        skills.learn
      FROM requests
      LEFT JOIN skills ON requests.skill_id = skills.id
      WHERE requests.user_id = ?
      ORDER BY requests.id DESC
    `).all(req.params.userId);

    res.json(requests);

  } catch (error) {
    console.error("My requests error:", error);

    res.status(500).json({
      message: "Could not load your requests."
    });
  }
});

// ===============================
// GET USER PROFILE
// ===============================

app.get("/api/profile/:id", (req, res) => {
  try {
    const user = db.prepare(`
      SELECT id, name, email, profile_picture
      FROM users
      WHERE id = ?
    `).get(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.json(user);

  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      message: "Could not load profile."
    });
  }
});

// ===============================
// UPLOAD PROFILE PICTURE
// ===============================

app.post(
  "/api/profile/:id/picture",
  upload.single("profilePicture"),
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please select a picture."
        });
      }

      const user = db.prepare(
        "SELECT profile_picture FROM users WHERE id = ?"
      ).get(req.params.id);

      if (!user) {
        fs.unlinkSync(req.file.path);

        return res.status(404).json({
          message: "User not found."
        });
      }

      const imagePath = `/uploads/${req.file.filename}`;

      db.prepare(`
        UPDATE users
        SET profile_picture = ?
        WHERE id = ?
      `).run(imagePath, req.params.id);

      // Delete the previous uploaded picture
      if (user.profile_picture) {
        const oldPath = path.join(
          __dirname,
          user.profile_picture.replace(/^\/uploads\//, "uploads/")
        );

        if (
          oldPath.startsWith(uploadDir + path.sep) &&
          fs.existsSync(oldPath)
        ) {
          fs.unlinkSync(oldPath);
        }
      }

      res.json({
        message: "Profile picture uploaded successfully!",
        profile_picture: imagePath
      });

    } catch (error) {
      console.error("Picture upload error:", error);

      res.status(500).json({
        message: "Could not upload profile picture."
      });
    }
  }
);

// ===============================
// UPDATE PROFILE
// ===============================

app.put("/api/profile/:id", (req, res) => {
  try {
    const { name, email } = req.body;
    const userId = req.params.id;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const duplicate = db.prepare(`
      SELECT id FROM users
      WHERE email = ? AND id != ?
    `).get(cleanEmail, userId);

    if (duplicate) {
      return res.status(409).json({
        message: "Email already belongs to another account."
      });
    }

    const result = db.prepare(`
      UPDATE users SET name = ?, email = ?
      WHERE id = ?
    `).run(name.trim(), cleanEmail, userId);

    if (!result.changes) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.json({
      message: "Profile updated successfully!",
      user: {
        id: Number(userId),
        name: name.trim(),
        email: cleanEmail
      }
    });

  } catch (error) {
    console.error("Profile error:", error);

    res.status(500).json({
      message: "Could not update profile."
    });
  }
});

// ===============================
// CHANGE PASSWORD
// ===============================

app.put("/api/change-password/:id", (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        message: "Enter your current password and a new password of at least 6 characters."
      });
    }

    const user = db.prepare(
      "SELECT * FROM users WHERE id = ?"
    ).get(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    let matches = false;

    try {
      matches = bcrypt.compareSync(currentPassword, user.password);
    } catch {
      matches = user.password === currentPassword;
    }

    if (!matches) {
      return res.status(401).json({
        message: "Current password is incorrect."
      });
    }

    const hash = bcrypt.hashSync(newPassword, 10);

    db.prepare(
      "UPDATE users SET password = ? WHERE id = ?"
    ).run(hash, req.params.id);

    res.json({
      message: "Password changed successfully!"
    });

  } catch (error) {
    console.error("Change password error:", error);

    res.status(500).json({
      message: "Could not change password."
    });
  }
});

// ===============================
// FORGOT PASSWORD
// ===============================

app.post("/api/forgot-password", (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = db.prepare(
      "SELECT id FROM users WHERE email = ?"
    ).get(cleanEmail);

    if (!user) {
      return res.status(404).json({
        message: "Email is not registered."
      });
    }

    const token = crypto.randomBytes(32).toString("hex");

    const expiresAt = new Date(
      Date.now() + 15 * 60 * 1000
    ).toISOString();

    db.prepare(
      "DELETE FROM password_resets WHERE email = ?"
    ).run(cleanEmail);

    db.prepare(`
      INSERT INTO password_resets (email, token, expires_at)
      VALUES (?, ?, ?)
    `).run(cleanEmail, token, expiresAt);

    res.json({
      message: "Reset token generated. Use it on the reset password page.",
      token
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    res.status(500).json({
      message: "Could not process password reset."
    });
  }
});
// ===============================
// RESET PASSWORD
// ===============================

app.post("/api/reset-password", (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        message: "A valid token and password of at least 6 characters are required."
      });
    }

    const reset = db.prepare(
      "SELECT * FROM password_resets WHERE token = ?"
    ).get(token);

    if (!reset) {
      return res.status(400).json({
        message: "Invalid reset token."
      });
    }

    if (new Date(reset.expires_at).getTime() < Date.now()) {
      db.prepare(
        "DELETE FROM password_resets WHERE token = ?"
      ).run(token);

      return res.status(400).json({
        message: "Reset token expired. Please try again."
      });
    }

    const hash = bcrypt.hashSync(newPassword, 10);

    db.prepare(
      "UPDATE users SET password = ? WHERE email = ?"
    ).run(hash, reset.email);

    db.prepare(
      "DELETE FROM password_resets WHERE token = ?"
    ).run(token);

    res.json({
      message: "Password reset successfully!"
    });

  } catch (error) {
    console.error("Reset password error:", error);

    res.status(500).json({
      message: "Could not reset password."
    });
  }
});

// ===============================
// GET NOTIFICATIONS
// ===============================

app.get("/api/notifications/:userId", (req, res) => {
  try {
    const notifications = db.prepare(`
      SELECT * FROM notifications
      WHERE user_id = ?
      ORDER BY id DESC
    `).all(req.params.userId);

    res.json(notifications);

  } catch (error) {
    console.error("Notifications error:", error);

    res.status(500).json({
      message: "Could not load notifications."
    });
  }
});

// ===============================
// MARK NOTIFICATION AS READ
// ===============================

app.patch("/api/notifications/:id/read", (req, res) => {
  try {
    const result = db.prepare(`
      UPDATE notifications
      SET is_read = 1
      WHERE id = ?
    `).run(req.params.id);

    if (!result.changes) {
      return res.status(404).json({
        message: "Notification not found."
      });
    }

    res.json({
      message: "Notification marked as read."
    });

  } catch (error) {
    console.error("Mark read error:", error);

    res.status(500).json({
      message: "Could not update notification."
    });
  }
});

// ===============================
// UPLOAD ERROR HANDLER
// ===============================

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      message: error.code === "LIMIT_FILE_SIZE"
        ? "Image must be smaller than 5 MB."
        : error.message
    });
  }

  if (error) {
    return res.status(400).json({
      message: error.message
    });
  }

  next();
});

// ===============================
// ADD A REVIEW
// ===============================

app.post("/api/reviews", (req, res) => {
  try {
    const { requestId, reviewerId, rating, comment } = req.body;

    if (!requestId || !reviewerId || !Number.isInteger(Number(rating)) ||
        Number(rating) < 1 || Number(rating) > 5) {
      return res.status(400).json({
        message: "Please provide a valid request and a rating from 1 to 5."
      });
    }

    const request = db.prepare(`
      SELECT
        r.id,
        r.user_id AS requester_id,
        r.status,
        s.user_id AS owner_id
      FROM requests r
      JOIN skills s ON r.skill_id = s.id
      WHERE r.id = ?
    `).get(requestId);

    if (!request) {
      return res.status(404).json({
        message: "Request not found."
      });
    }

    if (request.status !== "Accepted") {
      return res.status(400).json({
        message: "Reviews are available only for accepted exchanges."
      });
    }

    const reviewer = Number(reviewerId);
    let revieweeId;

    if (reviewer === request.requester_id) {
      revieweeId = request.owner_id;
    } else if (reviewer === request.owner_id) {
      revieweeId = request.requester_id;
    } else {
      return res.status(403).json({
        message: "You are not part of this exchange."
      });
    }

    if (!revieweeId || reviewer === revieweeId) {
      return res.status(400).json({
        message: "This exchange cannot be reviewed."
      });
    }

    db.prepare(`
      INSERT INTO reviews
      (request_id, reviewer_id, reviewee_id, rating, comment)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      requestId,
      reviewer,
      revieweeId,
      Number(rating),
      comment?.trim() || ""
    );

    res.json({
      message: "Review submitted successfully!"
    });

  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "You have already reviewed this exchange."
      });
    }

    console.error(error);

    res.status(500).json({
      message: "Could not submit review."
    });
  }
});

// ===============================
// GET REVIEWS FOR A USER
// ===============================

app.get("/api/reviews/:userId", (req, res) => {
  try {
    const reviews = db.prepare(`
      SELECT
        reviews.id,
        reviews.rating,
        reviews.comment,
        reviews.created_at,
        users.name AS reviewer_name
      FROM reviews
      JOIN users ON reviews.reviewer_id = users.id
      WHERE reviews.reviewee_id = ?
      ORDER BY reviews.created_at DESC
    `).all(req.params.userId);

    const summary = db.prepare(`
      SELECT
        COUNT(*) AS totalReviews,
        ROUND(AVG(rating), 1) AS averageRating
      FROM reviews
      WHERE reviewee_id = ?
    `).get(req.params.userId);

    res.json({ reviews, summary });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not load reviews."
    });
  }
});

// ===============================
// RATINGS & REVIEWS API
// ===============================

// Submit a review
app.post("/api/reviews", (req, res) => {
  try {
    const { request_id, reviewer_id, rating, comment } = req.body;

    if (!request_id || !reviewer_id || !rating) {
      return res.status(400).json({
        message: "Please provide request, reviewer and rating."
      });
    }

    if (!Number.isInteger(Number(rating)) ||
        Number(rating) < 1 || Number(rating) > 5) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5."
      });
    }

    const request = db.prepare(`
      SELECT r.id, r.user_id AS requester_id,
             s.user_id AS owner_id, r.status
      FROM requests r
      JOIN skills s ON s.id = r.skill_id
      WHERE r.id = ?
    `).get(request_id);

    if (!request) {
      return res.status(404).json({
        message: "Exchange request not found."
      });
    }

    if (request.status !== "Completed") {
      return res.status(400).json({
        message: "You can review only completed exchanges."
      });
    }

    if (Number(reviewer_id) !== request.requester_id) {
      return res.status(403).json({
        message: "Only the person who sent the request can review this exchange."
      });
    }

    if (!request.owner_id || request.owner_id === request.requester_id) {
      return res.status(400).json({
        message: "This exchange cannot be reviewed."
      });
    }

    db.prepare(`
      INSERT INTO reviews
      (request_id, reviewer_id, reviewee_id, rating, comment)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      request_id,
      reviewer_id,
      request.owner_id,
      Number(rating),
      comment || ""
    );

    res.json({
      message: "Review submitted successfully!"
    });

  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "You have already reviewed this exchange."
      });
    }

    console.error(error);

    res.status(500).json({
      message: "Could not submit review."
    });
  }
});

// Get reviews for a user
app.get("/api/reviews/:userId", (req, res) => {
  try {
    const reviews = db.prepare(`
      SELECT reviews.*, users.name AS reviewer_name
      FROM reviews
      JOIN users ON users.id = reviews.reviewer_id
      WHERE reviews.reviewee_id = ?
      ORDER BY reviews.created_at DESC
    `).all(req.params.userId);

    const summary = db.prepare(`
      SELECT
        COUNT(*) AS total_reviews,
        ROUND(AVG(rating), 1) AS average_rating
      FROM reviews
      WHERE reviewee_id = ?
    `).get(req.params.userId);

    res.json({ reviews, summary });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not load reviews."
    });
  }
});

// ===============================
// CHAT SYSTEM API
// ===============================

// Get chat partners
app.get("/api/chats/:userId", (req, res) => {
  try {
    const chats = db.prepare(`
      SELECT
        r.id AS request_id,
        CASE
          WHEN r.user_id = ? THEN s.user_id
          ELSE r.user_id
        END AS partner_id,
        CASE
          WHEN r.user_id = ? THEN owner.name
          ELSE requester.name
        END AS partner_name
      FROM requests r
      JOIN skills s ON s.id = r.skill_id
      JOIN users requester ON requester.id = r.user_id
      JOIN users owner ON owner.id = s.user_id
      WHERE r.status = 'Accepted'
        AND (r.user_id = ? OR s.user_id = ?)
      ORDER BY r.id DESC
    `).all(
      req.params.userId,
      req.params.userId,
      req.params.userId,
      req.params.userId
    );

    res.json(chats);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not load chats."
    });
  }
});
// Get messages for an exchange
app.get("/api/messages/:requestId", (req, res) => {
  try {
    const { userId } = req.query;

    const exchange = db.prepare(`
      SELECT r.id
      FROM requests r
      JOIN skills s ON s.id = r.skill_id
      WHERE r.id = ?
        AND r.status = 'Accepted'
        AND (r.user_id = ? OR s.user_id = ?)
    `).get(req.params.requestId, userId, userId);

    if (!exchange) {
      return res.status(403).json({
        message: "You cannot access this conversation."
      });
    }

    const messages = db.prepare(`
      SELECT m.*, u.name AS sender_name
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      WHERE m.request_id = ?
      ORDER BY m.created_at ASC, m.id ASC
    `).all(req.params.requestId);

    res.json(messages);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not load messages."
    });
  }
});

// Send a message
app.post("/api/messages", (req, res) => {
  try {
    const { request_id, sender_id, message } = req.body;

    if (!request_id || !sender_id || !message?.trim()) {
      return res.status(400).json({
        message: "Please enter a message."
      });
    }

    const exchange = db.prepare(`
      SELECT r.user_id AS requester_id, s.user_id AS owner_id
      FROM requests r
      JOIN skills s ON s.id = r.skill_id
      WHERE r.id = ? AND r.status = 'Accepted'
    `).get(request_id);

    if (!exchange) {
      return res.status(404).json({
        message: "Accepted exchange not found."
      });
    }

    let receiver_id;

    if (Number(sender_id) === exchange.requester_id) {
      receiver_id = exchange.owner_id;
    } else if (Number(sender_id) === exchange.owner_id) {
      receiver_id = exchange.requester_id;
    } else {
      return res.status(403).json({
        message: "You are not part of this exchange."
      });
    }

    db.prepare(`
      INSERT INTO messages
      (request_id, sender_id, receiver_id, message)
      VALUES (?, ?, ?, ?)
    `).run(request_id, sender_id, receiver_id, message.trim());

    res.json({
      message: "Message sent successfully!"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not send message."
    });
  }
});

// ===============================
// LEARNING PROGRESS API
// ===============================

// Get user's learning progress
app.get("/api/progress/:userId", (req, res) => {
  try {
    const progress = db.prepare(`
      SELECT *
      FROM learning_progress
      WHERE user_id = ?
      ORDER BY updated_at DESC
    `).all(req.params.userId);

    res.json(progress);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not load learning progress."
    });
  }
});

// Add or update learning progress
app.post("/api/progress", (req, res) => {
  try {
    const { user_id, skill_name, progress } = req.body;

    if (!user_id || !skill_name?.trim() ||
        progress === undefined) {
      return res.status(400).json({
        message: "Please provide user, skill and progress."
      });
    }

    const percentage = Number(progress);

    if (!Number.isInteger(percentage) ||
        percentage < 0 || percentage > 100) {
      return res.status(400).json({
        message: "Progress must be between 0 and 100."
      });
    }

    const user = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(user_id);

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    const status =
      percentage === 100 ? "Completed" : "In Progress";

    db.prepare(`
      INSERT INTO learning_progress
      (user_id, skill_name, progress, status, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, skill_name)
      DO UPDATE SET
        progress = excluded.progress,
        status = excluded.status,
        updated_at = CURRENT_TIMESTAMP
    `).run(user_id, skill_name.trim(), percentage, status);

    res.json({
      message: "Learning progress saved successfully!",
      status
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not save learning progress."
    });
  }
});

// Delete a learning progress item
app.delete("/api/progress/:id", (req, res) => {
  try {
    const { user_id } = req.body;

    const result = db.prepare(`
      DELETE FROM learning_progress
      WHERE id = ? AND user_id = ?
    `).run(req.params.id, user_id);

    if (!result.changes) {
      return res.status(404).json({
        message: "Progress item not found."
      });
    }

    res.json({
      message: "Progress item deleted."
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not delete progress."
    });
  }
});

// ===============================
// ADMIN DASHBOARD API
// ===============================

app.get("/api/admin/dashboard", (req, res) => {
  try {
    const { email } = req.query;

    const admin = db.prepare(`
      SELECT id, name, email, role
      FROM users
      WHERE email = ? AND role = 'admin'
    `).get(email?.toLowerCase());

    if (!admin) {
      return res.status(403).json({
        message: "Access denied. Admin account required."
      });
    }

    const totalUsers = db.prepare(
      "SELECT COUNT(*) AS count FROM users"
    ).get().count;

    const totalSkills = db.prepare(
      "SELECT COUNT(*) AS count FROM skills"
    ).get().count;

    const totalRequests = db.prepare(
      "SELECT COUNT(*) AS count FROM requests"
    ).get().count;

    const totalReviews = db.prepare(
      "SELECT COUNT(*) AS count FROM reviews"
    ).get().count;

    const recentUsers = db.prepare(`
      SELECT id, name, email, role
      FROM users
      ORDER BY id DESC
      LIMIT 10
    `).all();

    const recentRequests = db.prepare(`
      SELECT
        requests.id,
        requester.name AS requester,
        skills.teach,
        skills.learn,
        requests.status
      FROM requests
      LEFT JOIN users AS requester
        ON requests.user_id = requester.id
      LEFT JOIN skills
        ON requests.skill_id = skills.id
      ORDER BY requests.id DESC
      LIMIT 10
    `).all();

    res.json({
      totalUsers,
      totalSkills,
      totalRequests,
      totalReviews,
      recentUsers,
      recentRequests
    });

  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      message: "Could not load admin dashboard."
    });
  }
});

// =====================================
// COMPLETE SKILL EXCHANGE
// =====================================

app.patch("/api/requests/:id/complete", (req, res) => {
  try {
    const requestId = req.params.id;
    const { user_id } = req.body;

    const request = db.prepare(`
      SELECT
        requests.id,
        requests.user_id,
        requests.status,
        skills.user_id AS skill_owner_id
      FROM requests
      JOIN skills ON skills.id = requests.skill_id
      WHERE requests.id = ?
    `).get(requestId);

    if (!request) {
      return res.status(404).json({
        message: "Exchange request not found."
      });
    }

    if (
      Number(user_id) !== Number(request.user_id) &&
      Number(user_id) !== Number(request.skill_owner_id)
    ) {
      return res.status(403).json({
        message: "You are not part of this exchange."
      });
    }

    if (request.status !== "Accepted") {
      return res.status(400).json({
        message: "Only accepted exchanges can be completed."
      });
    }

    db.prepare(`
      UPDATE requests
      SET status = 'Completed'
      WHERE id = ?
    `).run(requestId);

    res.json({
      message: "Skill exchange completed successfully!"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Could not complete skill exchange."
    });
  }
});

// ===============================
// START SERVER
// ===============================

app.listen(PORT, () => {
  console.log(
    `SkillSwap Backend running at http://localhost:${PORT}`
  );
});
