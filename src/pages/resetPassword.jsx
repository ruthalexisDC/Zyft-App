import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../api/auth";
import { useAuth } from "../context/AuthContext";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("This password reset link is invalid or missing its token.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await resetPassword(token, newPassword);

      const { token: accessToken, user: userData } = response.data.data;

      if (!accessToken || !userData) {
        throw new Error("Unexpected password reset response.");
      }

      const normalizedUser = {
        ...userData,
        _id: userData._id || userData.id,
      };

      // Store the new access token and authenticated user.
      localStorage.setItem("token", accessToken);
      localStorage.setItem("user", JSON.stringify(normalizedUser));

      // Update Zyft's authentication context.
      setUser(normalizedUser);

      setSuccess(true);

      // The backend has already created a fresh session.
      setTimeout(() => {
        navigate("/home", { replace: true });
      }, 1500);
    } catch (err) {
      console.error("Password reset error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to reset your password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-black px-4 py-10 overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-purple-700/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-700/20 blur-[120px] rounded-full pointer-events-none" />

      <div className="relative w-full max-w-md rounded-[24px] border border-purple-500/20 bg-[#09090b] px-7 py-9 sm:px-8 shadow-2xl shadow-purple-950/10">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold tracking-wide text-white">
            ZYFT
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-gray-400">
            Create a new password for your account.
            <br />
            Choose something secure and easy to remember.
          </p>
        </div>

        {success ? (
          <div className="text-center py-6">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 text-2xl">
              ✓
            </div>

            <h2 className="text-xl font-semibold text-white">
              Password Reset Successful
            </h2>

            <p className="mt-3 text-sm text-gray-400">
              Your password has been updated. Redirecting you to Zyft...
            </p>
          </div>
        ) : !token ? (
          <div className="text-center">
            <p className="text-sm text-red-400">
              This password reset link is invalid or missing its token.
            </p>

            <Link
              to="/forgot-password"
              className="mt-6 inline-block text-sm text-purple-400 hover:text-purple-300 transition"
            >
              Request a new reset link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* New password */}
            <div>
              <label
                htmlFor="newPassword"
                className="mb-2 block text-sm font-medium text-gray-200"
              >
                New Password
              </label>

              <div className="relative">
                <input
                  id="newPassword"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter your new password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  disabled={loading}
                  className="w-full rounded-2xl border border-white/10 bg-[#19191b] px-4 py-4 pr-16 text-sm text-white placeholder-gray-500 outline-none transition focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-white"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Confirm password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-medium text-gray-200"
              >
                Confirm New Password
              </label>

              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  disabled={loading}
                  className="w-full rounded-2xl border border-white/10 bg-[#19191b] px-4 py-4 pr-16 text-sm text-white placeholder-gray-500 outline-none transition focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-white"
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <p className="text-xs text-gray-500">
              Password must contain between 8 and 128 characters.
            </p>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 py-4 text-sm font-semibold text-white shadow-lg shadow-purple-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Updating Password..." : "Reset Password"}
            </button>

            <div className="flex items-center gap-4 py-1">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-gray-500">OR</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <Link
              to="/login"
              className="block w-full rounded-2xl border border-white/15 py-3.5 text-center text-sm font-medium text-gray-300 transition hover:border-purple-500/50 hover:text-white"
            >
              Back to Login
            </Link>
          </form>
        )}

        <div className="mt-8 text-center text-xs leading-relaxed text-gray-600">
          Stay consistent. Stay strong.
          <br />
          Zyft helps you build habits without pressure.
        </div>
      </div>
    </div>
  );
}
