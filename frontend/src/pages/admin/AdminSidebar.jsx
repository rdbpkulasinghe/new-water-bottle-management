import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LayoutDashboard, Users, BarChart3 } from "lucide-react";

export default function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);

  // Sidebar එක toggle කරන function එක
  const toggleSidebar = () => setIsOpen(!isOpen);

  return (
    <>
      {/* --- Mobile Header Bar (Mobile වලදී විතරක් උඩින්ම පේන බාර් එක) --- */}
      <div className="bg-gray-900 text-white p-4 flex justify-between items-center md:hidden w-full fixed top-0 left-0 z-50">
        <h2 className="text-xl font-bold">Admin Panel</h2>
        <button
          onClick={toggleSidebar}
          className="text-white focus:outline-none"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* --- Overlay Background (Mobile වලදී Sidebar එක ඇරුනම පිටුපස අඳුරු කරන කොටස) --- */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* --- Sidebar Container (Web සහ Mobile දෙකටම පොදුයි) --- */}
      <div
        className={`fixed top-0 left-0 h-screen bg-gray-900 text-white p-5 pt-20 md:pt-5 z-40 w-64 transform 
        transition-transform duration-300 ease-in-out md:translate-x-0 
        ${isOpen ? "translate-x-0" : "-translate-x-full"} md:sticky md:top-0`}
      >
        {/* Web වලදී විතරක් පේන Title එක */}
        <h2 className="text-xl font-bold mb-6 hidden md:block border-b border-gray-800 pb-3">
          Admin Panel
        </h2>

        {/* Navigation Links */}
        <ul className="space-y-2">
          <li>
            <Link
              to="/admin/dashboard"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 hover:text-blue-400 transition"
              onClick={() => setIsOpen(false)} // Link එකක් click කරාම mobile sidebar එක වැහෙන්න
            >
              <LayoutDashboard size={20} />
              <span>Dashboard</span>
            </Link>
          </li>

          <li>
            <Link
              to="/users"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 hover:text-blue-400 transition"
              onClick={() => setIsOpen(false)}
            >
              <Users size={20} />
              <span>Users</span>
            </Link>
          </li>

          <li>
            <Link
              to="/reports"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 hover:text-blue-400 transition"
              onClick={() => setIsOpen(false)}
            >
              <BarChart3 size={20} />
              <span>Reports</span>
            </Link>
          </li>
        </ul>
      </div>
    </>
  );
}
