import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Warehouse,
  Truck,
  Banknote,
  Users,
  X,
} from "lucide-react";

export default function LorryOperatorSidebar({ open, setOpen }) {
  const location = useLocation();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/lorry-operator/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Lorry Stock",
      path: "/lorry-operator/stock",
      icon: Warehouse,
    },
    {
      name: "Distribution",
      path: "/lorry-operator/distributions",
      icon: Truck,
    },
    {
      name: "Payments",
      path: "/lorry-operator/payments",
      icon: Banknote,
    },
    {
      name: "Customer",
      path: "/lorry-operator/customer",
      icon: Users,
    },
  ];

  return (
    <>
      {/* MOBILE OVERLAY */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
          fixed md:static
          top-0 left-0
          h-screen w-64
          bg-gray-900 text-white
          z-50
          transition-transform duration-300
          overflow-y-auto
          ${open ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        {/* HEADER */}
        <div className="flex justify-between items-center p-5 border-b border-gray-800">
          <h2 className="text-xl font-bold">Lorry Panel</h2>

          <button onClick={() => setOpen(false)} className="md:hidden">
            <X size={25} />
          </button>
        </div>

        {/* MENU */}
        <ul className="p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;

            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className={`
                    flex items-center gap-3 p-3 rounded-lg transition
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
