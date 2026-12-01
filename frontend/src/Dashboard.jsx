
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

const API_URL = "http://localhost:5001";

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  const [teachSkill, setTeachSkill] = useState("");
  const [learnSkill, setLearnSkill] = useState("");
  const [category, setCategory] = useState("Other");
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    loadRequests();
  }, []);

  const logout = () => {
    localStorage.removeItem("user");
    setUser(null);
    navigate("/login");
  };

  const saveSkills = async (e) => {
    e.preventDefault();

    if (!teachSkill.trim() || !learnSkill.trim()) {
      setMessage("Please enter both skills.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/skills`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teach: teachSkill,
          learn: learnSkill,
          user_id: user.id,
          category: category
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not save skills.");
        return;
      }

      setMessage("Skills saved successfully!");
      setTeachSkill("");
      setLearnSkill("");
      setCategory("Other");
      loadRequests();
    } catch {
      setMessage("Could not connect to backend.");
    }
  };

  const loadRequests = async () => {
    try {
      const response = await fetch(`${API_URL}/api/requests`);
      const data = await response.json();

      if (!response.ok) {
        setMessage("Could not load requests.");
        return;
      }

      const myRequests = data.filter(
        (request) =>
          Number(request.skill_owner_id) === Number(user.id)
      );

      setRequests(myRequests);
    } catch {
      setMessage("Could not load requests.");
    }
  };

  const updateRequest = async (requestId, status) => {
    try {
      const response = await fetch(
        `${API_URL}/api/requests/${requestId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            owner_id: user.id
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not update request.");
        return;
      }

      setMessage(`Request ${status.toLowerCase()} successfully!`);
      loadRequests();
    } catch {
      setMessage("Could not connect to backend.");
    }
  };

  if (!user) {
    return <h2>Please log in.</h2>;
  }

  return (
    <div className="dashboard-container">

      <div className="dashboard-header">
        <div>
          <h1>SkillSwap Dashboard</h1>
          <p>Welcome, {user.name}!</p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="logout-btn"
        >
          Logout
        </button>
      </div>

      <hr />

      <h2>My Skills</h2>

      <form onSubmit={saveSkills}>
        <input
          type="text"
          placeholder="Skills I can teach"
          value={teachSkill}
          onChange={(e) => setTeachSkill(e.target.value)}
        />

        <input
          type="text"
          placeholder="Skills I want to learn"
          value={learnSkill}
          onChange={(e) => setLearnSkill(e.target.value)}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="Programming">Programming</option>
          <option value="Design">Design</option>
          <option value="Languages">Languages</option>
          <option value="Music">Music</option>
          <option value="Business">Business</option>
          <option value="Other">Other</option>
        </select>

        <button type="submit">Save Skills</button>
      </form>

      {message && <p>{message}</p>}

      <hr />

      <h2>Incoming Exchange Requests</h2>

      <button type="button" onClick={loadRequests}>
        Refresh Requests
      </button>

      {requests.length === 0 ? (
        <p>No incoming requests yet.</p>
      ) : (
        requests.map((request) => (
          <div className="request-card" key={request.id}>
            <h3>
              {request.requester_name || "A user"} sent a request
            </h3>

            <p>Teach: {request.teach}</p>
            <p>Learn: {request.learn}</p>

            <p>
              Status: <strong>{request.status}</strong>
            </p>

            {request.status === "Pending" && (
              <div>
                <button
                  type="button"
                  onClick={() =>
                    updateRequest(request.id, "Accepted")
                  }
                >
                  Accept
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateRequest(request.id, "Rejected")
                  }
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))
      )}

      <hr />

      <h2>Quick Links</h2>

      <p><Link to="/explore">Explore Skills</Link></p>
      <p><Link to="/my-requests">My Exchange Requests</Link></p>
      <p><Link to="/profile">My Profile</Link></p>
      <p><Link to="/change-password">Change Password</Link></p>
      <p><Link to="/notifications">Notifications</Link></p>

    </div>
  );
}

export default Dashboard;
