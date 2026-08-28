import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api";
import type {
  Answer,
  Participant,
  Question,
  Quiz,
} from "../types/quiz";

export default function TeacherResults() {
  const navigate = useNavigate();
  const { quizId } = useParams<{ quizId: string }>();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadResults = async () => {
      if (!quizId) {
        setError("ID квиза не найден");
        setLoading(false);
        return;
      }

      try {
        const [
          quizRes,
          participantsRes,
          questionsRes,
          answersRes,
        ] = await Promise.all([
          api.get<Quiz>(`/quizzes/${quizId}`),
          api.get<Participant[]>(`/participants?quizId=${quizId}`),
          api.get<Question[]>(`/questions?quizId=${quizId}`),
          api.get<Answer[]>(`/answers?quizId=${quizId}`),
        ]);

        setQuiz(quizRes.data);
        setParticipants(participantsRes.data.sort((a, b) => b.score - a.score));
        setQuestions(questionsRes.data);
        setAnswers(answersRes.data);
      } catch (err) {
        console.error(err);
        setError("Не удалось загрузить результаты");
      } finally {
        setLoading(false);
      }
    };

    void loadResults();
  }, [quizId]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">Загрузка результатов...</p>
      </main>
    );
  }

  if (error || !quiz) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-white">
        <p className="text-red-400 mb-4">{error || "Игра не найдена"}</p>
        <button
          onClick={() => navigate("/teacher")}
          className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700"
        >
          Вернуться на главную
        </button>
      </main>
    );
  }

  // Считаем общую статистику
  const totalParticipants = participants.length;
  const averageScore = totalParticipants > 0 
    ? Math.round(participants.reduce((acc, p) => acc + p.score, 0) / totalParticipants) 
    : 0;

  // Функция для расчета статистики по конкретному вопросу
  const getQuestionStats = (questionId: number) => {
    const questionAnswers = answers.filter((a) => a.questionId === questionId);
    const totalAnswers = questionAnswers.length;
    const correctAnswers = questionAnswers.filter((a) => a.isCorrect).length;
    const percentCorrect = totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0;

    return { totalAnswers, correctAnswers, percentCorrect };
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <button
            type="button"
            onClick={() => navigate("/teacher")}
            className="mb-6 text-sm text-slate-400 transition hover:text-white"
          >
            ← В панель управления
          </button>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-wider text-slate-500">
                Результаты игры • Код: {quiz.code}
              </p>
              <h1 className="mt-1 text-3xl font-bold">{quiz.title}</h1>
            </div>
            <span className="rounded-full border border-slate-700 bg-slate-800 px-4 py-1.5 text-sm font-medium text-slate-300">
              Завершён
            </span>
          </div>
        </header>

        {/* Общая статистика */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Участников</p>
            <p className="mt-2 text-4xl font-bold text-white">{totalParticipants}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Средний балл</p>
            <p className="mt-2 text-4xl font-bold text-blue-400">{averageScore}</p>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Лидерборд */}
          <section>
            <h2 className="mb-4 text-xl font-semibold">Таблица лидеров</h2>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              {participants.length === 0 ? (
                <p className="text-center text-slate-500 py-4">Никто не присоединился к игре.</p>
              ) : (
                <div className="space-y-3">
                  {participants.map((p, index) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-slate-950 p-4 border border-slate-800/50"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                            index === 0
                              ? "bg-yellow-500/20 text-yellow-500"
                              : index === 1
                              ? "bg-slate-300/20 text-slate-300"
                              : index === 2
                              ? "bg-amber-700/20 text-amber-500"
                              : "bg-slate-800 text-slate-500"
                          }`}
                        >
                          {index + 1}
                        </div>
                        <span className="font-medium text-slate-200">{p.username}</span>
                      </div>
                      <span className="font-bold text-blue-400">{p.score} <span className="text-xs font-normal text-slate-500">очков</span></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Статистика по вопросам */}
          <section>
            <h2 className="mb-4 text-xl font-semibold">Анализ вопросов</h2>
            <div className="space-y-4">
              {questions.map((q, index) => {
                const stats = getQuestionStats(q.id);
                return (
                  <div key={q.id} className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <p className="mb-1 text-sm font-medium text-slate-400">Вопрос {index + 1}</p>
                    <h3 className="mb-4 text-lg font-semibold">{q.question}</h3>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Правильных ответов:</span>
                        <span className="font-medium text-white">
                          {stats.percentCorrect}% ({stats.correctAnswers} из {stats.totalAnswers})
                        </span>
                      </div>
                      
                      {/* Прогресс-бар */}
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            stats.percentCorrect > 70 
                              ? "bg-green-500" 
                              : stats.percentCorrect > 30 
                              ? "bg-yellow-500" 
                              : "bg-red-500"
                          }`}
                          style={{ width: `${stats.percentCorrect}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}