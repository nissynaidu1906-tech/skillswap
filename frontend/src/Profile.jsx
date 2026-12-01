
import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5001";

function Profile() {
  const storedUser = JSON.parse(localStorage.getItem("user") || "null");

  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [picture, setPicture] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!storedUser?.id) {
      setMessage("Please login first.");
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/api/profile/${storedUser.id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Could not load profile.");
        return res.json();
      })
      .then((data) => {
        setUser(data);
        setName(data.name);
        setEmail(data.email);

        if (data.profile_picture) {
          setPreview(`${API_URL}${data.profile_picture}`);
        }
      })
      .catch((error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, []);

  const handlePictureChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please select a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be smaller than 5 MB.");
      return;
    }

    setPicture(file);
    setPreview(URL.createObjectURL(file));
    setMessage("");
  };

  const uploadPicture = async () => {
    if (!picture) {
      setMessage("Please choose a picture first.");
      return;
    }

    const formData = new FormData();
    formData.append("profilePicture", picture);

    try {
      const response = await fetch(
        `${API_URL}/api/profile/${storedUser.id}/picture`,
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setPreview(`${API_URL}${data.profile_picture}`);
      setPicture(null);
      setMessage("Profile picture uploaded successfully!");

      setUser((previous) => ({
        ...previous,
        profile_picture: data.profile_picture
      }));

    } catch (error) {
      setMessage(error.message || "Picture upload failed.");
    }
  };

  const updateProfile = async (event) => {
    event.preventDefault();

    try {
      const response = await fetch(
        `${API_URL}/api/profile/${storedUser.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ name, email })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setUser((previous) => ({
        ...previous,
        ...data.user
      }));

      const updatedUser = {
        ...storedUser,
        ...data.user
      };

      localStorage.setItem("user", JSON.stringify(updatedUser));

      setMessage("Profile updated successfully!");

    } catch (error) {
      setMessage(error.message || "Profile update failed.");
    }
  };

  if (loading) {
    return <h2 style={{ textAlign: "center" }}>Loading Profile...</h2>;
  }

  if (!storedUser?.id) {
    return <h2 style={{ textAlign: "center" }}>Please login first.</h2>;
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        <h1 style={styles.heading}>My Profile</h1>

        <div style={styles.pictureContainer}>
          <img
            src={preview || "https://placehold.co/150x150?text=Profile"}
            alt="Profile"
            style={styles.picture}
          />

          <h3>{name || "Your Name"}</h3>
          <p>{email}</p>
        </div>

        <div style={styles.uploadSection}>
          <label style={styles.label}>
            Choose Profile Picture
          </label>

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handlePictureChange}
            style={styles.fileInput}
          />

          <button
            onClick={uploadPicture}
            style={styles.uploadButton}
            disabled={!picture}
          >
            Upload Picture
          </button>
        </div>

        <hr />

        <form onSubmit={updateProfile}>
          <label style={styles.label}>Full Name</label>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={styles.input}
            required
          />

          <label style={styles.label}>Email Address</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
            required
          />

          <button type="submit" style={styles.saveButton}>
            Save Profile
          </button>
        </form>

        {message && (
          <p style={styles.message}>{message}</p>
        )}

      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f4f6",
    padding: "40px 15px",
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start"
  },

  card: {
    width: "100%",
    maxWidth: "480px",
    background: "white",
    padding: "30px",
    borderRadius: "15px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.1)"
  },

  heading: {
    textAlign: "center",
    color: "#4f46e5",
    marginBottom: "25px"
  },

  pictureContainer: {
    textAlign: "center",
    marginBottom: "25px"
  },

  picture: {
    width: "150px",
    height: "150px",
    borderRadius: "50%",
    objectFit: "cover",
    border: "4px solid #4f46e5"
  },

  uploadSection: {
    marginBottom: "25px"
  },

  label: {
    display: "block",
    fontWeight: "bold",
    marginBottom: "8px",
    marginTop: "15px"
  },

  fileInput: {
    width: "100%",
    marginBottom: "12px"
  },

  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #ddd",
    borderRadius: "7px",
    boxSizing: "border-box",
    marginBottom: "10px"
  },

  uploadButton: {
    background: "#6366f1",
    color: "white",
    padding: "11px 20px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    width: "100%"
  },

  saveButton: {
    background: "#4f46e5",
    color: "white",
    padding: "12px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    width: "100%",
    marginTop: "15px"
  },

  message: {
    textAlign: "center",
    marginTop: "20px",
    color: "#4f46e5"
  }
};

export default Profile;


