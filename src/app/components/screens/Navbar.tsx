import { Button } from "../ui/button";
import { LayoutDashboard, Users, Home, Menu, X, BookOpen, HelpCircle } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

interface NavbarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onSignInClick: () => void;
  isAdminLoggedIn?: boolean;
  isUserLoggedIn?: boolean;
  userRole?: string;
  onSignOut?: () => void;
}

export default function Navbar({
  currentPage,
  onNavigate,
  onSignInClick,
  isAdminLoggedIn = false,
  isUserLoggedIn = false,
  userRole = "",
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLoggedIn = isAdminLoggedIn || isUserLoggedIn;

  const links = [
    { id: "home", label: "Home", icon: Home },
    { id: "how-it-works", label: "How It Works", icon: BookOpen },
    { id: "faqs", label: "FAQs", icon: HelpCircle },
    { id: "workers", label: "Find Workers", icon: Users },
    ...(isAdminLoggedIn ? [{ id: "admin", label: "Admin Dashboard", icon: LayoutDashboard }] : []),
    ...(isUserLoggedIn && !isAdminLoggedIn ? [{ id: "user-dashboard", label: "User Dashboard", icon: LayoutDashboard }] : []),
  ];

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-border shadow-sm">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <button
          id="nav-logo"
          onClick={() => onNavigate("home")}
          className="flex items-center gap-2 font-bold text-foreground hover:opacity-80 transition-opacity"
        >
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">B</span>
          </div>
          <span className="text-sm">Blue Collar</span>
        </button>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {links.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              id={`nav-${id}`}
              onClick={() => onNavigate(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${currentPage === id
                ? "bg-blue-600 text-white"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* Right Side */}
        <div className="hidden md:flex items-center gap-2">
          {isLoggedIn ? (
            <Button id="nav-logout" variant="ghost" size="sm" className="text-sm" onClick={onSignOut}>
              Logout
            </Button>
          ) : (
            <>
              <Button id="nav-signin" variant="ghost" size="sm" className="text-sm" onClick={onSignInClick}>
                Sign In
              </Button>
              <Button id="nav-register" size="sm" className="bg-blue-600 hover:bg-blue-700 text-white text-sm" onClick={() => onNavigate("register")}>
                Register
              </Button>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          id="nav-mobile-toggle"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="md:hidden p-1.5 rounded-lg hover:bg-muted transition-colors"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile Menu — Premium Golden Theme */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 top-14 bg-black/20 z-40 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="md:hidden relative z-50 bg-[#FFFCF5] border-t border-[#D4A017]/10 shadow-lg shadow-[#D4A017]/5 overflow-hidden"
          >
            <div className="px-5 py-3 space-y-0.5">
              {links.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  id={`nav-mobile-${id}`}
                  onClick={() => {
                    onNavigate(id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${currentPage === id
                    ? "bg-gradient-to-r from-[#FFF3D6] to-[#FFE9B0] text-[#2A2418] border-l-2 border-[#D4A017] shadow-sm"
                    : "text-[#4A4538] hover:bg-[#FFF9EB] hover:text-[#2A2418] active:bg-[#FFF3D6]"
                    }`}
                >
                  <Icon
                    size={16}
                    className={
                      currentPage === id
                        ? "text-[#D4A017]"
                        : "text-[#B8A88A]"
                    }
                  />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>

            <div className="mx-5 h-px bg-gradient-to-r from-transparent via-[#D4A017]/25 to-transparent" />

            <div className="px-5 py-3 flex gap-2">
              {isLoggedIn ? (
                <Button
                  id="nav-mobile-logout"
                  variant="outline"
                  size="sm"
                  className="flex-1 text-sm border-[#D4A017]/30 text-[#4A4538] hover:bg-[#FFF3D6] hover:border-[#D4A017]/50"
                  onClick={() => {
                    onSignOut?.();
                    setMobileOpen(false);
                  }}
                >
                  Logout
                </Button>
              ) : (
                <>
                  <Button
                    id="nav-mobile-signin"
                    variant="outline"
                    size="sm"
                    className="flex-1 text-sm border-[#D4A017]/40 text-[#D4A017] hover:bg-[#FFF3D6] hover:border-[#D4A017]"
                    onClick={onSignInClick}
                  >
                    Sign In
                  </Button>
                  <Button
                    id="nav-mobile-register"
                    size="sm"
                    className="flex-1 text-sm bg-gradient-to-r from-[#D4A017] to-[#F4C542] text-white hover:from-[#C4960F] hover:to-[#E8B830] shadow-sm"
                    onClick={() => {
                      onNavigate("register");
                      setMobileOpen(false);
                    }}
                  >
                    Register
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
