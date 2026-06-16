import { useState } from "react";
import Navbar from "./components/screens/Navbar";
import HomePage from "./components/screens/HomePage";
import WorkersPage from "./components/screens/WorkersPage";
import AdminDashboard from "./components/screens/AdminDashboard";
import UserDashboard from "./components/screens/UserDashboard";
import HowItWorksPage from "./components/screens/HowItWorksPage";
import FAQsPage from "./components/screens/FAQsPage";
import AdminLoginPage from "./components/screens/AdminLoginPage";
import UserLoginPage from "./components/screens/UserLoginPage";
import RegisterPage from "./components/screens/RegisterPage";
import ForgotPasswordPage from "./components/screens/ForgotPasswordPage";
import ResetPasswordPage from "./components/screens/ResetPasswordPage";
import AdminResetPasswordPage from "./components/screens/AdminResetPasswordPage";
import BookingTrackingPage from "./components/screens/BookingTrackingPage";

type Page = "home" | "how-it-works" | "faqs" | "workers" | "admin" | "login" | "admin-login" | "register" | "user-dashboard" | "worker-dashboard" | "forgot-password" | "reset-password" | "admin-reset-password" | "tracking";

export default function App() {
  const getInitialPage = (): Page => {
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname;
    if (params.has("token")) {
      if (path.includes("/admin/reset-password") || params.get("admin") === "true") {
        return "admin-reset-password";
      }
      return "reset-password";
    }
    return "home";
  };

  const [currentPage, setCurrentPage] = useState<Page>(getInitialPage);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    return localStorage.getItem("isAdminLoggedIn") === "true";
  });
  const [isUserLoggedIn, setIsUserLoggedIn] = useState(() => {
    return !!localStorage.getItem("token");
  });
  const [userRole, setUserRole] = useState(() => {
    return localStorage.getItem("userRole") || "";
  });
  const [userData, setUserData] = useState(() => {
    const data = localStorage.getItem("user");
    return data ? JSON.parse(data) : null;
  });

  const navigate = (page: string, bypassAuthCheck = false) => {
    if (page.startsWith("tracking?")) {
      const query = page.split("?")[1];
      window.history.pushState({}, "", `/?${query}`);
      setCurrentPage("tracking");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const validPages: Page[] = ["home", "how-it-works", "faqs", "workers", "admin", "login", "admin-login", "register", "user-dashboard", "worker-dashboard", "forgot-password", "reset-password", "admin-reset-password", "tracking"];
    if (validPages.includes(page as Page)) {
      if (page === "admin" && !isAdminLoggedIn && !bypassAuthCheck) {
        return;
      }
      setCurrentPage(page as Page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleUserAuth = (token: string, role: string, user: { id: string; name: string; email: string; role: string }) => {
    localStorage.setItem("token", token);
    localStorage.setItem("userRole", role);
    localStorage.setItem("user", JSON.stringify(user));
    setIsUserLoggedIn(true);
    setUserRole(role);
    setUserData(user);

    if (role === "admin") {
      setIsAdminLoggedIn(true);
      localStorage.setItem("isAdminLoggedIn", "true");
      localStorage.setItem("adminToken", token);
      navigate("admin", true);
    } else if (role === "worker") {
      navigate("worker-dashboard");
    } else {
      navigate("user-dashboard");
    }
  };

  const handleSignOut = () => {
    setIsAdminLoggedIn(false);
    setIsUserLoggedIn(false);
    setUserRole("");
    setUserData(null);
    localStorage.removeItem("isAdminLoggedIn");
    localStorage.removeItem("adminToken");
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("user");
    navigate("home");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        onSignInClick={() => navigate("login")}
        isAdminLoggedIn={isAdminLoggedIn}
        isUserLoggedIn={isUserLoggedIn}
        userRole={userRole}
        onSignOut={handleSignOut}
      />
      <main className="flex-1">
        {currentPage === "home" && <HomePage onNavigate={navigate} />}
        {currentPage === "how-it-works" && <HowItWorksPage onNavigate={navigate} />}
        {currentPage === "faqs" && <FAQsPage onNavigate={navigate} />}
        {currentPage === "workers" && <WorkersPage onNavigate={navigate} />}
        {currentPage === "register" && (
          <RegisterPage onNavigate={navigate} onRegisterSuccess={handleUserAuth} />
        )}
        {currentPage === "login" && (
          <UserLoginPage
            onLoginSuccess={(token, user) => {
              if (token && user) {
                handleUserAuth(token, user.role, user);
              }
            }}
            onNavigate={navigate}
          />
        )}
        {currentPage === "admin-login" && (
          <AdminLoginPage
            onLoginSuccess={(token, user) => {
              if (token && user) {
                handleUserAuth(token, user.role, user);
              } else {
                setIsAdminLoggedIn(true);
                localStorage.setItem("isAdminLoggedIn", "true");
                navigate("admin", true);
              }
            }}
            onNavigate={navigate}
          />
        )}
        {currentPage === "forgot-password" && <ForgotPasswordPage onNavigate={navigate} />}
        {currentPage === "reset-password" && <ResetPasswordPage onNavigate={navigate} />}
        {currentPage === "admin-reset-password" && <AdminResetPasswordPage onNavigate={navigate} />}
        {currentPage === "admin" && (isAdminLoggedIn ? <AdminDashboard onNavigate={navigate} onSignOut={handleSignOut} /> : <HomePage onNavigate={navigate} />)}
        {currentPage === "user-dashboard" && (isUserLoggedIn ? <UserDashboard userData={userData} onNavigate={navigate} onSignOut={handleSignOut} /> : <HomePage onNavigate={navigate} />)}
        {currentPage === "worker-dashboard" && (isUserLoggedIn ? <UserDashboard userData={userData} onNavigate={navigate} onSignOut={handleSignOut} /> : <HomePage onNavigate={navigate} />)}
        {currentPage === "tracking" && (isUserLoggedIn ? <BookingTrackingPage bookingId={new URLSearchParams(window.location.search).get("bookingId") || ""} onNavigate={navigate} /> : <HomePage onNavigate={navigate} />)}
      </main>
    </div>
  );
}