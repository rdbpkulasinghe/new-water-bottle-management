import { Navigate } from "react-router-dom";

export default function AdminRoute({ children }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (!user || user.role_id !== 1) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
