


import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./App.css";

const API_URL = "http://localhost:5001";

function Explore() {
  const [skills, setSkills] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [message, setMessage] = useState("");
  const [loadingId, setLoadingId] = useState(null);

  const user = JSON.parse(localStorage.getItem("user") || "null");

  useEffect(() => {
    loadSkills();
  }, []);

  async function loadSkills() {
    try {
      const response = await fetch(`${API_URL}/api/skills`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load skills.");
      }

      setSkills(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function sendRequest(skillId) {
    if (!user?.id) {
      setMessage("Please login before sending a request.");
      return;
    }

    try {
      setLoadingId(skillId);
      setMessage("");

      const response = await fetch(`${API_URL}/api/requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          skill_id: skillId,
          user_id: user.id
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not send request.");
      }

      setMessage("Request sent successfully!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingId(null);
    }
  }

  const filteredSkills = skills.filter((skill) => {
    const matchesSearch =
      `${skill.teach} ${skill.learn} ${skill.user_name || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || skill.category === category;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="container">
      <h1>Explore Skills</h1>
      <p>Find people to exchange skills with!</p>

      <input
        type="text"
        placeholder="Search skills or member name..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="All">All Categories</option>
        <option value="Programming">Programming</option>
        <option value="Design">Design</option>
        <option value="Languages">Languages</option>
        <option value="Music">Music</option>
        <option value="Business">Business</option>
        <option value="Other">Other</option>
      </select>

      {message && <p>{message}</p>}

      {!user && (
        <p>
          Please <Link to="/login">login</Link> to send requests.
        </p>
      )}

      {filteredSkills.length === 0 && (
        <p>No skills found.</p>
      )}

      <div className="skills-container">
        {filteredSkills.map((skill) => (
          <div className="skill-card" key={skill.id}>
            <h3>{skill.user_name || "SkillSwap Member"}</h3>

            <p>
              <strong>Category:</strong> {skill.category || "Other"}
            </p>

            <p>
              <strong>Can Teach:</strong> {skill.teach}
            </p>

            <p>
              <strong>Wants to Learn:</strong> {skill.learn}
            </p>

            {Number(skill.user_id) === Number(user?.id) ? (
              <p>Your own skill listing</p>
            ) : (
              <button
                type="button"
                disabled={loadingId !== null}
                onClick={() => sendRequest(skill.id)}
              >
                {loadingId === skill.id
                  ? "Sending..."
                  : "Send Request"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Explore;
