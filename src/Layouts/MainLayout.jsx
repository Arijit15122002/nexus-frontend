import { ArrowUpRight } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import Brand from "../components/Brand";
import ThemeToggleButton from "../components/ThemeToggleButton";

export default function MainLayout() {
  const isHome = useLocation().pathname === "/";
  return (
    <div className={isHome ? "public-shell landing-shell" : "public-shell"}>
      <header className="public-header">
        <Link to="/" className="orka-brand"><Brand /> ORKA</Link>
        <nav className="public-nav" aria-label="Account">
          <ThemeToggleButton />
          {isHome && <Link className="button nav-sign-in" to="/login">Sign in <ArrowUpRight size={15} /></Link>}
        </nav>
      </header>
      <main className="public-main"><Outlet /></main>
    </div>
  );
}
