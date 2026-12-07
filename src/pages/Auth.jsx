import { Eye, EyeOff } from "lucide-react";
import { useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { loginSuccess } from "../redux/slices/authSlice";
import { request } from "../utils/api";
import Brand from "../components/Brand";

export default function Auth({ register = false }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(location.state?.message || "");
  const [visible, setVisible] = useState(false);
  const title = register ? "Create your account" : "Sign in to ORKA";

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const fields = new FormData(event.currentTarget);
    const body = { email: fields.get("email").trim(), password: fields.get("password") };
    if (register) {
      body.username = fields.get("username").trim();
      if (!body.username) {
        setError("Enter a username.");
        return;
      }
    }
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const { token } = await request(register ? "/auth/register" : "/auth/login", { body });
      if (typeof token !== "string" || !token) throw new Error("ORKA returned an invalid session.");
      dispatch(loginSuccess(token));
    } catch (failure) {
      setError(failure.status === 422
        ? register ? "Couldn’t create the account. Check your details or sign in if you already have one."
          : "Check your email and password and try again."
        : failure.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="auth-card">
      <Brand />
      <h1>{title}</h1>
      {location.state?.prompt && <p className="auth-draft-note">Your draft will be ready in chat after you {register ? "create your account" : "sign in"}.</p>}
      <form onSubmit={submit} aria-busy={busy}>
        {register && <label>Username<input name="username" autoComplete="username" required /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <div className="password-field">
          <label>Password
            <input name="password" type={visible ? "text" : "password"}
              autoComplete={register ? "new-password" : "current-password"} required />
          </label>
          <button type="button" className="icon-button" aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        {error && <p className="notice" role="alert">{error}</p>}
        <button className="button primary" disabled={busy}>
          {busy ? (register ? "Creating account…" : "Signing in…") : (register ? "Create account" : "Sign in")}
        </button>
      </form>
      <p>{register ? "Already have an account? " : "New to ORKA? "}
        <Link to={register ? "/login" : "/register"} state={location.state?.prompt ? { prompt: location.state.prompt } : null}>
          {register ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
