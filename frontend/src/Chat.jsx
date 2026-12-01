
import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:5001";

function Chat() {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (user?.id) {
      loadChats();
    }
  }, []);

  const loadChats = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/chats/${user.id}`
      );

      const data = await response.json();

      if (response.ok) {
        setChats(data);
      } else {
        setNotice(data.message || "Could not load chats.");
      }
    } catch (error) {
      setNotice("Could not connect to backend.");
    }
  };

  const openChat = async (chat) => {
    setSelectedChat(chat);
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/api/messages/${chat.request_id}?userId=${user.id}`
      );

      const data = await response.json();

      if (response.ok) {
        setMessages(data);
      } else {
        setMessages([]);
        setNotice(data.message || "Could not load messages.");
      }
    } catch (error) {
      setNotice("Could not load messages.");
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || !selectedChat) return;

    try {
      const response = await fetch(`${API_URL}/api/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          request_id: selectedChat.request_id,
          sender_id: user.id,
          message: newMessage
        })
      });

      const data = await response.json();

      if (response.ok) {
        setNewMessage("");
        openChat(selectedChat);
      } else {
        setNotice(data.message || "Message could not be sent.");
      }
    } catch (error) {
      setNotice("Could not send message.");
    }
  };

  if (!user) {
    return <h2>Please login to use Chat.</h2>;
  }

  return (
    <div style={styles.container}>
      <h1 style={{ color: "#4f46e5" }}>SkillSwap Chat</h1>

      <div style={styles.chatLayout}>
        <div style={styles.sidebar}>
          <h2>My Chats</h2>

          {chats.length === 0 && (
            <p>No accepted exchanges yet.</p>
          )}

          {chats.map((chat) => (
            <button
              key={chat.request_id}
              onClick={() => openChat(chat)}
              style={{
                ...styles.chatButton,
                background:
                  selectedChat?.request_id === chat.request_id
                    ? "#e0e7ff"
                    : "white"
              }}
            >
              {chat.partner_name}
              <br />
              <small>Exchange #{chat.request_id}</small>
            </button>
          ))}
        </div>

        <div style={styles.chatWindow}>
          {selectedChat ? (
            <>
              <h2>{selectedChat.partner_name}</h2>

              <div style={styles.messages}>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    style={{
                      ...styles.message,
                      alignSelf:
                        Number(msg.sender_id) === Number(user.id)
                          ? "flex-end"
                          : "flex-start",
                      background:
                        Number(msg.sender_id) === Number(user.id)
                          ? "#e0e7ff"
                          : "#f3f4f6"
                    }}
                  >
                    <strong>{msg.sender_name}</strong>
                    <p>{msg.message}</p>
                    <small>{msg.created_at}</small>
                  </div>
                ))}

                {messages.length === 0 && (
                  <p>No messages yet. Say hello!</p>
                )}
              </div>

              <form onSubmit={sendMessage} style={styles.form}>
                <input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  style={styles.input}
                />

                <button type="submit" style={styles.sendButton}>
                  Send
                </button>
              </form>
            </>
          ) : (
            <h3>Select a chat to start messaging.</h3>
          )}
        </div>
      </div>

      {notice && <p>{notice}</p>}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "1100px",
    margin: "30px auto",
    padding: "20px",
    fontFamily: "Arial"
  },
  chatLayout: {
    display: "flex",
    gap: "20px",
    minHeight: "500px",
    flexWrap: "wrap"
  },
  sidebar: {
    flex: "1 1 220px",
    border: "1px solid #ddd",
    borderRadius: "10px",
    padding: "15px"
  },
  chatButton: {
    display: "block",
    width: "100%",
    padding: "14px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    marginBottom: "10px",
    textAlign: "left",
    cursor: "pointer"
  },
  chatWindow: {
    flex: "3 1 400px",
    border: "1px solid #ddd",
    borderRadius: "10px",
    padding: "15px",
    display: "flex",
    flexDirection: "column",
    minWidth: 0
  },
  messages: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    padding: "15px 0",
    minHeight: "250px",
    maxHeight: "400px",
    overflowY: "auto"
  },
  message: {
    padding: "10px",
    borderRadius: "10px",
    maxWidth: "80%",
    overflowWrap: "anywhere"
  },
  form: {
    display: "flex",
    gap: "10px",
    marginTop: "10px"
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: "12px",
    border: "1px solid #ccc",
    borderRadius: "8px"
  },
  sendButton: {
    padding: "12px 20px",
    background: "#4f46e5",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  }
};

export default Chat;
