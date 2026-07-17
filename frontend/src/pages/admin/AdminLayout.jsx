import { useState } from "react";
import AdminSidebar from "./AdminSidebar";
import Navbar from "../../components/Navbar";

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* ADMIN SIDEBAR */}
      <AdminSidebar open={sidebarOpen} setOpen={setSidebarOpen} />

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col">
        <Navbar toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        <main
          className="
            flex-1
            overflow-y-auto
            bg-gray-100
            p-4
            sm:p-6
          "
        >
          {children}
        </main>
      </div>
    </div>
  );
}
