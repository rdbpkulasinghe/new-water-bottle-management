import {
  LayoutDashboard,
  Boxes,
  Factory,
  PackageCheck,
  Truck,
  FileText,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";

export default function Sidebar() {
  const location = useLocation();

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
    <div className="w-64 bg-blue-900 text-white min-h-screen p-5">
      <h1 className="text-2xl font-bold mb-10">Water Bottle</h1>

      <div className="space-y-3">
        {menus.map((menu, index) => (
          <Link
            key={index}
            to={menu.path}
            className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
              location.pathname === menu.path
                ? "bg-white text-blue-900"
                : "hover:bg-blue-800"
            }`}
          >
            {menu.icon}
            <span>{menu.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
