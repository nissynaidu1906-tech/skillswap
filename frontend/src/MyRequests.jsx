


import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API_URL from "./api";




function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState("Loading your requests...");
  const [loadingId, setLoadingId] = useState(null);

  useEffect(() => {
    async function fetchMyRequests() {
      try {
        const user = JSON.parse(
          localStorage.getItem("user") || "null"
        );

        if (!user || !user.id) {
          setMessage("Please login to view your requests.");
          return;
        }

        const response = await fetch(
          `${API_URL}/api/my-requests/${user.id}`
        );

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message || "Could not load requests.");
          return;
        }

        setRequests(data);

        setMessage(
          data.length === 0
            ? "You have not sent any requests yet."
            : ""
        );
      } catch (error) {
        console.error(error);
        setMessage("Could not connect to backend.");
      }
    }

    fetchMyRequests();
  }, []);

  // COMPLETE EXCHANGE
  async function completeExchange(requestId) {
    try {
      const user = JSON.parse(
        localStorage.getItem("user") || "null"
      );

      if (!user || !user.id) {
        setMessage("Please login first.");
        return;
      }

      setLoadingId(requestId);
      setMessage("");

      const response = await fetch(
        `${API_URL}/api/requests/${requestId}/complete`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            user_id: user.id
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || "Could not complete exchange."
        );
        return;
      }

      setRequests((previousRequests) =>
        previousRequests.map((request) =>
          request.id === requestId
            ? { ...request, status: "Completed" }
            : request
        )
      );

      setMessage(
        data.message || "Skill exchange completed successfully!"
      );

    } catch (error) {
      console.error(error);
      setMessage("Could not connect to backend.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="my-requests">
      <h1>My Exchange Requests</h1>

      <Link to="/">Home</Link>
      {" | "}
      <Link to="/explore">Explore Skills</Link>
      {" | "}
      <Link to="/dashboard">Dashboard</Link>

      {message && <p>{message}</p>}

      {requests.map((request) => (
        <div
          key={request.id}
          className="skill-card"
          style={{
            margin: "20px 0",
            padding: "20px",
            border: "1px solid #ccc",
            borderRadius: "10px"
          }}
        >
          <h3>Skill Exchange Request</h3>

          <p>
            <strong>Can Teach:</strong> {request.teach}
          </p>

          <p>
            <strong>Wants to Learn:</strong> {request.learn}
          </p>

          <p>
            <strong>Message:</strong> {request.message}
          </p>

          <p>
            <strong>Status:</strong>{" "}
            {request.status || "Pending"}
          </p>

          {request.status === "Accepted" && (
            <button
              onClick={() => completeExchange(request.id)}
              disabled={loadingId === request.id}
            >
              {loadingId === request.id
                ? "Completing..."
                : "Complete Exchange"}
            </button>
          )}

          {request.status === "Completed" && (
            <p
              style={{
                color: "green",
                fontWeight: "bold"
              }}
            >
              Exchange Completed!
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export default MyRequests;
