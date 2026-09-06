import { useState } from "react";
import AdminSidebar from "./AdminSidebar";
import Navbar from "../../components/Navbar";

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-gray-100">
      {/* ADMIN SIDEBAR */}
      <AdminSidebar open={sidebarOpen} setOpen={setSidebarOpen} />

      {/* MAIN AREA */}
      <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
        {/* NAVBAR */}
        <div className="shrink-0">
          <Navbar toggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        </div>

        {/* CONTENT */}
        <main
          className="
            flex-1
            min-w-0
            overflow-x-hidden
            overflow-y-auto
            bg-gray-50
          "
        >
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
