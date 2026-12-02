
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate
} from "react-router-dom";

import API_URL from "./api";

import Login from "./Login";
import Register from "./Register";
import Dashboard from "./Dashboard.jsx";
import Explore from "./Explore";
import MyRequests from "./MyRequests";
import Profile from "./Profile";
import ChangePassword from "./ChangePassword";
import ForgotPassword from "./ForgotPassword";
import ResetPassword from "./ResetPassword";
import Notifications from "./Notifications";
import Ratings from "./Ratings";
import Chat from "./Chat";
import Progress from "./Progress";
import AdminDashboard from "./AdminDashboard";

// COMMON NAVBAR
function Navbar() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "null");

  function logout() {
    localStorage.removeItem("user");
    alert("Logged out successfully!");
    navigate("/login");
  }

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <h2>SkillSwap</h2>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/explore">Explore Skills</Link>
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/my-requests">My Requests</Link>
        <Link to="/profile">Profile</Link>
        <Link to="/notifications">Notifications</Link>
        <Link to="/ratings">Ratings</Link>
        <Link to="/chat">Chat</Link>
        <Link to="/progress">Progress</Link>
        <Link to="/change-password">Change Password</Link>
        <Link to="/forgot-password">Forgot Password</Link>
        <Link to="/reset-password">Reset Password</Link>
        <Link to="/admin">Admin</Link>

        {!user ? (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        ) : (
          <button type="button" onClick={logout}>
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}

// HOME PAGE
function Home() {
  return (
    <div className="App">
      <section className="hero">
        <h1>Welcome to SkillSwap</h1>
        <p>Learn Skills. Share Knowledge.</p>

        <Link to="/explore">
          <button>Explore Skills</button>
        </Link>

        <Link to="/register">
          <button>Create Account</button>
        </Link>
      </section>

      <section id="skills" className="skills">
        <h2>Popular Skills</h2>

        <div className="skill-container">
          <div className="skill-card">
            <h3>Web Development</h3>
            <p>Learn HTML, CSS and React.</p>
          </div>

          <div className="skill-card">
            <h3>Python</h3>
            <p>Learn programming with Python.</p>
          </div>

          <div className="skill-card">
            <h3>Graphic Design</h3>
            <p>Learn creative design skills.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

// FOOTER
function Footer() {
  return (
    <footer className="footer">
      <h2>SkillSwap</h2>
      <p>Learn Skills. Share Knowledge.</p>
      <p>Connect with learners and share what you know.</p>
      <p>© 2026 SkillSwap. All rights reserved.</p>
    </footer>
  );
}

// CHECK BACKEND
async function checkBackend() {
  try {
    const response = await fetch(`${API_URL}/api/skills`);

    if (!response.ok) {
      throw new Error("Backend error");
    }

    alert("Backend connected successfully!");
  } catch (error) {
    alert("Could not connect to backend.");
  }
}

// MAIN APP
function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <button
        type="button"
        onClick={checkBackend}
        className="backend-btn"
      >
        Check Backend
      </button>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/my-requests" element={<MyRequests />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/change-password" element={<ChangePassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/ratings" element={<Ratings />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
