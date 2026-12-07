import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function Home2() {
  return (
    <section className="welcome">
      <h1>What can I help you solve?</h1>
      <p>Bring a question, a piece of code, or a problem you’re working through.</p>
      <div className="welcome-actions">
        <Link className="button primary" to="/register">Get started <ArrowRight size={17} /></Link>
        <Link className="button secondary" to="/login">Sign in</Link>
      </div>
    </section>
  );
}
