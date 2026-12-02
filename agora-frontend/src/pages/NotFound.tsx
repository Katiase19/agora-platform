import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center text-center px-4 py-24">
      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
        <Compass size={32} className="text-muted-foreground" />
      </div>
      <p className="text-5xl font-bold text-accent">404</p>
      <h1 className="text-xl font-semibold mt-3 text-foreground">Page not found</h1>
      <p className="text-sm text-muted-foreground mt-1 max-w-xs">
        The page you're looking for doesn't exist or was moved.
      </p>
      <Link
        to="/"
        className="mt-6 bg-accent hover:bg-accent/90 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
      >
        Go home
      </Link>
    </div>
  );
}

export default NotFound;
