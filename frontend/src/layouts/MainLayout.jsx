import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

export default function MainLayout({ children }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />

      <main
        className="
          flex-1
          overflow-y-auto
          bg-gray-100
          p-5
          pt-20
          md:pt-5
        "
      >
        {children}
      </main>
    </div>
  );
}
