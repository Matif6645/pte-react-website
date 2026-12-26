import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import logo from "../assets/PTE logo.gif";
import "./Footer.css";

// ==========================================
// PTE ACADEMY - UNIVERSAL WEBSITE FOOTER
// ==========================================

const SKILLS = [
  {
    id: "speaking",
    title: "Speaking",
    icon: "fa-microphone",
  },
  {
    id: "writing",
    title: "Writing",
    icon: "fa-pen",
  },
  {
    id: "reading",
    title: "Reading",
    icon: "fa-book-open",
  },
  {
    id: "listening",
    title: "Listening",
    icon: "fa-headphones",
  },
];

// Connect these once the relevant pages exist.

const CONTACT_PATH = null;
const PRIVACY_PATH = null;
const TERMS_PATH = null;

function FooterIcon({ name }) {
  return (
    <i
      className={`fa-solid ${name}`}
      aria-hidden="true"
    />
  );
}

function FooterLink({ to, state, icon, children }) {
  if (!to) {
    return (
      <span
        className="academy-footer__link academy-footer__pending"
        title="Not available yet"
      >
        {icon && <FooterIcon name={icon} />}
        {children}
      </span>
    );
  }

  return (
    <Link
      to={to}
      state={state}
      className="academy-footer__link"
    >
      {icon && <FooterIcon name={icon} />}
      {children}
    </Link>
  );
}

export default function Footer({
  role,
  compact = false,
}) {
  const location = useLocation();

  const isStudent =
    role === "student" ||
    location.pathname.startsWith("/student/");

  const isAdmin =
    role === "admin" ||
    location.pathname.startsWith("/admin/");

  const dashboardPath = isAdmin
    ? "/admin/dashboard"
    : "/student/dashboard";

  const practicePath = isStudent
    ? "/student/dashboard"
    : "/#practice";

  const practiceState = isStudent
    ? { studentPage: "practice" }
    : undefined;

  const practicePrefix = isStudent
    ? "/student/practice"
    : "/practice";

  // Scroll to homepage sections after navigation.

  useEffect(() => {
    if (location.pathname !== "/" || !location.hash) {
      return;
    }

    const id = location.hash.slice(1);
    const section = document.getElementById(id);

    if (section) {
      section.scrollIntoView({ block: "start" });
    }
  }, [location.pathname, location.hash, location.key]);

  // Use a compact footer inside student/admin dashboards
  // to preserve the available workspace.

  if (compact) {
    return (
      <footer className="academy-footer academy-footer--compact">

        <div className="academy-footer__container academy-footer__bottom">

          <p>
            {"\u00A9"} {new Date().getFullYear()} PTE Academy.
            All rights reserved.
          </p>

          <nav
            className="academy-footer__legal"
            aria-label="Footer navigation"
          >
            <FooterLink to="/">Home</FooterLink>

            <FooterLink
              to={practicePath}
              state={practiceState}
            >
              Practice
            </FooterLink>

            <FooterLink to={dashboardPath}>
              Dashboard
            </FooterLink>
          </nav>

        </div>

      </footer>
    );
  }

  return (
    <footer className="academy-footer">

      <div className="academy-footer__container">

        <div className="academy-footer__grid">

          {/* BRAND INFORMATION */}

          <div className="academy-footer__brand">

            <Link
              to="/"
              className="academy-footer__logo"
              aria-label="PTE Academy home"
            >
              <img
                src={logo}
                alt="PTE Academy 90+"
              />
            </Link>

            <p className="academy-footer__description">
              Prepare for your PTE exam with realistic practice,
              AI feedback and personalised learning.
            </p>

            <Link
              to={practicePath}
              state={practiceState}
              className="academy-footer__cta"
            >
              Start practising
              <FooterIcon name="fa-arrow-right" />
            </Link>

          </div>

          {/* QUICK LINKS */}

          <nav
            className="academy-footer__column"
            aria-label="Quick links"
          >
            <h3>Quick Links</h3>

            <FooterLink to="/">
              Home
            </FooterLink>

            <FooterLink
              to={practicePath}
              state={practiceState}
            >
              Practice Tests
            </FooterLink>

            <FooterLink
              to={isStudent ? "/student/dashboard" : "/login"}
              state={isStudent ? { studentPage: "mock" } : undefined}
            >
              Mock Exams
            </FooterLink>

            <FooterLink
              to={isStudent ? "/student/dashboard" : "/login"}
              state={isStudent ? { studentPage: "classes" } : undefined}
            >
              Online Classes
            </FooterLink>

            <FooterLink
              to={isStudent ? "/student/dashboard" : "/#pricing"}
              state={isStudent ? { studentPage: "plans" } : undefined}
            >
              Pricing
            </FooterLink>

          </nav>

          {/* PTE PRACTICE */}

          <nav
            className="academy-footer__column"
            aria-label="PTE practice"
          >
            <h3>PTE Practice</h3>

            {SKILLS.map((skill) => (
              <FooterLink
                key={skill.id}
                to={`${practicePrefix}/${skill.id}`}
                icon={skill.icon}
              >
                {skill.title}
              </FooterLink>
            ))}

          </nav>

          {/* STUDENT SUPPORT */}

          <nav
            className="academy-footer__column"
            aria-label="Student support"
          >
            <h3>Student Support</h3>

            <FooterLink
              to={isStudent || isAdmin ? dashboardPath : "/login"}
              icon="fa-table-columns"
              state={isStudent ? { studentPage: "dashboard" } : undefined}
            >
              {isAdmin ? "Admin Dashboard" : "Student Dashboard"}
            </FooterLink>

            {!isStudent && !isAdmin && (
              <>
                <FooterLink
                  to="/login"
                  icon="fa-right-to-bracket"
                >
                  Login
                </FooterLink>

                <FooterLink
                  to="/signup"
                  icon="fa-user-plus"
                >
                  Sign Up
                </FooterLink>
              </>
            )}

            <FooterLink
              to={CONTACT_PATH}
              icon="fa-envelope"
            >
              Contact Us
            </FooterLink>

          </nav>

        </div>

        {/* COPYRIGHT AND LEGAL LINKS */}

        <div className="academy-footer__bottom">

          <p>
            {"\u00A9"} {new Date().getFullYear()} PTE Academy.
            All rights reserved.
          </p>

          <nav
            className="academy-footer__legal"
            aria-label="Legal information"
          >

            <FooterLink to={PRIVACY_PATH}>
              Privacy Policy
            </FooterLink>

            <FooterLink to={TERMS_PATH}>
              Terms of Use
            </FooterLink>

          </nav>

        </div>

      </div>

    </footer>
  );
}