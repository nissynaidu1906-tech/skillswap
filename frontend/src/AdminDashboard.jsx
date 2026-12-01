
import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5001";

function AdminDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [data, setData] = useState(null);
  const [message, setMessage] = useState("Loading dashboard...");

  useEffect(() => {
    if (user?.email) {
      loadDashboard();
    } else {
      setMessage("Please login first.");
    }
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/dashboard?email=${encodeURIComponent(user.email)}`
      );

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Access denied.");
        return;
      }

      setData(result);
      setMessage("");
    } catch (error) {
      setMessage("Could not connect to backend.");
    }
  };

  if (!user) {
    return <h2>Please login first.</h2>;
  }

  if (!data) {
    return <h2>{message}</h2>;
  }

  return (
    <div style={styles.container}>
      <h1 style={{ color: "#4f46e5" }}>Admin Dashboard</h1>
      <p>Welcome, {user.name}!</p>

      <div style={styles.cards}>
        <div style={styles.card}>
          <h2>{data.totalUsers}</h2>
          <p>Total Users</p>
        </div>

        <div style={styles.card}>
          <h2>{data.totalSkills}</h2>
          <p>Total Skills</p>
        </div>

        <div style={styles.card}>
          <h2>{data.totalRequests}</h2>
          <p>Exchange Requests</p>
        </div>

        <div style={styles.card}>
          <h2>{data.totalReviews}</h2>
          <p>Total Reviews</p>
        </div>
      </div>

      <h2>Recent Users</h2>

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>

          <tbody>
            {data.recentUsers.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td>{item.name}</td>
                <td>{item.email}</td>
                <td>{item.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Recent Exchange Requests</h2>

      {data.recentRequests.length === 0 ? (
        <p>No exchange requests yet.</p>
      ) : (
        data.recentRequests.map((item) => (
          <div key={item.id} style={styles.request}>
            <strong>Request #{item.id}</strong>
            <p>Requester: {item.requester}</p>
            <p>Teach: {item.teach}</p>
            <p>Learn: {item.learn}</p>
            <p>Status: {item.status}</p>
          </div>
        ))
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "1100px",
    margin: "35px auto",
    padding: "20px",
    fontFamily: "Arial"
  },
  cards: {
    display: "flex",
    gap: "15px",
    flexWrap: "wrap",
    margin: "25px 0"
  },
  card: {
    flex: "1 1 180px",
    background: "#eef2ff",
    padding: "20px",
    borderRadius: "10px",
    textAlign: "center"
  },
  tableWrapper: {
    overflowX: "auto"
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginBottom: "30px"
  },
  request: {
    border: "1px solid #ddd",
    padding: "15px",
    borderRadius: "8px",
    marginBottom: "12px"
  }
};

export default AdminDashboard;
