import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { supabase } from "../supabase";

import "./Navbar.css";

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const [loggedIn, setLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");

  // =========================================================
  // CHECK SUPABASE LOGIN
  // =========================================================

  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!mounted) return;

      if (session?.user) {
        setLoggedIn(true);

        const metadata =
          session.user.user_metadata || {};

        const name =
          metadata.full_name ||
          metadata.name ||
          session.user.email ||
          "User";

        setUserName(name);
      } else {
        setLoggedIn(false);
        setUserName("");
      }
    };

    loadUser();

    // Listen for login/logout changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;

        if (session?.user) {
          setLoggedIn(true);

          const metadata =
            session.user.user_metadata || {};

          const name =
            metadata.full_name ||
            metadata.name ||
            session.user.email ||
            "User";

          setUserName(name);
        } else {
          setLoggedIn(false);
          setUserName("");
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // =========================================================
  // LOGOUT
  // =========================================================

  const handleLogout = async () => {
    await supabase.auth.signOut();

    setLoggedIn(false);
    setUserName("");

    navigate("/");
  };

  // =========================================================
  // ACTIVE LINK
  // =========================================================

  const isActive = (path) => {
    if (path === "/" && location.pathname === "/") {
      return "active";
    }

    if (
      path !== "/" &&
      location.pathname.startsWith(path)
    ) {
      return "active";
    }

    return "";
  };

  // =========================================================
  // NAVBAR
  // =========================================================

  return (
    <header className="navbar">

      {/* LOGO */}

      <Link
        to="/"
        className="navbar-logo"
      >
        <div className="navbar-logo-icon">
          🏠
        </div>

        <span>
          Rent<span>Smart</span>
        </span>
      </Link>

      {/* NAVIGATION */}

      <nav className="navbar-links">

        <Link
          to="/"
          className={isActive("/")}
        >
          Home
        </Link>

        <Link
          to="/recommendations"
          className={isActive(
            "/recommendations"
          )}
        >
          Recommendations
        </Link>

        {/* SAVED */}

        {loggedIn && (
          <Link
            to="/saved"
            className={isActive("/saved")}
          >
            Saved
          </Link>
        )}

        <Link
          to="/market"
          className={isActive("/market")}
        >
          Market
        </Link>

        <Link
          to="/about"
          className={isActive("/about")}
        >
          About
        </Link>

        {/* LOGGED OUT */}

        {!loggedIn && (
          <Link
            to="/login"
            className="nav-button"
          >
            Get Started
          </Link>
        )}

        {/* LOGGED IN */}

        {loggedIn && (
          <div className="navbar-account">

            <div className="account-button">
              👤
            </div>

            <span className="navbar-user">
              {userName}
            </span>

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
            >
              Logout
            </button>

          </div>
        )}

      </nav>
    </header>
  );
}

export default Navbar;