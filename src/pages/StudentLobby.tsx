import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Participant, Quiz } from "../types/quiz";
import type { User } from "../types/auth";

interface StudentLobbyProps {
  user: User;
  quiz: Quiz;
  participant: Participant;
  onStart: (quiz: Quiz) => void;
  onExit: () => void;
}

export default function StudentLobby({
  user,
  quiz: initialQuiz,
  participant,
  onStart,
  onExit,
}: StudentLobbyProps) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [quiz, setQuiz] = useState(initialQuiz);
  const loadData = async () => {
    try {
      const [quizResponse, participantsResponse] = await Promise.all([
        api.get<Quiz>(`/quizzes/${initialQuiz.id}`),
        api.get<Participant[]>(`/participants?quizId=${initialQuiz.id}`),
      ]);

      const updatedQuiz = quizResponse.data;

      setQuiz(updatedQuiz);
      setParticipants(participantsResponse.data);

      if (updatedQuiz.status === "started") {
        onStart(updatedQuiz);
      }
    } catch (requestError) {
      console.error(requestError);
    }
  };

  useEffect(() => {
  void loadData();

  const interval = window.setInterval(() => {
    void loadData();
  }, 1000);

  return () => {
    window.clearInterval(interval);
  };
}, [initialQuiz.id]);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-2xl">
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="text-center">
            <p className="text-sm text-slate-400">Вы подключились к игре</p>

            <h1 className="mt-2 text-3xl font-bold">{quiz.title}</h1>

            <div className="mt-6 rounded-xl bg-slate-950 p-5">
              <p className="text-sm text-slate-500">Вы вошли как</p>

              <p className="mt-1 text-xl font-semibold">{user.email}</p>
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-blue-500/20 bg-blue-500/5 p-5 text-center">
            <div className="mx-auto mb-4 h-3 w-3 animate-pulse rounded-full bg-blue-500" />

            <h2 className="font-semibold">Ожидание учителя</h2>

            <p className="mt-1 text-sm text-slate-400">
              Игра начнётся, когда учитель нажмёт «Начать»
            </p>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Участники</h2>

              <span className="text-sm text-slate-500">
                {participants.length}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {participants.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-lg border px-4 py-3 ${
                    item.id === participant.id
                      ? "border-blue-500/40 bg-blue-500/10"
                      : "border-slate-800 bg-slate-950"
                  }`}
                >
                  <span className="font-medium">{item.username}</span>

                  {item.id === participant.id && (
                    <span className="ml-2 text-xs text-blue-400">Вы</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="mt-8 w-full rounded-lg border border-slate-700 px-4 py-3 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            Выйти из игры
          </button>
        </section>
      </div>
    </main>
  );
}
