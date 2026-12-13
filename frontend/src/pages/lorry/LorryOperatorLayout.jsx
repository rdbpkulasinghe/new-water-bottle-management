import { useState } from "react";
import Navbar from "../../components/Navbar";
import LorryOperatorSidebar from "./LorryOperatorSidebar";

export default function LorryOperatorLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-gray-100">
      <LorryOperatorSidebar
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />

      <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
        <div className="shrink-0">
          <Navbar
            toggleSidebar={() => setSidebarOpen((prev) => !prev)}
          />
        </div>

        <main className="flex-1 min-w-0 overflow-x-hidden overflow-y-auto bg-gray-50">
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}