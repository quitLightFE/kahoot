import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api";
import type {
  Participant,
  Question,
  Quiz,
} from "../types/quiz";

const QUESTION_TIME = 15;

export default function TeacherGame() {
  const navigate = useNavigate();
  const { quizId } = useParams<{ quizId: string }>();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [participants, setParticipants] = useState<Participant[]>(
    [],
  );
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);
  const [loading, setLoading] = useState(true);
  const [changingQuestion, setChangingQuestion] = useState(false);

  const loadGame = async () => {
    if (!quizId) {
      navigate("/teacher", { replace: true });
      return;
    }

    try {
      const [quizResponse, questionsResponse, participantsResponse] =
        await Promise.all([
          api.get<Quiz>(`/quizzes/${quizId}`),
          api.get<Question[]>(`/questions?quizId=${quizId}`),
          api.get<Participant[]>(`/participants?quizId=${quizId}`),
        ]);

      const updatedQuiz = quizResponse.data;

      setQuiz(updatedQuiz);
      setQuestions(questionsResponse.data);
      setParticipants(participantsResponse.data);

      if (updatedQuiz.status === "finished") {
        navigate("/teacher", { replace: true });
      }
    } catch (requestError) {
      console.error(requestError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGame();

    const interval = window.setInterval(() => {
      void loadGame();
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [quizId]);

  useEffect(() => {
    if (
      !quiz ||
      quiz.status !== "started" ||
      !quiz.questionStartedAt
    ) {
      return;
    }

    const updateTimer = () => {
      const startedAt = new Date(
        quiz.questionStartedAt!,
      ).getTime();

      const elapsed = Math.floor(
        (Date.now() - startedAt) / 1000,
      );

      const remaining = Math.max(
        0,
        QUESTION_TIME - elapsed,
      );

      setTimeLeft(remaining);
    };

    updateTimer();

    const interval = window.setInterval(
      updateTimer,
      250,
    );

    return () => {
      window.clearInterval(interval);
    };
  }, [quiz?.questionStartedAt, quiz?.status]);

  const handleNextQuestion = async () => {
    if (changingQuestion || !quiz) {
      return;
    }

    const nextQuestion = quiz.currentQuestion + 1;

    if (nextQuestion >= questions.length) {
      await handleFinish();
      return;
    }

    try {
      setChangingQuestion(true);

      const response = await api.patch<Quiz>(
        `/quizzes/${quiz.id}`,
        {
          currentQuestion: nextQuestion,
          questionStartedAt: new Date().toISOString(),
        },
      );

      setQuiz(response.data);
    } catch (requestError) {
      console.error(requestError);
    } finally {
      setChangingQuestion(false);
    }
  };

  const handleFinish = async () => {
    if (!quiz) return;
    try {
      setChangingQuestion(true);
      await api.patch<Quiz>(`/quizzes/${quiz.id}`, {
        status: "finished",
      });

      // Было: navigate("/teacher", { replace: true });
      // Стало:
      navigate(`/teacher/results/${quiz.id}`, { replace: true });

    } catch (requestError) {
      console.error(requestError);
    } finally {
      setChangingQuestion(false);
    }
  };

  if (loading || !quiz || !questions.length) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">
          Загрузка игры...
        </p>
      </main>
    );
  }

  const currentQuestion =
    questions[quiz.currentQuestion];

  if (!currentQuestion) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-red-400">
          Вопрос не найден
        </p>
      </main>
    );
  }

  const isLastQuestion =
    quiz.currentQuestion === questions.length - 1;

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">
              {quiz.title}
            </p>

            <h1 className="mt-1 text-2xl font-bold">
              Вопрос {quiz.currentQuestion + 1} из{" "}
              {questions.length}
            </h1>
          </div>

          <div
            className={`flex h-20 w-20 items-center justify-center rounded-full border-4 text-2xl font-bold ${timeLeft <= 5
                ? "border-red-500 text-red-400"
                : "border-blue-500 text-blue-400"
              }`}
          >
            {timeLeft}
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <section>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <p className="mb-3 text-sm text-slate-500">
                Вопрос
              </p>

              <h2 className="text-3xl font-bold">
                {currentQuestion.question}
              </h2>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {currentQuestion.options.map(
                (option, index) => (
                  <div
                    key={index}
                    className={`rounded-xl border p-5 ${index ===
                        currentQuestion.correctAnswer
                        ? "border-green-500/50 bg-green-500/10"
                        : "border-slate-800 bg-slate-900"
                      }`}
                  >
                    <span className="mr-3 text-slate-500">
                      {index + 1}.
                    </span>

                    {option}

                    {index ===
                      currentQuestion.correctAnswer && (
                        <span className="ml-3 text-xs text-green-400">
                          Правильный
                        </span>
                      )}
                  </div>
                ),
              )}
            </div>

            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">
                  Ответов участников
                </span>

                <span className="font-semibold">
                  {participants.length}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void handleNextQuestion()
              }
              disabled={changingQuestion}
              className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-4 font-bold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {changingQuestion
                ? "Загрузка..."
                : isLastQuestion
                  ? "Завершить игру"
                  : "Следующий вопрос →"}
            </button>
          </section>

          <aside className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                Участники
              </h2>

              <span className="rounded-full bg-slate-800 px-3 py-1 text-sm">
                {participants.length}
              </span>
            </div>

            <div className="mt-4 space-y-2">
              {[...participants]
                .sort((a, b) => b.score - a.score)
                .map((participant, index) => (
                  <div
                    key={participant.id}
                    className="flex items-center justify-between rounded-lg bg-slate-950 px-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-5 text-sm text-slate-600">
                        {index + 1}
                      </span>

                      <span className="truncate text-sm">
                        {participant.username}
                      </span>
                    </div>

                    <span className="ml-2 text-sm font-semibold text-blue-400">
                      {participant.score}
                    </span>
                  </div>
                ))}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}