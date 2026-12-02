import { useState, type FormEvent } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Eye, EyeOff, GraduationCap } from "lucide-react";
import { loginUser } from "../api/authApi";
import { getErrorMessage } from "../api/config";
import { useAuth } from "../api/AuthContext";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Where to go after logging in (set by ProtectedRoute or "log in to reply" links)
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setError("");
    setSubmitting(true);

    loginUser(email.trim(), password)
      .then((data) => {
        login(data.token, data.user);
        navigate(from, { replace: true });
      })
      .catch((err) => {
        setError(getErrorMessage(err, "Invalid email or password."));
      })
      .finally(() => setSubmitting(false));
  }

  return (
    <div className="max-w-sm mx-auto p-4 sm:p-6 mt-6 sm:mt-12">
      <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center mb-4">
          <GraduationCap size={24} className="text-white" />
        </div>
        <h1 className="text-2xl font-bold mb-1 text-foreground">Welcome back</h1>
        <p className="text-sm text-muted-foreground mb-5">
          Don't have an account?{" "}
          <Link to="/register" className="text-accent underline">
            Register
          </Link>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-border rounded-xl px-4 py-2.5 bg-background text-foreground placeholder:text-muted-foreground outline-none text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-border rounded-xl px-4 py-2.5 bg-background text-foreground placeholder:text-muted-foreground outline-none pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground/70 hover:text-foreground p-1"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <p className="text-destructive text-sm" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-accent text-white text-sm font-semibold px-4 py-3 rounded-xl hover:bg-accent/90 transition-all hover:shadow-lg hover:shadow-accent/20 disabled:opacity-40"
          >
            {submitting ? "Logging in..." : "Log In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
