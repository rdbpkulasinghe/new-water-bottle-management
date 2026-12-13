import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../../api/authApi";
import { Mail, Lock, Eye, EyeOff, LoaderCircle } from "lucide-react";
import logo from "../../assets/logo.jpg";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const res = await loginUser({
        email,
        password,
      });

      const { token, user } = res.data;
      console.log("LOGIN USER:", user);

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("role_id", user.role_id);

      console.log("SAVED TOKEN:", localStorage.getItem("token"));
      console.log("SAVED ROLE:", localStorage.getItem("role_id"));

      const roleId = Number(user.role_id);

      if (roleId === 1) {
        navigate("/admin/dashboard", { replace: true });
      } else if (roleId === 4) {
        console.log("BEFORE NAVIGATE:", roleId);
        navigate("/lorry-operator/dashboard", { replace: true });
        console.log("AFTER NAVIGATE");
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-gray-100">
      {/* LEFT SIDE */}

      <div className="hidden lg:flex flex-col justify-center items-center bg-blue-900 text-white relative overflow-hidden">
        {/* Background Shapes */}

        <div className="absolute -top-40 -left-40 w-96 h-96 bg-white/5 rounded-full"></div>

        <div className="absolute bottom-[-150px] right-[-100px] w-96 h-96 bg-white/5 rounded-full"></div>

        <div className="relative z-10 text-center px-10">
          {/* Logo */}

          <div className="bg-white rounded-2xl p-5 shadow-2xl inline-flex mb-8">
            <img
              src={logo}
              alt="Sisilmin Water Suppliers"
              className="w-28 h-28 object-contain"
            />
          </div>

          <h1 className="text-4xl xl:text-5xl font-bold leading-tight">
            Sisilmin Water
            <br />
            Suppliers (Pvt) Ltd.
          </h1>

          <h2 className="text-xl xl:text-2xl font-medium mt-5 text-blue-200">
            Enterprise Management System
          </h2>

          <p className="mt-8 text-blue-100 text-lg leading-8 max-w-md mx-auto">
            Streamline raw material management, production, inventory, finished
            goods and distribution through one secure centralized platform.
          </p>

          <div className="mt-14 text-blue-300 text-sm tracking-wide">
            Production • Inventory • Distribution
          </div>
        </div>
      </div>

      {/* RIGHT SIDE */}

      <div className="flex justify-center items-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-200 p-10">
          {/* Mobile Logo */}

          <div className="lg:hidden flex justify-center mb-8">
            <img src={logo} alt="Logo" className="w-28 h-28 object-contain" />
          </div>

          {/* Header */}

          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-800">Sign In</h2>

            <p className="text-gray-500 mt-2">
              Enter your credentials to access the system.
            </p>
          </div>

          {/* Error */}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 text-sm mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="
                    w-full
                    border
                    border-gray-300
                    rounded-xl
                    py-3
                    pl-12
                    pr-4
                    outline-none
                    focus:border-blue-900
                    focus:ring-2
                    focus:ring-blue-900
                    transition
                  "
                />
              </div>
            </div>

            {/* Password */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>

              <div className="relative">
                <Lock
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="
                    w-full
                    border
                    border-gray-300
                    rounded-xl
                    py-3
                    pl-12
                    pr-12
                    outline-none
                    focus:border-blue-900
                    focus:ring-2
                    focus:ring-blue-900
                    transition
                  "
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="
                    absolute
                    right-4
                    top-1/2
                    -translate-y-1/2
                    text-gray-500
                    hover:text-blue-900
                  "
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Button */}

            <button
              type="submit"
              disabled={loading}
              className="
                w-full
                bg-blue-900
                hover:bg-blue-800
                text-white
                py-3
                rounded-xl
                font-semibold
                transition
                duration-300
                flex
                justify-center
                items-center
                gap-2
                disabled:opacity-70
              "
            >
              {loading ? (
                <>
                  <LoaderCircle className="animate-spin" size={20} />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* Footer */}

          <div className="mt-8 border-t pt-5 text-center text-sm text-gray-500">
            © {new Date().getFullYear()} Sisilmin Water Suppliers (Pvt) Ltd.
            <br />
            All Rights Reserved.
          </div>
        </div>
      </div>
    </div>
  );
}
