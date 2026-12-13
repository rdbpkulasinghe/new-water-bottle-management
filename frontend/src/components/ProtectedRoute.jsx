import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  const roleId = Number(localStorage.getItem("role_id"));

  if (!token) {
    return <Navigate to="/" replace />;
  }

 if (roleId === 4) {
  return <Navigate to="/lorry-operator/dashboard" replace />;
  
}
  return children;
}