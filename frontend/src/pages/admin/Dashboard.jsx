export default function AdminDashboard() {
  const user = JSON.parse(localStorage.getItem("user"));

  return (
    <div>
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>

      <p className="mt-2">
        Welcome, <b>{user?.username}</b>
      </p>

      <p>
        Role: <b>{user?.role}</b>
      </p>
    </div>
  );
}
