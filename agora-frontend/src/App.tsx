import { BrowserRouter, Routes, Route } from "react-router-dom";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "./api/AuthContext";
import ThreadList from "./pages/ThreadList";
import ThreadDetail from "./pages/ThreadDetail";
import CreateThread from "./pages/CreateThread";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Resources from "./pages/Resources";
import ResourceDetail from "./pages/ResourceDetail";
import UploadResource from "./pages/UploadResource";
import Profile from "./pages/Profile";
import Saved from "./pages/Saved";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

/** Logged-out visitors see the landing page, logged-in students their dashboard. */
function Home() {
  const { token } = useAuth();
  return token ? <Dashboard /> : <Landing />;
}

/** Leaves room for the fixed top bar, and for the sidebar when it's shown. */
function Shell({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  return <main className={`pt-14 min-h-screen ${token ? "lg:pl-56" : ""}`}>{children}</main>;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-background text-foreground">
          <Navbar />
          <Shell>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/discussions" element={<ThreadList />} />
              <Route path="/threads/:id" element={<ThreadDetail />} />
              <Route path="/threads/:id/edit" element={<ProtectedRoute><CreateThread /></ProtectedRoute>} />
              <Route path="/create" element={<ProtectedRoute><CreateThread /></ProtectedRoute>} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/resources/upload" element={<ProtectedRoute><UploadResource /></ProtectedRoute>} />
              <Route path="/resources/:id" element={<ResourceDetail />} />
              <Route path="/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Shell>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
