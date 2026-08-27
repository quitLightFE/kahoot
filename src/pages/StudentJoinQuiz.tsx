import { useState } from "react";
import { api } from "../services/api";
import type {
  CreateParticipantRequest,
  Participant,
  Quiz,
} from "../types/quiz";
import type { User } from "../types/auth";

interface StudentJoinQuizProps {
  user: User;
  onJoined: (quiz: Quiz, participant: Participant) => void;
  onBack: () => void;
}

export default function StudentJoinQuiz({
  user,
  onJoined,
  onBack,
}: StudentJoinQuizProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async () => {
    setError("");

    const normalizedCode = code.trim().toUpperCase();

    if (!normalizedCode) {
      setError("Введите код игры");
      return;
    }

    try {
      setLoading(true);

      const quizResponse = await api.get<Quiz[]>(
        `/quizzes?code=${normalizedCode}`,
      );

      const quiz = quizResponse.data[0];

      if (!quiz) {
        setError("Квиз с таким кодом не найден");
        return;
      }

      if (quiz.status !== "waiting") {
        setError("Этот квиз уже начался или завершён");
        return;
      }

      const existingParticipantResponse = await api.get<Participant[]>(
        `/participants?quizId=${quiz.id}&studentId=${user.id}`,
      );

      const existingParticipant =
        existingParticipantResponse.data[0];

      if (existingParticipant) {
        onJoined(quiz, existingParticipant);
        return;
      }

      const participantData: CreateParticipantRequest = {
        quizId: quiz.id,
        studentId: user.id,
        username: user.email,
        score: 0,
      };

      const participantResponse = await api.post<Participant>(
        "/participants",
        participantData,
      );

      onJoined(quiz, participantResponse.data);
    } catch (requestError) {
      console.error(requestError);
      setError("Не удалось подключиться к квизу");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto flex min-h-[80vh] max-w-md items-center justify-center">
        <section className="w-full rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
          <button
            type="button"
            onClick={onBack}
            className="mb-6 text-sm text-slate-400 transition hover:text-white"
          >
            ← Назад
          </button>

          <div className="text-center">
            <h1 className="text-3xl font-bold">
              Войти в игру
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Введите код, который дал учитель
            </p>
          </div>

          <div className="mt-8">
            <label
              htmlFor="quiz-code"
              className="mb-2 block text-sm text-slate-400"
            >
              Код игры
            </label>

            <input
              id="quiz-code"
              type="text"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.toUpperCase())
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  void handleJoin();
                }
              }}
              maxLength={6}
              placeholder="ABC123"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-4 text-center text-2xl font-bold uppercase tracking-[0.3em] outline-none placeholder:text-slate-700 focus:border-blue-500"
            />
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleJoin()}
            disabled={loading}
            className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Подключение..." : "Войти в игру"}
          </button>
        </section>
      </div>
    </main>
  );
}