import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api";
import type { User } from "../types/auth";
import type {
  Answer,
  Participant,
  Question,
  Quiz,
} from "../types/quiz";

export default function StudentResults() {
  const navigate = useNavigate();
  const { quizId } = useParams<{ quizId: string }>();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [myResult, setMyResult] = useState<Participant | null>(null);
  const [rank, setRank] = useState<number | null>(null);
  const [totalParticipants, setTotalParticipants] = useState<number>(0);
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [myAnswers, setMyAnswers] = useState<Answer[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStudentResults = async () => {
      const userJson = localStorage.getItem("user");
      if (!userJson || !quizId) {
        navigate("/login", { replace: true });
        return;
      }

      const user = JSON.parse(userJson) as User;

      try {
        // 1. Загружаем данные о квизе
        const quizRes = await api.get<Quiz>(`/quizzes/${quizId}`);
        setQuiz(quizRes.data);

        // 2. Загружаем всех участников для расчета места (ранга)
        const participantsRes = await api.get<Participant[]>(`/participants?quizId=${quizId}`);
        const allParticipants = participantsRes.data.sort((a, b) => b.score - a.score);
        
        setTotalParticipants(allParticipants.length);
        
        // Находим текущего ученика в списке участников
        const studentIndex = allParticipants.findIndex((p) => p.studentId === user.id);
        if (studentIndex === -1) {
          setError("Вы не принимали участие в этой игре");
          setLoading(false);
          return;
        }

        setMyResult(allParticipants[studentIndex]);
        setRank(studentIndex + 1); // Место = индекс + 1

        // 3. Загружаем вопросы и ответы ученика
        const [questionsRes, answersRes] = await Promise.all([
          api.get<Question[]>(`/questions?quizId=${quizId}`),
          api.get<Answer[]>(`/answers?quizId=${quizId}&participantId=${allParticipants[studentIndex].id}`),
        ]);

        setQuestions(questionsRes.data);
        setMyAnswers(answersRes.data);
      } catch (err) {
        console.error(err);
        setError("Не удалось загрузить результаты");
      } finally {
        setLoading(false);
      }
    };

    void loadStudentResults();
  }, [quizId, navigate]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">Сбор результатов...</p>
      </main>
    );
  }

  if (error || !quiz || !myResult) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-white">
        <p className="mb-4 text-red-400">{error || "Ошибка загрузки"}</p>
        <button
          onClick={() => navigate("/student")}
          className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700"
        >
          Вернуться на главную
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8">
          <button
            type="button"
            onClick={() => navigate("/student")}
            className="mb-6 text-sm text-slate-400 transition hover:text-white"
          >
            ← В панель управления
          </button>
          
          <h1 className="text-3xl font-bold">{quiz.title}</h1>
          <p className="mt-2 text-slate-400">Код игры: {quiz.code}</p>
        </header>

        {/* Главные показатели */}
        <div className="mb-8 grid gap-4 grid-cols-2 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 md:col-span-2">
            <p className="text-sm text-slate-400">Ваш счет</p>
            <p className="mt-1 text-4xl font-bold text-blue-400">{myResult.score} <span className="text-lg font-normal text-slate-500">очков</span></p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Ваше место</p>
            <p className="mt-1 text-4xl font-bold text-white">
              {rank} <span className="text-lg text-slate-500">/ {totalParticipants}</span>
            </p>
          </div>
        </div>

        {/* Разбор вопросов */}
        <section>
          <h2 className="mb-4 text-xl font-semibold">Разбор ответов</h2>
          
          <div className="space-y-4">
            {questions.map((question, index) => {
              // Ищем ответ ученика на этот вопрос
              const answer = myAnswers.find((a) => a.questionId === question.id);
              const isCorrect = answer?.isCorrect;
              const skipped = !answer; // Если ответа нет вообще (не успел)

              return (
                <div 
                  key={question.id} 
                  className={`rounded-xl border p-5 ${
                    isCorrect 
                      ? "border-green-500/30 bg-green-500/5" 
                      : skipped 
                      ? "border-slate-700 bg-slate-900" 
                      : "border-red-500/30 bg-red-500/5"
                  }`}
                >
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <h3 className="font-semibold text-lg">{index + 1}. {question.question}</h3>
                    <span className={`shrink-0 text-sm font-bold ${isCorrect ? 'text-green-400' : 'text-slate-500'}`}>
                      {answer ? answer.score : 0} / {question.points}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-sm">
                    {/* Что ответил ученик */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <span className="text-slate-400 min-w-[120px]">Ваш ответ:</span>
                      {skipped ? (
                        <span className="text-slate-500 italic">Время вышло (нет ответа)</span>
                      ) : (
                        <span className={`font-medium ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                          {question.options[answer.selectedAnswer]}
                        </span>
                      )}
                    </div>

                    {/* Показываем правильный ответ, если ученик ошибся или не ответил */}
                    {(!isCorrect || skipped) && (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="text-slate-400 min-w-[120px]">Правильный ответ:</span>
                        <span className="font-medium text-white">
                          {question.options[question.correctAnswer]}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}