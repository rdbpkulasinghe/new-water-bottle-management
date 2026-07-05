import AdminSidebar from "./AdminSidebar";
import Navbar from "../../components/Navbar";

export default function AdminLayout({ children }) {
  return (
    <div className="flex">
      <AdminSidebar />

      <div className="flex-1 bg-gray-100 min-h-screen">
        <Navbar />

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
