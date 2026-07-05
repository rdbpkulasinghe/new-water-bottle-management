import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));
  // const role = localStorage.getItem("role");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");

    navigate("/");
  };

  return (
    <div className="bg-white shadow-sm p-4 flex justify-between items-center relative">
      {/* TITLE */}
      <h2 className="text-2xl font-semibold">Dashboard</h2>

      {/* RIGHT SIDE */}
      <div className="flex items-center gap-4 relative">
        {/* ROLE */}

        {/* PROFILE ICON */}
        <div
          onClick={() => setOpen(!open)}
          className="w-10 h-10 rounded-full bg-blue-900 text-white flex items-center justify-center cursor-pointer"
        >
          {user?.username?.charAt(0).toUpperCase() || "U"}
        </div>

        {/* DROPDOWN */}
        {open && (
          <div className="absolute right-0 top-14 w-40 bg-white shadow-lg rounded-md border z-50">
            {/* USER INFO */}
            <div className="px-3 py-2 border-b text-sm">
              <p className="font-semibold">{user?.username}</p>
              <p className="text-gray-500 text-xs">{user?.email}</p>
            </div>

            {/* LOGOUT */}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 hover:bg-red-500 hover:text-white text-sm"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
