import { useEffect, useState } from "react";
import { api } from "../services/api";
import type {
  Participant,
  Question,
  Quiz,
} from "../types/quiz";

interface StudentGameProps {
  quiz: Quiz;
  participant: Participant;
  onFinish: () => void;
}

const QUESTION_TIME = 15;

export default function StudentGame({
  quiz: initialQuiz,
  participant,
  onFinish,
}: StudentGameProps) {
  const [quiz, setQuiz] = useState(initialQuiz);
  const [question, setQuestion] =
    useState<Question | null>(null);

  const [timeLeft, setTimeLeft] =
    useState(QUESTION_TIME);

  const [selectedAnswer, setSelectedAnswer] =
    useState<number | null>(null);

  const [answerSent, setAnswerSent] =
    useState(false);

  const [loading, setLoading] = useState(true);

  const loadGame = async () => {
    try {
      const quizResponse = await api.get<Quiz>(
        `/quizzes/${quiz.id}`,
      );

      const updatedQuiz = quizResponse.data;

      setQuiz(updatedQuiz);

      if (updatedQuiz.status === "finished") {
        onFinish();
        return;
      }

      if (updatedQuiz.status !== "started") {
        return;
      }

      const questionsResponse = await api.get<Question[]>(
        `/questions?quizId=${quiz.id}`,
      );

      const currentQuestion =
        questionsResponse.data[updatedQuiz.currentQuestion];

      setQuestion(currentQuestion);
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
  }, [quiz.id]);

  useEffect(() => {
    if (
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
  }, [quiz.questionStartedAt, quiz.status]);

  useEffect(() => {
    setSelectedAnswer(null);
    setAnswerSent(false);
  }, [quiz.currentQuestion]);

  const handleAnswer = async (answerIndex: number) => {
    if (
      answerSent ||
      !question ||
      quiz.status !== "started"
    ) {
      return;
    }

    setSelectedAnswer(answerIndex);
    setAnswerSent(true);

    const isCorrect =
      answerIndex === question.correctAnswer;

    const score = isCorrect
      ? Math.round(
          question.points *
            (0.3 + (timeLeft / QUESTION_TIME) * 0.7),
        )
      : 0;

    try {
      await api.post("/answers", {
        quizId: quiz.id,
        questionId: question.id,
        participantId: participant.id,
        selectedAnswer: answerIndex,
        isCorrect,
        score,
        answeredAt: new Date().toISOString(),
      });

      await api.patch(
        `/participants/${participant.id}`,
        {
          score: participant.score + score,
        },
      );
    } catch (requestError) {
      console.error(requestError);
    }
  };

  if (loading || !question) {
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
                  disabled={answerSent || timeLeft === 0}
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
        </section>
      </div>
    </main>
  );
}