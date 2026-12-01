
import { useState } from "react";

const API_URL = "http://localhost:5001";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Request failed.");
      }

      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="login-container">
      <h1>Forgot Password?</h1>
      <p>Enter your registered email address.</p>

      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Enter your registered email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <button type="submit">
          Send Reset Link
        </button>
      </form>

      {message && <p>{message}</p>}

      <p>
        <a href="/login">Back to Login</a>
      </p>
    </div>
  );
}

export default ForgotPassword;
