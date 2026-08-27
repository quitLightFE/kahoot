import { useNavigate } from "react-router-dom";
import type { User } from "../types/auth";

export default function StudentDashboard() {
  const navigate = useNavigate();

  const userJson = localStorage.getItem("user");

  let user: User | null = null;

  try {
    if (userJson) {
      user = JSON.parse(userJson) as User;
    }
  } catch {
    localStorage.removeItem("user");
    localStorage.removeItem("accessToken");
    navigate("/login", { replace: true });
  }

  if (!user) {
    navigate("/login", { replace: true });
    return null;
  }

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">Student</p>
            <h1 className="text-3xl font-bold">
              Панель ученика
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            Выйти
          </button>
        </header>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => navigate("/student/join")}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-left transition hover:border-blue-500 hover:bg-slate-800"
          >
            <div className="text-3xl">+</div>

            <h2 className="mt-4 text-xl font-semibold">
              Играть
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Введите код игры и присоединитесь к квизу
            </p>
          </button>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-500">
              Ваш аккаунт
            </p>

            <h2 className="mt-2 text-xl font-semibold">
              {user.email}
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Роль: ученик
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}