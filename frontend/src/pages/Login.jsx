import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your Email and Password.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) {
        throw error;
      }

      window.dispatchEvent(new Event("rentsmart-login"));
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid Email or Password.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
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
    <main className="login-page">
      <div className="login-card">

        <div className="login-brand">
          <div className="login-logo">🏠</div>
          <h1>
            Rent<span>Smart</span>
          </h1>
        </div>

        <div className="login-heading">
          <h2>Welcome back!</h2>
          <p>Login to continue to RentSmart</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>

          <div className="login-field">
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

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button
            type="submit"
            className="login-submit"
            disabled={loading || googleLoading}
          >
            {loading ? "Logging in..." : "Login →"}
          </button>

        </form>

        <div className="login-divider">
          <span>OR</span>
        </div>

        <button
          type="button"
          className="google-login"
          onClick={handleGoogleLogin}
          disabled={loading || googleLoading}
        >
          {googleLoading ? "Connecting..." : "Continue with Google"}
        </button>

        <div className="login-register">
          <span>Don't have an account?</span>
          <Link to="/register" className="create-account">
            Create Account
          </Link>
        </div>

      </div>
    </main>
  );
}

export default Login;