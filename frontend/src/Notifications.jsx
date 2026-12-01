
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5001";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [message, setMessage] = useState("Loading notifications...");

  const user = JSON.parse(localStorage.getItem("user") || "null");

  useEffect(() => {
    if (!user?.id) {
      setMessage("Please login to view notifications.");
      return;
    }

    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${user.id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load notifications.");
      }

      setNotifications(data);
      setMessage(data.length === 0 ? "No notifications yet." : "");
    } catch (error) {
      setMessage(error.message || "Could not connect to backend.");
    }
  }

  async function markAsRead(id) {
    try {
      const response = await fetch(
        `${API_URL}/api/notifications/${id}/read`,
        { method: "PATCH" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update notification.");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, is_read: 1 } : item
        )
      );
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div>
      <h2>My Notifications</h2>

      {message && <p>{message}</p>}

      {notifications.map((item) => (
        <div
          key={item.id}
          style={{
            border: "1px solid #ccc",
            padding: "12px",
            marginBottom: "10px",
            borderRadius: "8px",
            background: item.is_read ? "#f5f5f5" : "#e8f4ff"
          }}
        >
          <p>{item.message}</p>

          <small>
            {item.created_at}
            {" | "}
            {item.is_read ? "Read" : "Unread"}
          </small>

          {!item.is_read && (
            <button onClick={() => markAsRead(item.id)}>
              Mark as Read
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default Notifications;
