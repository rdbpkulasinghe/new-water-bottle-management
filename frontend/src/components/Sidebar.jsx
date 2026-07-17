import {
  LayoutDashboard,
  Boxes,
  Factory,
  PackageCheck,
  Truck,
  FileText,
  Menu,
  X,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";
import { useState } from "react";

export default function Sidebar() {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const menus = [
    {
      name: "Dashboard",
      path: "/",
      icon: <LayoutDashboard size={20} />,
    },
    {
      name: "Suppliers",
      path: "/suppliers",
      icon: <Truck size={20} />,
    },
    {
      name: "Raw Materials",
      path: "/raw-materials",
      icon: <Boxes size={20} />,
    },
    {
      name: "Raw Materials IN",
      path: "/raw-material-in",
      icon: <Boxes size={20} />,
    },
    {
      name: "Raw Material Stock",
      path: "/raw-material-stock",
      icon: <PackageCheck size={20} />,
    },
    {
      name: "Production IN",
      path: "/production_In",
      icon: <Factory size={20} />,
    },
    {
      name: "Production OUT",
      path: "/production_out",
      icon: <Factory size={20} />,
    },
    {
      name: "Finished Goods",
      path: "/finished-goods",
      icon: <PackageCheck size={20} />,
    },
    {
      name: "Distribution",
      path: "/distribution",
      icon: <Truck size={20} />,
    },
    {
      name: "Users",
      path: "/users",
      icon: <Truck size={20} />,
    },
    {
      name: "Customer",
      path: "/customer",
      icon: <Truck size={20} />,
    },
    {
      name: "Reports",
      path: "/reports",
      icon: <FileText size={20} />,
    },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 w-full bg-blue-900 text-white p-4 flex justify-between items-center z-50">
        <h1 className="text-xl font-bold">Water Bottle</h1>

        <button onClick={() => setOpen(!open)}>
          {open ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Overlay */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="md:hidden fixed inset-0 bg-black/50 z-40"
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed md:static
          top-0 left-0
          w-64
          bg-blue-900 text-white
          h-screen
          p-5
          overflow-y-auto
          z-50

          transform transition-transform duration-300

          ${open ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        <h1 className="text-2xl font-bold mb-10">Water Bottle</h1>

        <div className="space-y-3">
          {menus.map((menu, index) => (
            <Link
              key={index}
              to={menu.path}
              onClick={() => setOpen(false)}
              className={`
                flex items-center gap-3
                p-3 rounded-lg
                transition-all

                ${
                  location.pathname === menu.path
                    ? "bg-white text-blue-900"
                    : "hover:bg-blue-800"
                }
              `}
            >
              {menu.icon}
              <span>{menu.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
