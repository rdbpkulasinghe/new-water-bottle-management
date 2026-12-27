import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Boxes,
  Warehouse,
  Users,
  Truck,
  Factory,
  X,
  FileText,
  Banknote,
  AlertTriangle,
} from "lucide-react";

export default function AdminSidebar({ open, setOpen }) {
  const location = useLocation();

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
      icon: Warehouse,
    },
    {
      name: "Filling",
      path: "/admin/filling",
      icon: Warehouse,
    },
    {
      name: "Production In",
      path: "/admin/production_in",
      icon: Factory,
    },

    {
      name: "Production Out",
      path: "/admin/production_out",
      icon: Factory,
    },

    {
      name: "Raw Materials IN",
      path: "/admin/raw-material-in",
      icon: Boxes,
    },

    {
      name: "Distribution",
      path: "/admin/distribution",
      icon: Truck,
    },
    {
      name: "Payments",
      path: "/admin/payments",
      icon: Banknote,
    },

    {
      name: "Suppliers",
      path: "/admin/Suppliers",
      icon: Truck,
    },

    {
      name: "Customers",
      path: "/admin/Customer",
      icon: Users,
    },

    {
      name: "Raw Materials",
      path: "/admin/raw-materials",
      icon: Boxes,
    },

    {
      name: "Users",
      path: "/admin/users",
      icon: Users,
    },
    {
      name: "Products",
      path: "/admin/products",
      icon: FileText,
    },
    {
      name: "Lorries",
      path: "/admin/lorries",
      icon: Truck,
    },
    {
      name: "Lorry Stock Management",
      path: "/lorry-stock",
      icon: Warehouse,
    },
    {
      name: "Damage",
      path: "/admin/damage",
      icon: AlertTriangle,
    },
  ];

  return (
    <>
      {/* MOBILE OVERLAY */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="
              fixed
              inset-0
              bg-black/50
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

          bg-gray-900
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
            border-gray-800
          "
        >
          <h2 className="text-xl font-bold">Admin Panel</h2>

          {/* MOBILE CLOSE */}
          <button onClick={() => setOpen(false)} className="md:hidden">
            <X size={25} />
          </button>
        </div>

        {/* MENU */}
        <ul
          className="
            p-4
            space-y-2
          "
        >
          {menuItems.map((item) => {
            const Icon = item.icon;

            const active = location.pathname === item.path;

            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className={`
                    flex
                    items-center
                    gap-3
                    p-3
                    rounded-lg

                    transition

                    ${
                      active
                        ? "bg-blue-600 text-white"
                        : "hover:bg-gray-800 hover:text-blue-400"
                    }
                  `}
                >
                  <Icon size={20} />

                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </aside>
    </>
  );
}
