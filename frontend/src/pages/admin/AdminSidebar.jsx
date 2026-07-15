import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LayoutDashboard, Boxes, Warehouse } from "lucide-react";

export default function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);

  const menuItems = [
    {
      name: "Dashboard",
      path: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Raw Material Stock",
      path: "/admin/raw-material-stock",
      icon: Warehouse,
    },
    {
      name: "Finished Goods",
      path: "/admin/finished-goods",
      icon: Boxes,
    },
    {
      name: "Production In",
      path: "/admin/production_in",
      icon: Boxes,
    },
    {
      name: "Production Out",
      path: "/admin/production_out",
      icon: Boxes,
    },

    {
      name: "Raw Materials IN",
      path: "/admin/raw-material-in",
      icon: Boxes,
    },

    {
      name: "Distribution",
      path: "/admin/distribution",
      icon: Boxes,
    },
    {
      name: "Suppliers",
      path: "/admin/Suppliers",
      icon: Boxes,
    },
    {
      name: "Customers",
      path: "/admin/Customer",
      icon: Boxes,
    },
    {
      name: "Raw Materials",
      path: "/admin/raw-materials",
      icon: Boxes,
    },
    {
      name: "Users",
      path: "/admin/users",
      icon: Boxes,
    },
  ];

  return (
    <>
      {/* Mobile Header */}
      <div className="bg-gray-900 text-white p-4 flex justify-between items-center md:hidden w-full fixed top-0 left-0 z-50">
        <h2 className="text-xl font-bold">Admin Panel</h2>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="focus:outline-none"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed top-0 left-0 h-screen 
          bg-gray-900 text-white p-5
          pt-20 md:pt-5
          z-40 w-64

          transform transition-transform duration-300

          md:translate-x-0 md:sticky md:top-0

          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <h2
          className="
          text-xl font-bold mb-6 
          border-b border-gray-800 
          pb-3 hidden md:block
        "
        >
          Admin Panel
        </h2>

        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className="
                      flex items-center gap-3
                      p-3 rounded-lg
                      hover:bg-gray-800
                      hover:text-blue-400
                      transition
                    "
                >
                  <Icon size={20} />

                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
