import { Navigate, Outlet } from "react-router-dom";
import type { User, UserRole } from "../types/auth";

interface ProtectedRouteProps {
  role?: UserRole;
}

export default function ProtectedRoute({
  role,
}: ProtectedRouteProps) {
  const userJson = localStorage.getItem("user");

  if (!userJson) {
    return <Navigate to="/login" replace />;
  }

  let user: User;

  try {
    user = JSON.parse(userJson) as User;
  } catch {
    localStorage.removeItem("user");
    localStorage.removeItem("accessToken");

    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    return (
      <Navigate
        to={user.role === "teacher" ? "/teacher" : "/student"}
        replace
      />
    );
  }

  return <Outlet />;
}