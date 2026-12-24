
import { useState } from "react";
import type { FormEvent, CSSProperties } from "react";
import { Bot, Mail, Lock, MapPin, Utensils, User } from "lucide-react";

import {
  loginUser,
  registerUser,
  type User as AppUser,
} from "../services/api";

interface AuthPageProps {
  onLogin: (user: AppUser) => void;
}

function AuthPage({ onLogin }: AuthPageProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [diet, setDiet] = useState("veg");
  const [allergens, setAllergens] = useState("");
  const [city, setCity] = useState("Pune");
  const [budget, setBudget] = useState(500);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isRegister) {
        await registerUser({
          name: name.trim(),
          email: email.trim(),
          password,
          diet,
          allergens: allergens
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          city: city.trim(),
          budget,
        });

        setSuccess("Account created successfully! Please login.");
        setIsRegister(false);
        setPassword("");
      } else {
        const response = await loginUser(email.trim(), password);

        if (!response.user || !response.token) {
          throw new Error(
            "Login response is incomplete. Please try again."
          );
        }

        onLogin(response.user);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setIsRegister(!isRegister);
    setError("");
    setSuccess("");
    setPassword("");
  }

  const inputStyle: CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid #e5e7eb",
    borderRadius: "10px",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
    background: "#fff",
  };

  const labelStyle: CSSProperties = {
    display: "block",
    marginBottom: "7px",
    fontSize: "13px",
    fontWeight: 600,
    color: "#374151",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#fff7ed",
        boxSizing: "border-box",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: "440px",
          padding: "34px",
          background: "#ffffff",
          borderRadius: "20px",
          boxShadow: "0 12px 40px rgba(0,0,0,0.08)",
          boxSizing: "border-box",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "26px" }}>
          <div
            style={{
              width: "58px",
              height: "58px",
              borderRadius: "17px",
              background: "#f97316",
              color: "white",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: "12px",
            }}
          >
            <Bot size={30} />
          </div>

          <h1 style={{ margin: "0 0 7px", color: "#1f2937" }}>
            Twiggy Genie
          </h1>

          <p style={{ margin: 0, color: "#6b7280", fontSize: "14px" }}>
            {isRegister
              ? "Create your account and start ordering."
              : "Your personal AI food ordering assistant."}
          </p>
        </div>

        <h2
          style={{
            fontSize: "22px",
            color: "#1f2937",
            marginBottom: "20px",
          }}
        >
          {isRegister ? "Create Account" : "Welcome Back!"}
        </h2>

        {error && (
          <p
            role="alert"
            style={{
              background: "#fef2f2",
              color: "#dc2626",
              padding: "11px",
              borderRadius: "8px",
              fontSize: "13px",
            }}
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            style={{
              background: "#f0fdf4",
              color: "#15803d",
              padding: "11px",
              borderRadius: "8px",
              fontSize: "13px",
            }}
          >
            {success}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div style={{ marginBottom: "15px" }}>
              <label style={labelStyle}>Full Name</label>
              <div style={{ position: "relative" }}>
                <UserIcon />
                <input
                  style={{ ...inputStyle, paddingLeft: "38px" }}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </div>
            </div>
          )}

          <div style={{ marginBottom: "15px" }}>
            <label style={labelStyle}>Email Address</label>

            <div style={{ position: "relative" }}>
              <Mail
                size={17}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "13px",
                  color: "#9ca3af",
                }}
              />

              <input
                style={{ ...inputStyle, paddingLeft: "38px" }}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: "15px" }}>
            <label style={labelStyle}>Password</label>

            <div style={{ position: "relative" }}>
              <Lock
                size={17}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "13px",
                  color: "#9ca3af",
                }}
              />

              <input
                style={{ ...inputStyle, paddingLeft: "38px" }}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                minLength={8}
                required
              />
            </div>
          </div>

          {isRegister && (
            <>
              <div style={{ marginBottom: "15px" }}>
                <label style={labelStyle}>
                  <Utensils
                    size={14}
                    style={{
                      display: "inline",
                      marginRight: "5px",
                    }}
                  />
                  Food Preference
                </label>

                <select
                  style={inputStyle}
                  value={diet}
                  onChange={(e) => setDiet(e.target.value)}
                >
                  <option value="veg">Vegetarian</option>
                  <option value="nonveg">Non-Vegetarian</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="jain">Jain</option>
                </select>
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={labelStyle}>
                  Allergens (comma separated)
                </label>

                <input
                  style={inputStyle}
                  type="text"
                  value={allergens}
                  onChange={(e) => setAllergens(e.target.value)}
                  placeholder="e.g. peanuts, dairy"
                />
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={labelStyle}>
                  <MapPin
                    size={14}
                    style={{
                      display: "inline",
                      marginRight: "5px",
                    }}
                  />
                  City
                </label>

                <input
                  style={inputStyle}
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Enter your city"
                  required
                />
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label style={labelStyle}>Food Budget (₹)</label>

                <input
                  style={inputStyle}
                  type="number"
                  min="1"
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  required
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "13px",
              border: "none",
              borderRadius: "10px",
              background: loading ? "#fb923c" : "#f97316",
              color: "white",
              fontSize: "15px",
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading
              ? "Please wait..."
              : isRegister
                ? "Create Account"
                : "Login"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            color: "#6b7280",
            fontSize: "14px",
            marginTop: "22px",
          }}
        >
          {isRegister
            ? "Already have an account?"
            : "Don't have an account?"}{" "}

          <button
            type="button"
            onClick={switchMode}
            style={{
              border: "none",
              background: "none",
              color: "#f97316",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            {isRegister ? "Login" : "Register"}
          </button>
        </p>
      </section>
    </main>
  );
}

function UserIcon() {
  return (
    <User
      size={17}
      style={{
        position: "absolute",
        left: "12px",
        top: "13px",
        color: "#9ca3af",
      }}
    />
  );
}

export default AuthPage;
