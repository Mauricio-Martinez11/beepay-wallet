import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute() {
  return useAuth().token ? <Outlet /> : <Navigate to="/" replace />;
}
