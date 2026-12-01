
import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5001";

function Progress() {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [items, setItems] = useState([]);
  const [skillName, setSkillName] = useState("");
  const [percentage, setPercentage] = useState(0);
  const [message, setMessage] = useState("");

  const loadProgress = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/progress/${user.id}`
      );

      const data = await response.json();

      if (response.ok) {
        setItems(data);
      } else {
        setMessage(data.message || "Could not load progress.");
      }
    } catch (error) {
      setMessage("Could not connect to backend.");
    }
  };

  useEffect(() => {
    if (user?.id) loadProgress();
  }, []);

  const saveProgress = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!skillName.trim()) {
      setMessage("Enter a skill name.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/progress`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          user_id: user.id,
          skill_name: skillName,
          progress: Number(percentage)
        })
      });

      const data = await response.json();
      setMessage(data.message);

      if (response.ok) {
        setSkillName("");
        setPercentage(0);
        loadProgress();
      }
    } catch (error) {
      setMessage("Could not save progress.");
    }
  };

  const deleteProgress = async (id) => {
    try {
      const response = await fetch(
        `${API_URL}/api/progress/${id}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ user_id: user.id })
        }
      );

      const data = await response.json();
      setMessage(data.message);

      if (response.ok) loadProgress();
    } catch (error) {
      setMessage("Could not delete progress.");
    }
  };

  if (!user) {
    return <h2>Please login to view learning progress.</h2>;
  }

  const completed = items.filter(
    (item) => item.progress === 100
  ).length;

  return (
    <div style={styles.container}>
      <h1 style={{ color: "#4f46e5" }}>
        My Learning Progress
      </h1>

      <div style={styles.summary}>
        <div style={styles.card}>
          <h2>{items.length}</h2>
          <p>Total Skills</p>
        </div>

        <div style={styles.card}>
          <h2>{completed}</h2>
          <p>Completed Skills</p>
        </div>

        <div style={styles.card}>
          <h2>{items.length - completed}</h2>
          <p>In Progress</p>
        </div>
      </div>

      <h2>Add / Update Skill Progress</h2>

      <form onSubmit={saveProgress} style={styles.form}>
        <input
          type="text"
          placeholder="Enter skill name (e.g. React)"
          value={skillName}
          onChange={(e) => setSkillName(e.target.value)}
          style={styles.input}
          required
        />

        <label>Progress: {percentage}%</label>

        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={percentage}
          onChange={(e) => setPercentage(e.target.value)}
          style={{ width: "100%" }}
        />

        <button type="submit" style={styles.button}>
          Save Progress
        </button>
      </form>

      {message && <p>{message}</p>}

      <h2>My Skills</h2>

      {items.length === 0 ? (
        <p>No learning progress added yet.</p>
      ) : (
        items.map((item) => (
          <div key={item.id} style={styles.progressCard}>
            <div style={styles.cardHeader}>
              <h3>{item.skill_name}</h3>
              <strong>{item.progress}%</strong>
            </div>

            <div style={styles.barBackground}>
              <div
                style={{
                  ...styles.bar,
                  width: `${item.progress}%`
                }}
              />
            </div>

            <p>
              Status: {item.status}
            </p>

            <button
              onClick={() => deleteProgress(item.id)}
              style={styles.deleteButton}
            >
              Delete
            </button>
          </div>
        ))
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "900px",
    margin: "35px auto",
    padding: "20px",
    fontFamily: "Arial"
  },
  summary: {
    display: "flex",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "30px"
  },
  card: {
    flex: "1 1 150px",
    background: "#eef2ff",
    padding: "20px",
    borderRadius: "10px",
    textAlign: "center"
  },
  form: {
    background: "#f9fafb",
    padding: "20px",
    borderRadius: "10px",
    marginBottom: "30px"
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    marginBottom: "15px",
    border: "1px solid #ccc",
    borderRadius: "6px"
  },
  button: {
    background: "#4f46e5",
    color: "white",
    padding: "12px 22px",
    border: "none",
    borderRadius: "7px",
    marginTop: "15px",
    cursor: "pointer"
  },
  progressCard: {
    border: "1px solid #ddd",
    padding: "18px",
    borderRadius: "10px",
    marginBottom: "15px"
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  barBackground: {
    height: "12px",
    background: "#e5e7eb",
    borderRadius: "10px",
    overflow: "hidden"
  },
  bar: {
    height: "100%",
    background: "#4f46e5",
    borderRadius: "10px"
  },
  deleteButton: {
    background: "#dc2626",
    color: "white",
    padding: "8px 15px",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  }
};

export default Progress;
