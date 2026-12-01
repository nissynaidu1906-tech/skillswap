

import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5001";

function Ratings() {
  const storedUser = JSON.parse(
    localStorage.getItem("user") || "null"
  );

  const [reviews, setReviews] = useState([]);

  const [summary, setSummary] = useState({
    total_reviews: 0,
    average_rating: 0
  });

  const [requestId, setRequestId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // LOAD REVIEWS
  const loadReviews = async () => {
    if (!storedUser?.id) return;

    try {
      const response = await fetch(
        `${API_URL}/api/reviews/${storedUser.id}`
      );

      const data = await response.json();

      if (response.ok) {
        setReviews(data.reviews || []);

        setSummary(data.summary || {
          total_reviews: 0,
          average_rating: 0
        });
      } else {
        setMessage(data.message || "Could not load reviews.");
      }
    } catch (error) {
      setMessage("Could not connect to backend.");
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  // SUBMIT REVIEW
  const submitReview = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!storedUser?.id) {
      setMessage("Please login first.");
      return;
    }

    if (!requestId || Number(requestId) <= 0) {
      setMessage("Please enter a valid exchange request ID.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/reviews`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          request_id: Number(requestId),
          reviewer_id: storedUser.id,
          rating: Number(rating),
          comment
        })
      });

      const data = await response.json();

      setMessage(data.message || "Review submitted.");

      if (response.ok) {
        setRequestId("");
        setRating(5);
        setComment("");

        await loadReviews();
      }

    } catch (error) {
      setMessage("Could not submit review.");
    } finally {
      setLoading(false);
    }
  };

  if (!storedUser) {
    return (
      <h2>Please login to view Ratings & Reviews.</h2>
    );
  }

  return (
    <div style={pageStyle}>

      <h1 style={{ color: "#4f46e5" }}>
        ⭐ Ratings & Reviews
      </h1>

      <p>
        Share your experience with other SkillSwap learners.
      </p>

      {/* RATING SUMMARY */}
      <div style={summaryStyle}>
        <h2>
          ⭐ {Number(summary.average_rating || 0).toFixed(1)} / 5
        </h2>

        <p>
          {summary.total_reviews} Total Reviews
        </p>
      </div>

      {/* WRITE REVIEW */}
      <h2>Write a Review</h2>

      <p>
        You can review an exchange only after it is marked Completed.
      </p>

      <form onSubmit={submitReview}>

        <label>Exchange Request ID</label>

        <input
          type="number"
          placeholder="Enter completed exchange request ID"
          value={requestId}
          onChange={(e) => setRequestId(e.target.value)}
          required
          min="1"
          style={inputStyle}
        />

        <label>Choose your rating</label>

        <select
          value={rating}
          onChange={(e) => setRating(e.target.value)}
          style={inputStyle}
        >
          <option value="5">⭐⭐⭐⭐⭐ - Excellent</option>
          <option value="4">⭐⭐⭐⭐ - Very Good</option>
          <option value="3">⭐⭐⭐ - Good</option>
          <option value="2">⭐⭐ - Fair</option>
          <option value="1">⭐ - Poor</option>
        </select>

        <label>Your Comment</label>

        <textarea
          placeholder="Write your experience..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows="4"
          style={inputStyle}
        />

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Submitting..." : "Submit Review"}
        </button>

      </form>

      {message && (
        <p style={{ marginTop: "15px" }}>
          {message}
        </p>
      )}

      <hr style={{ margin: "30px 0" }} />

      {/* REVIEWS RECEIVED */}
      <h2>Reviews Received</h2>

      {reviews.length === 0 ? (
        <p>No reviews yet.</p>
      ) : (
        reviews.map((review) => (
          <div key={review.id} style={reviewCardStyle}>

            <h3>{review.reviewer_name}</h3>

            <p style={{ color: "#f59e0b" }}>
              {"⭐".repeat(review.rating)}
            </p>

            <p>
              {review.comment || "No written comment."}
            </p>

            <small>{review.created_at}</small>

          </div>
        ))
      )}

    </div>
  );
}

// STYLES

const pageStyle = {
  maxWidth: "850px",
  width: "92%",
  margin: "40px auto",
  padding: "25px",
  fontFamily: "Arial",
  background: "white",
  borderRadius: "12px",
  boxShadow: "0 4px 15px rgba(0,0,0,0.06)"
};

const summaryStyle = {
  background: "#eef2ff",
  padding: "20px",
  borderRadius: "10px",
  margin: "25px 0"
};

const inputStyle = {
  display: "block",
  width: "100%",
  padding: "12px",
  margin: "10px 0 18px",
  boxSizing: "border-box",
  border: "1px solid #ccc",
  borderRadius: "6px"
};

const buttonStyle = {
  background: "#4f46e5",
  color: "white",
  padding: "12px 25px",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer"
};

const reviewCardStyle = {
  border: "1px solid #ddd",
  padding: "18px",
  borderRadius: "10px",
  marginBottom: "15px",
  background: "#fff"
};

export default Ratings;
