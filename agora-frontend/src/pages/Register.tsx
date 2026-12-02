import { GraduationCap } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser, type RegisterRequest } from "../api/authApi";
import { getErrorMessage } from "../api/config";
import { useAuth } from "../api/AuthContext";

const inputClass =
  "w-full border border-border rounded-xl px-4 py-2.5 bg-background text-foreground placeholder:text-muted-foreground outline-none text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50";

function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [courseOfStudy, setCourseOfStudy] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    setError("");

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    const payload: RegisterRequest = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password,
    };
    if (courseOfStudy.trim()) payload.courseOfStudy = courseOfStudy.trim();
    if (academicYear) payload.academicYear = Number(academicYear);

    setSubmitting(true);
    registerUser(payload)
      .then((data) => {
        login(data.token, data.user);
        navigate("/");
      })
      .catch((err) => {
        setError(getErrorMessage(err, "Registration failed. Please check your details and try again."));
      })
      .finally(() => setSubmitting(false));
  }

  return (
    <div className="max-w-md mx-auto p-4 sm:p-6 mt-4 sm:mt-10">
      <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center mb-4">
          <GraduationCap size={24} className="text-white" />
        </div>
        <h1 className="text-2xl font-bold mb-1 text-foreground">Create your account</h1>
        <p className="text-sm text-muted-foreground mb-5">
          Already have an account?{" "}
          <Link to="/login" className="text-accent underline">
            Log in
          </Link>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="firstName" className="block text-sm font-medium text-foreground mb-1.5">
                First Name <span className="text-destructive">*</span>
              </label>
              <input id="firstName" type="text" autoComplete="given-name" value={firstName}
                onChange={(e) => setFirstName(e.target.value)} className={inputClass} />
            </div>

            <div className="flex-1">
              <label htmlFor="lastName" className="block text-sm font-medium text-foreground mb-1.5">
                Last Name <span className="text-destructive">*</span>
              </label>
              <input id="lastName" type="text" autoComplete="family-name" value={lastName}
                onChange={(e) => setLastName(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
              Email <span className="text-destructive">*</span>
            </label>
            <input id="email" type="email" autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1.5">
              Password <span className="text-destructive">*</span>
            </label>
            <input id="password" type="password" autoComplete="new-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            <p className={`text-xs mt-1 ${password && password.length < 8 ? "text-accent" : "text-muted-foreground/70"}`}>
              Minimum 8 characters
            </p>
          </div>

          <div className="flex gap-3">
            <div className="flex-[2]">
              <label htmlFor="courseOfStudy" className="block text-sm font-medium text-foreground mb-1.5">
                Course of Study{" "}
                <span className="text-muted-foreground/70 font-normal">(optional)</span>
              </label>
              <input id="courseOfStudy" type="text" value={courseOfStudy}
                onChange={(e) => setCourseOfStudy(e.target.value)}
                placeholder="e.g. Computer Science" className={inputClass} />
            </div>

            <div className="flex-1">
              <label htmlFor="academicYear" className="block text-sm font-medium text-foreground mb-1.5">
                Academic Year{" "}
                <span className="text-muted-foreground/70 font-normal">(optional)</span>
              </label>
              <select id="academicYear" value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)} className={inputClass}>
                <option value="">—</option>
                {[1, 2, 3, 4, 5, 6].map((y) => (
                  <option key={y} value={y}>Year {y}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <p className="text-destructive text-sm" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-accent text-white text-sm font-semibold px-4 py-3 rounded-xl hover:bg-accent/90 transition-all hover:shadow-lg hover:shadow-accent/20 disabled:opacity-40"
          >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Register;
