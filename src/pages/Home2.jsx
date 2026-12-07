import { ArrowRight, ArrowUpRight, CornerDownLeft } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { starterPrompts } from "../utils/starterPrompts";

export default function Home2() {
  const input = useRef(null);
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [starter, setStarter] = useState(null);

  function chooseStarter(choice) {
    setStarter(choice.id);
    setDraft(choice.prompt);
    input.current?.focus();
  }

  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-copy">
        <p className="product-name"><span aria-hidden="true" /> Your AI workspace</p>
        <h1 id="landing-title">Bring the<br /><em>messy part.</em></h1>
        <p className="landing-description">A half-formed idea, a stubborn bug, a blank page. Give ORKA something to work with.</p>
        <Link className="button primary landing-cta" to="/register">Get started <ArrowUpRight size={19} /></Link>
      </div>
      <div className="landing-desk">
        <form className="landing-form" onSubmit={(event) => {
          event.preventDefault();
          if (draft.trim()) navigate("/login", { state: { prompt: draft } });
        }}>
          <label htmlFor="first-prompt">Give ORKA a first task</label>
          <textarea id="first-prompt" ref={input} rows={4} value={draft}
            placeholder="I’m trying to figure out…"
            onChange={(event) => { setDraft(event.target.value); setStarter(null); }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form.requestSubmit();
              }
            }} />
          <div className="landing-form-actions">
            <span><CornerDownLeft size={14} /> Enter to continue</span>
            <button className="button primary" type="submit" disabled={!draft.trim()}>Continue <ArrowRight size={16} /></button>
          </div>
          <fieldset className="landing-starters">
            <legend>Try a starting point</legend>
            {starterPrompts.map(({ icon: Icon, ...choice }) => (
              <button className="button landing-starter" key={choice.id} type="button" aria-pressed={starter === choice.id}
                onClick={() => chooseStarter(choice)}><Icon size={15} />{choice.title}</button>
            ))}
          </fieldset>
        </form>
      </div>
    </section>
  );
}
