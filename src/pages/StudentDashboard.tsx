import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import type { User } from "../types/auth";
import type { Participant, Quiz } from "../types/quiz";

// Вспомогательный интерфейс для истории игр
interface QuizHistoryItem {
  participant: Participant;
  quiz: Quiz;
}

export default function StudentDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<QuizHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userJson = localStorage.getItem("user");

    if (!userJson) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      const currentUser = JSON.parse(userJson) as User;
      setUser(currentUser);
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("accessToken");
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!user) return;

    const loadHistory = async () => {
      try {
        // Получаем все участия текущего ученика
        const participantsRes = await api.get<Participant[]>(
          `/participants?studentId=${user.id}`
        );
        const participants = participantsRes.data;

        // Для каждого участия подтягиваем информацию о квизе
        const historyData = await Promise.all(
          participants.map(async (p) => {
            const quizRes = await api.get<Quiz>(`/quizzes/${p.quizId}`);
            return {
              participant: p,
              quiz: quizRes.data,
            };
          })
        );

        // Сортируем так, чтобы новые игры были сверху (по ID квиза)
        setHistory(historyData.sort((a, b) => b.quiz.id - a.quiz.id));
      } catch (error) {
        console.error("Не удалось загрузить историю", error);
      } finally {
        setLoading(false);
      }
    };

    void loadHistory();
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">Загрузка...</p>
      </main>
    );
  }

  const getStatusLabel = (status: Quiz["status"]) => {
    switch (status) {
      case "waiting":
        return "Ожидание начала";
      case "started":
        return "В процессе";
      case "finished":
        return "Завершён";
    }
  };

  const getStatusClass = (status: Quiz["status"]) => {
    switch (status) {
      case "waiting":
        return "border-yellow-500/30 bg-yellow-500/10 text-yellow-400";
      case "started":
        return "border-blue-500/30 bg-blue-500/10 text-blue-400";
      case "finished":
        return "border-slate-700 bg-slate-800 text-slate-400";
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">Student</p>
            <h1 className="text-3xl font-bold">Панель ученика</h1>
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
            className="rounded-2xl border border-blue-500/30 bg-blue-600/10 p-6 text-left transition hover:border-blue-500 hover:bg-blue-600/20"
          >
            <div className="text-3xl text-blue-400">+</div>
            <h2 className="mt-4 text-xl font-semibold text-blue-100">Играть</h2>
            <p className="mt-2 text-sm text-blue-200/70">
              Введите код игры и присоединитесь к квизу
            </p>
          </button>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-500">Ваш аккаунт</p>
            <h2 className="mt-2 text-xl font-semibold">{user.email}</h2>
            <p className="mt-2 text-sm text-slate-400">Роль: ученик</p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="mb-6 text-2xl font-bold">Мои игры</h2>
          
          {loading ? (
            <p className="text-slate-500">Загрузка истории...</p>
          ) : history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center">
              <p className="text-slate-400">Вы пока не сыграли ни в один квиз</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {history.map((item) => (
                <article
                  key={item.quiz.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900 p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="font-semibold text-lg line-clamp-1">
                        {item.quiz.title}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${getStatusClass(
                          item.quiz.status
                        )}`}
                      >
                        {getStatusLabel(item.quiz.status)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-400">
                      Ваш результат: <span className="font-bold text-white">{item.participant.score}</span> очков
                    </p>
                  </div>

                  {item.quiz.status === "finished" ? (
                    <button
                      onClick={() => navigate(`/student/results/${item.quiz.id}`)}
                      className="mt-5 w-full rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
                    >
                      Посмотреть результаты
                    </button>
                  ) : (
                    <button
                      onClick={() => navigate(`/student/lobby/${item.quiz.id}`)}
                      className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-blue-500"
                    >
                      Вернуться в игру
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}