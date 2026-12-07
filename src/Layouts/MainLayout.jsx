import { Link, Outlet } from "react-router-dom";
import Brand from "../components/Brand";
import ThemeToggleButton from "../components/ThemeToggleButton";

export default function MainLayout() {
  return (
    <div className="public-shell">
      <header className="public-header">
        <Link to="/" className="orka-brand"><Brand /> ORKA</Link>
        <ThemeToggleButton />
      </header>
      <main className="public-main"><Outlet /></main>
    </div>
  );
}
