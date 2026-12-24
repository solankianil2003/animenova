import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEnvelope,
  faLock,
  faTimes,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/src/context/AuthContext";
import website_name from "@/src/config/website";

export default function AuthModal() {
  const {
    isAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    closeAuthModal,
    login,
    register,
  } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const isRegister = authModalMode === "register";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ username, email, password });
      } else {
        await login({ identifier: email, password });
      }
      setUsername("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Authentication failed. Please check your details."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10000000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={closeAuthModal}
    >
      <div
        className="bg-[#141622] border border-white/10 rounded-2xl w-full max-w-md p-6 text-white shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close modal"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-gray-300 hover:text-white transition"
        >
          <FontAwesomeIcon icon={faTimes} />
        </button>

        <h2 className="text-2xl font-bold text-[#ffe0a6] mb-1">
          {isRegister ? `Join ${website_name}` : "Welcome Back"}
        </h2>
        <p className="text-xs text-gray-400 mb-5">
          {isRegister
            ? "Create an account to save your Watchlist, Ratings, and host Watch2Gether rooms."
            : "Sign in to access your Watchlist, Ratings, and Watch2Gether."}
        </p>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 bg-[#0c0d14] p-1 rounded-xl border border-white/10 mb-5">
          <button
            type="button"
            onClick={() => {
              setAuthModalMode("login");
              setError("");
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              !isRegister
                ? "bg-[#ffe0a6] text-black"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalMode("register");
              setError("");
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              isRegister
                ? "bg-[#ffe0a6] text-black"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-500/15 border border-red-500/40 text-red-300 text-xs px-3 py-2.5 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {isRegister && (
            <div>
              <label className="block text-xs text-gray-300 mb-1">
                Username
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  required
                  minLength={2}
                  maxLength={24}
                  className="w-full bg-[#0c0d14] border border-white/10 focus:border-[#ffe0a6] rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none"
                />
                <FontAwesomeIcon
                  icon={faUser}
                  className="absolute left-3 top-3 text-gray-400 text-xs"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-gray-300 mb-1">
              {isRegister ? "Email" : "Email or Username"}
            </label>
            <div className="relative">
              <input
                type={isRegister ? "email" : "text"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  isRegister ? "you@example.com" : "Enter email or username"
                }
                required
                className="w-full bg-[#0c0d14] border border-white/10 focus:border-[#ffe0a6] rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none"
              />
              <FontAwesomeIcon
                icon={faEnvelope}
                className="absolute left-3 top-3 text-gray-400 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1">Password</label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
                minLength={6}
                className="w-full bg-[#0c0d14] border border-white/10 focus:border-[#ffe0a6] rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none"
              />
              <FontAwesomeIcon
                icon={faLock}
                className="absolute left-3 top-3 text-gray-400 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 bg-[#ffe0a6] hover:bg-[#ffd27d] disabled:opacity-60 text-black font-bold py-2.5 rounded-xl text-sm transition"
          >
            {submitting
              ? "Please wait..."
              : isRegister
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
