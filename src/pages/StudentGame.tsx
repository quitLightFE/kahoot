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

const QUESTION_TIME = 15;

export default function StudentGame() {
  const navigate = useNavigate();
  const { quizId } = useParams<{ quizId: string }>();

  const [user, setUser] = useState<User | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [participant, setParticipant] =
    useState<Participant | null>(null);
  const [question, setQuestion] =
    useState<Question | null>(null);

  const [timeLeft, setTimeLeft] =
    useState(QUESTION_TIME);
  const [selectedAnswer, setSelectedAnswer] =
    useState<number | null>(null);
  const [answerSent, setAnswerSent] =
    useState(false);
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

    const loadGame = async () => {
      try {
        const [quizResponse, questionsResponse] =
          await Promise.all([
            api.get<Quiz>(`/quizzes/${quizId}`),
            api.get<Question[]>(
              `/questions?quizId=${quizId}`,
            ),
          ]);

        const updatedQuiz = quizResponse.data;

        const participantsResponse =
          await api.get<Participant[]>(
            `/participants?quizId=${quizId}&studentId=${user.id}`,
          );

        const currentParticipant =
          participantsResponse.data[0];

        if (!currentParticipant) {
          navigate("/student/join", {
            replace: true,
          });
          return;
        }

        setQuiz(updatedQuiz);
        setParticipant(currentParticipant);

        if (updatedQuiz.status === "finished") {
          navigate(`/student/results/${quizId}`, {
            replace: true,
          });
          return;
        }

        if (updatedQuiz.status !== "started") {
          navigate(`/student/lobby/${quizId}`, {
            replace: true,
          });
          return;
        }

        const currentQuestion =
          questionsResponse.data[
            updatedQuiz.currentQuestion
          ];

        setQuestion(currentQuestion ?? null);
      } catch (requestError) {
        console.error(requestError);
      } finally {
        setLoading(false);
      }
    };

    void loadGame();

    const interval = window.setInterval(() => {
      void loadGame();
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [quizId, user, navigate]);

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

  useEffect(() => {
    setSelectedAnswer(null);
    setAnswerSent(false);
  }, [quiz?.currentQuestion]);

  const handleAnswer = async (answerIndex: number) => {
    if (
      answerSent ||
      !question ||
      !quiz ||
      !participant ||
      quiz.status !== "started" ||
      timeLeft <= 0
    ) {
      return;
    }

    setSelectedAnswer(answerIndex);
    setAnswerSent(true);

    try {
      const existingAnswersResponse =
        await api.get<Answer[]>(
          `/answers?participantId=${participant.id}&questionId=${question.id}`,
        );

      if (existingAnswersResponse.data.length > 0) {
        return;
      }

      const isCorrect =
        answerIndex === question.correctAnswer;

      const score = isCorrect
        ? Math.round(
            question.points *
              (0.3 +
                (timeLeft / QUESTION_TIME) * 0.7),
          )
        : 0;

      await api.post<Answer>("/answers", {
        quizId: quiz.id,
        questionId: question.id,
        participantId: participant.id,
        selectedAnswer: answerIndex,
        isCorrect,
        score,
        answeredAt: new Date().toISOString(),
      });

      const updatedParticipant =
        await api.patch<Participant>(
          `/participants/${participant.id}`,
          {
            score: participant.score + score,
          },
        );

      setParticipant(updatedParticipant.data);
    } catch (requestError) {
      console.error(requestError);
      setAnswerSent(false);
      setSelectedAnswer(null);
    }
  };

  if (loading || !quiz || !participant || !question) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">
          Загрузка вопроса...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">
              {quiz.title}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Вопрос {quiz.currentQuestion + 1}
            </p>
          </div>

          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full border-4 text-xl font-bold ${
              timeLeft <= 5
                ? "border-red-500 text-red-400"
                : "border-blue-500 text-blue-400"
            }`}
          >
            {timeLeft}
          </div>
        </header>

        <section>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h1 className="text-2xl font-bold">
              {question.question}
            </h1>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {question.options.map((option, index) => {
              const selected =
                selectedAnswer === index;

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() =>
                    void handleAnswer(index)
                  }
                  disabled={
                    answerSent || timeLeft === 0
                  }
                  className={`min-h-24 rounded-xl border p-5 text-left font-medium transition ${
                    selected
                      ? "border-blue-500 bg-blue-500/20"
                      : "border-slate-800 bg-slate-900 hover:border-slate-600"
                  } disabled:cursor-not-allowed`}
                >
                  <span className="mr-3 text-slate-500">
                    {index + 1}.
                  </span>

                  {option}
                </button>
              );
            })}
          </div>

          {answerSent && (
            <div className="mt-6 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-center text-green-400">
              Ответ принят. Ждём следующий вопрос...
            </div>
          )}

          {timeLeft === 0 && !answerSent && (
            <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-center text-red-400">
              Время вышло
            </div>
          )}

          <div className="mt-6 text-center text-sm text-slate-500">
            Ваш счёт: {participant.score}
          </div>
        </section>
      </div>
    </main>
  );
}