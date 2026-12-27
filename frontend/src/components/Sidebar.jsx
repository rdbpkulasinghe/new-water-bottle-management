import {
  LayoutDashboard,
  Boxes,
  Factory,
  Truck,
  FileText,
  X,
  User,
  Warehouse,
  Users,
  Banknote,
  AlertTriangle,
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";

export default function Sidebar({ open, setOpen }) {
  const location = useLocation();
  const roleId = Number(localStorage.getItem("role_id"));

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
      icon: <Warehouse size={20} />,
    },
    {
      name: "Filling",
      path: "/filling",
      icon: <Warehouse size={20} />,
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
      icon: <Warehouse size={20} />,
    },
    {
      name: "Distribution",
      path: "/distribution",
      icon: <Truck size={20} />,
    },
    {
      name: "Payments",
      path: "/payments",
      icon: <Banknote size={20} />,
    },
    {
      name: "Users",
      path: "/users",
      icon: <User size={20} />,
    },
    {
      name: "Customer",
      path: "/customer",
      icon: <Users size={20} />,
    },

    {
      name: "Products",
      path: "/Products",
      icon: <FileText size={20} />,
    },
    {
      name: "Lorries",
      path: "/lorries",
      icon: <Truck size={20} />,
    },
    {
      name: "Lorry Stock Management",
      path: "/lorry-stock",
      icon: <Warehouse size={20} />,
    },
    {
      name: "Damage",
      path: "/damage",
      icon: <AlertTriangle size={20} />,
    },
  ];

  return (
    <>
      {/* OVERLAY MOBILE */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="
              fixed
              inset-0
              bg-black/40
              z-40
              md:hidden
            "
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
          fixed
          md:static
          top-0
          left-0
          h-screen
          w-64
          bg-blue-950
          text-white
          z-50
          transition-transform
          duration-300
          overflow-y-auto

          ${open ? "translate-x-0" : "-translate-x-full"}

          md:translate-x-0
        `}
      >
        {/* HEADER */}
        <div
          className="
            flex
            justify-between
            items-center
            p-5
            border-b
            border-gray-600
          "
        >
          <h2 className="text-xl font-bold">Operator Panel</h2>

          {/* MOBILE CLOSE */}
          <button onClick={() => setOpen(false)} className="md:hidden">
            <X size={25} />
          </button>
        </div>

        {/* MENU */}
        <nav className="px-3 space-y-2">
          {menus
            .filter(
              (menu) =>
                menu.path !== "/lorry-stock" || [1, 2, 4].includes(roleId),
            )
            .map((menu) => (
              <Link
                key={menu.path}
                to={menu.path}
                onClick={() => setOpen(false)}
                className={`
                flex
                items-center
                gap-3
                px-4
                py-3
                rounded-lg
                transition

                ${
                  location.pathname === menu.path
                    ? "bg-blue-600"
                    : "hover:bg-blue-800"
                }

              `}
              >
                {menu.icon}

                <span>{menu.name}</span>
              </Link>
            ))}
        </nav>
      </aside>
    </>
  );
}
