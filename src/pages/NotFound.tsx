import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 via-purple-50 to-pink-50 px-6 overflow-hidden">

      {/* Floating Cartoon Elements */}
      <div className="absolute -top-20 -left-10 w-40 h-40 bg-yellow-300 rounded-full animate-bounce-slow opacity-70"></div>
      <div className="absolute top-10 right-10 w-32 h-32 bg-pink-300 rounded-full animate-bounce-fast opacity-60"></div>
      <div className="absolute bottom-10 left-20 w-24 h-24 bg-blue-300 rounded-full animate-bounce-slow opacity-50"></div>

      {/* Cartoon-style 404 */}
      <div className="relative z-10 flex flex-col items-center">
        <h1 className="text-8xl font-extrabold text-purple-600 animate-pulse">
          404
        </h1>
        <p className="mt-4 text-xl text-slate-700 font-medium">
          Oops! This page doesn’t exist.
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Route: <span className="text-purple-500 font-semibold">{location.pathname}</span>
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/"
            className="rounded-full bg-purple-500 px-6 py-3 font-semibold text-white shadow-lg transition-all duration-300 hover:scale-110 hover:bg-purple-600"
          >
            Go Home
          </Link>
          <button
            onClick={() => window.history.back()}
            className="rounded-full border border-purple-300 px-6 py-3 font-medium text-purple-700 transition-all duration-300 hover:bg-purple-100"
          >
            Go Back
          </button>
        </div>
      </div>

      {/* Optional: Animated floating stars */}
      <div className="absolute top-1/2 left-1/3 w-2 h-2 bg-white rounded-full animate-spin-slow opacity-50"></div>
      <div className="absolute bottom-1/3 right-1/4 w-1.5 h-1.5 bg-white rounded-full animate-spin-slower opacity-40"></div>
    </div>
  );
};

export default NotFound;
