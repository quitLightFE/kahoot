import { useState } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import type { User } from "./types/auth";

type AuthPage = "login" | "register";

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("user");

    if (!savedUser) {
      return null;
    }

    return JSON.parse(savedUser) as User;
  });

  const [authPage, setAuthPage] = useState<AuthPage>("login");

  function handleAuth(user: User) {
    setUser(user);
  }

  function logout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    setUser(null);
    setAuthPage("login");
  }

  if (!user) {
    if (authPage === "register") {
      return (
        <Register
          onRegister={handleAuth}
          onLoginClick={() => setAuthPage("login")}
        />
      );
    }

    return (
      <Login
        onLogin={handleAuth}
        onRegisterClick={() => setAuthPage("register")}
      />
    );
  }

  if (user.role === "teacher") {
    return <TeacherDashboard user={user} onLogout={logout} />;
  }

  return <StudentDashboard user={user} onLogout={logout} />;
}
