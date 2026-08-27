import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Participant, Quiz } from "../types/quiz";

interface StudentResultsProps {
  quiz: Quiz;
  participant: Participant;
  onExit: () => void;
}

export default function StudentResults({
  quiz,
  participant,
  onExit,
}: StudentResultsProps) {
  const [participants, setParticipants] = useState<
    Participant[]
  >([]);

  useEffect(() => {
    const loadResults = async () => {
      try {
        const response = await api.get<Participant[]>(
          `/participants?quizId=${quiz.id}`,
        );

        setParticipants(
          [...response.data].sort(
            (a, b) => b.score - a.score,
          ),
        );
      } catch (requestError) {
        console.error(requestError);
      }
    };

    void loadResults();
  }, [quiz.id]);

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
            onClick={onExit}
            className="mt-8 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-500"
          >
            Вернуться
          </button>
        </section>
      </div>
    </main>
  );
}