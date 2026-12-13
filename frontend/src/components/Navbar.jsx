import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Settings } from "lucide-react";

export default function Navbar({ toggleSidebar }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "null");

  // Check whether the logged-in user is an admin
  const isAdmin = Number(user?.role_id) === 1;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role_id");

    setOpen(false);
    navigate("/", { replace: true });
  };

  const handleSettings = () => {
    setOpen(false);
    navigate("/admin/settings/batch-number");
  };

  return (
    <div
      className="
        bg-white
        shadow-sm
        px-4
        py-3
        flex
        justify-between
        items-center
        relative
      "
    >
      {/* LEFT */}
      <div className="flex items-center gap-3">
        {/* MOBILE MENU */}
        <button onClick={toggleSidebar} className="md:hidden text-gray-700">
          <Menu size={26} />
        </button>

        <h2
          className="
            text-lg
            sm:text-xl
            md:text-2xl
            font-semibold
          "
        >
          SISILMIN Water System
        </h2>
      </div>

      {/* RIGHT */}
      <div className="relative">
        {/* PROFILE */}
        <button
          onClick={() => setOpen(!open)}
          className="
            w-10
            h-10
            rounded-full
            bg-blue-900
            text-white
            flex
            items-center
            justify-center
            font-semibold
          "
        >
          {user?.username?.charAt(0).toUpperCase() || "U"}
        </button>

        {/* DROPDOWN */}
        {open && (
          <div
            className="
              absolute
              right-0
              top-12
              w-56
              bg-white
              rounded-lg
              shadow-lg
              border
              z-50
            "
          >
            {/* USER */}
            <div className="px-4 py-3 border-b">
              <p className="font-semibold text-sm">{user?.username}</p>

              <p
                className="
                  text-xs
                  text-gray-500
                  break-all
                "
              >
                {user?.email}
              </p>
            </div>

            {/* SETTINGS - ADMIN ONLY */}
            {isAdmin && (
              <button
                onClick={handleSettings}
                className="
                  w-full
                  flex
                  items-center
                  gap-3
                  text-left
                  px-4
                  py-3
                  text-sm
                  hover:bg-blue-50
                  text-gray-700
                "
              >
                <Settings size={17} />
                Settings
              </button>
            )}

            {/* LOGOUT */}
            <button
              onClick={handleLogout}
              className="
                w-full
                text-left
                px-4
                py-2
                text-sm
                hover:bg-red-500
                hover:text-white
                rounded-b-lg
              "
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
