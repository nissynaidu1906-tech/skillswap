

import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";

const API_URL = "http://localhost:5001";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [message, setMessage] = useState("");

  async function handleReset(event) {
    event.preventDefault();
    setMessage("");

    if (!token) {
      setMessage("Invalid reset link.");
      return;
    }

    if (newPassword.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed.");
      }

      setMessage(data.message);
      setNewPassword("");
      setConfirmPassword("");

    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="login-container">
      <h1>Reset Password</h1>
      <p>Enter your new password below.</p>

      <form onSubmit={handleReset}>

        <div className="password-field">
          <input
            type={showNew ? "text" : "password"}
            placeholder="New Password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
          />

          <button
            type="button"
            onClick={() => setShowNew(!showNew)}
          >
            {showNew ? "Hide" : "Show"}
          </button>
        </div>

        <div className="password-field">
          <input
            type={showConfirm ? "text" : "password"}
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />

          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
          >
            {showConfirm ? "Hide" : "Show"}
          </button>
        </div>

        <button type="submit">
          Reset Password
        </button>
      </form>

      {message && <p>{message}</p>}

      <p>
        <Link to="/login">Back to Login</Link>
      </p>
    </div>
  );
}

export default ResetPassword;
