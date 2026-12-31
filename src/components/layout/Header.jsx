import { Link, useLocation } from "react-router-dom";
import "./Header.css";
import logo from "../../assets/PTE logo.gif";

function Header({ role = null, signedIn = false, authLoading = false, onLogout }) {
  const location = useLocation();
  const current = (url) =>
    location.pathname + location.hash === url ? "page" : undefined;
  const homeLink = (
    <Link to="/" aria-current={current("/")}
      onClick={() => window.scrollTo({top: 0, behavior: "instant"})}>Home</Link>
  );
  const isStudent = signedIn && role === "student";
  const isAdmin = signedIn && role === "admin";
  const dashboardPage = location.pathname.startsWith("/student/practice")
    ? "practice" : location.state?.studentPage || "dashboard";
  const studentNav = [
    ["Dashboard", "dashboard"], ["Practice Tests", "practice"],
    ["Mock Exams", "mock"], ["Online Classes", "classes"],
  ];
  return (
    <header className="header_grid">
      {/* Decorative waves */}
      <svg
        className="header_waves"
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 35 C180 120 300 -10 500 55 S850 110 1050 55 S1300 30 1440 75"
          fill="none"
          stroke="white"
          strokeWidth="1.5"
          opacity="0.45"
        />

        <path
          d="M0 55 C200 130 360 10 550 70 S900 130 1100 65 S1340 45 1440 90"
          fill="none"
          stroke="white"
          strokeWidth="1"
          opacity="0.25"
        />
      </svg>

      <div className="header_container">
        {/* Logo */}
        <div className="logo">
          <Link to="/" aria-label="PTE Academy home">
            <img src={logo} alt="PTE Academy Logo" />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="header_nav" aria-label="Main navigation">
          {isStudent ? studentNav.map(([label, page]) => (
            <Link key={page} to="/student/dashboard" state={{ studentPage: page }}
              aria-current={location.pathname.startsWith("/student/") && dashboardPage === page ? "page" : undefined}>
              {label}
            </Link>
          )) : isAdmin ? (
            <>{homeLink}<Link to="/admin/dashboard" aria-current={current("/admin/dashboard")}>Admin Dashboard</Link></>
          ) : (
            <>
              {homeLink}
              {["Practice", "Pricing", "Contact"].map(label => {
                const url = "/#" + label.toLowerCase();
                return <Link key={url} to={url} aria-current={current(url)}>{label}</Link>;
              })}
            </>
          )}
        </nav>
        <div className="header_buttons">
          {authLoading ? <span role="status" className="header_account">Checking account...</span> :
            signedIn ? (
              <>
                <span className="header_account">{isAdmin ? "Admin" : isStudent ? "Student" : "Account"}</span>
                <button type="button" className="signup_btn" onClick={onLogout}>Logout</button>
              </>
            ) : (
              <>
                <Link className="login_btn" to="/login" aria-current={current("/login")}>Login</Link>
                <Link className="signup_btn" to="/signup" aria-current={current("/signup")}>Sign Up</Link>
              </>
            )}
        </div>
      </div>
    </header>
  );
}

export default Header;
