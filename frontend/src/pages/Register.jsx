import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./Register.css";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) {
        throw error;
      }

      if (data.session) {
        navigate("/");
      } else {
        setSuccess(
          "Account created! Please check your email to confirm your account."
        );
      }
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setSuccess("");
    setGoogleLoading(true);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: "http://localhost:5175/",
      },
    });

    if (error) {
      setError(error.message || "Google sign-in failed.");
      setGoogleLoading(false);
    }
  };

  return (
    <main className="register-page">
      <div className="register-card">

        <div className="register-brand">
          <div className="register-logo">🏠</div>
          <h1>
            Rent<span>Smart</span>
          </h1>
        </div>

        <div className="register-heading">
          <h2>Create your account</h2>
          <p>Join RentSmart to get started</p>
        </div>

        <form className="register-form" onSubmit={handleRegister}>

          <div className="register-field">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </div>

          <div className="register-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="register-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>

          <div className="register-field">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>

          {error && <div className="register-error">{error}</div>}

          {success && <div className="register-success">{success}</div>}

          <button
            type="submit"
            className="register-submit"
            disabled={loading || googleLoading}
          >
            {loading ? "Creating Account..." : "Create Account →"}
          </button>

        </form>

        <div className="register-divider">
          <span>OR</span>
        </div>

        <button
          type="button"
          className="google-register"
          onClick={handleGoogleLogin}
          disabled={loading || googleLoading}
        >
          {googleLoading ? "Connecting..." : "Continue with Google"}
        </button>

        <div className="register-login">
          <span>Already have an account?</span>
          <Link to="/login" className="login-link">
            Login
          </Link>
        </div>

      </div>
    </main>
  );
}

export default Register;