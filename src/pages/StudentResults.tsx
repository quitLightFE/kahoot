import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api";
import type { User } from "../types/auth";
import type { Participant, Quiz } from "../types/quiz";

export default function StudentResults() {
  const navigate = useNavigate();
  const { quizId } = useParams<{ quizId: string }>();

  const [user, setUser] = useState<User | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [participant, setParticipant] =
    useState<Participant | null>(null);
  const [participants, setParticipants] =
    useState<Participant[]>([]);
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
    if (!quizId || !user) {
      return;
    }

    const loadResults = async () => {
      try {
        const [quizResponse, participantsResponse] =
          await Promise.all([
            api.get<Quiz>(`/quizzes/${quizId}`),
            api.get<Participant[]>(
              `/participants?quizId=${quizId}`,
            ),
          ]);

        const loadedQuiz = quizResponse.data;
        const loadedParticipants =
          participantsResponse.data;

        const sortedParticipants = [
          ...loadedParticipants,
        ].sort((a, b) => b.score - a.score);

        const currentParticipant =
          sortedParticipants.find(
            (item) => item.studentId === user.id,
          ) ?? null;

        setQuiz(loadedQuiz);
        setParticipants(sortedParticipants);
        setParticipant(currentParticipant);
      } catch (requestError) {
        console.error(requestError);
      } finally {
        setLoading(false);
      }
    };

    void loadResults();
  }, [quizId, user]);

  if (loading || !quiz || !participant) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">
          Загрузка результатов...
        </p>
      </main>
    );
  }

  const topThree = participants.slice(0, 3);

  const myPosition =
    participants.findIndex(
      (item) => item.id === participant.id,
    ) + 1;

  const currentParticipant =
    participants.find(
      (item) => item.id === participant.id,
    );

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-2xl">
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="text-center">
            <p className="text-sm text-slate-500">
              Игра завершена
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              {quiz.title}
            </h1>

            <p className="mt-3 text-slate-400">
              Результаты
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {topThree.map((item, index) => (
              <div
                key={item.id}
                className={`flex items-center justify-between rounded-xl border p-5 ${
                  index === 0
                    ? "border-yellow-500/40 bg-yellow-500/10"
                    : index === 1
                      ? "border-slate-500/40 bg-slate-500/10"
                      : "border-orange-500/40 bg-orange-500/10"
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-black">
                    {index + 1}
                  </span>

                  <span className="font-semibold">
                    {item.username}
                  </span>
                </div>

                <span className="font-bold text-blue-400">
                  {item.score}
                </span>
              </div>
            ))}
          </div>

          {currentParticipant && (
            <div className="mt-8 rounded-xl border border-blue-500/30 bg-blue-500/10 p-5 text-center">
              <p className="text-sm text-slate-400">
                Ваш результат
              </p>

              <p className="mt-2 text-3xl font-black">
                {currentParticipant.score}
              </p>

              <p className="mt-2 text-sm text-blue-400">
                Место: {myPosition}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate("/student")}
            className="mt-8 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-500"
          >
            Вернуться
          </button>
        </section>
      </div>
    </main>
  );
}