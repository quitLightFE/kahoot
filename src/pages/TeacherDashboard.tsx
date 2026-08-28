import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import type {
  CreateQuestionRequest,
  CreateQuizRequest,
  Quiz,
} from "../types/quiz";
import type { User } from "../types/auth";

interface QuestionForm {
  question: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

const createEmptyQuestion = (): QuestionForm => ({
  question: "",
  options: ["", "", "", ""],
  correctAnswer: 0,
  points: 100,
});

const generateQuizCode = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  return Array.from({ length: 6 }, () => {
    const index = Math.floor(Math.random() * chars.length);
    return chars[index];
  }).join("");
};

export default function TeacherDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<QuestionForm[]>([
    createEmptyQuestion(),
  ]);

  // Состояния для JSON импорта
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonInput, setJsonInput] = useState("");
  const [jsonError, setJsonError] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  const loadQuizzes = async (teacherId: number) => {
    try {
      setLoadingQuizzes(true);

      const response = await api.get<Quiz[]>(
        `/quizzes?teacherId=${teacherId}`,
      );

      setQuizzes(response.data);
    } catch (requestError) {
      console.error(requestError);
      setError("Не удалось загрузить квизы");
    } finally {
      setLoadingQuizzes(false);
    }
  };

  useEffect(() => {
    if (!user) {
      return;
    }

    void loadQuizzes(user.id);
  }, [user]);

  const updateQuestion = (
    questionIndex: number,
    field: keyof QuestionForm,
    value: string | number | string[],
  ) => {
    setQuestions((current) =>
      current.map((question, index) => {
        if (index !== questionIndex) {
          return question;
        }

        return {
          ...question,
          [field]: value,
        };
      }),
    );
  };

  const updateOption = (
    questionIndex: number,
    optionIndex: number,
    value: string,
  ) => {
    setQuestions((current) =>
      current.map((question, index) => {
        if (index !== questionIndex) {
          return question;
        }

        const options = [...question.options];
        options[optionIndex] = value;

        return {
          ...question,
          options,
        };
      }),
    );
  };

  const addQuestion = () => {
    setQuestions((current) => [
      ...current,
      createEmptyQuestion(),
    ]);
  };

  const removeQuestion = (questionIndex: number) => {
    if (questions.length === 1) {
      return;
    }

    setQuestions((current) =>
      current.filter(
        (_, index) => index !== questionIndex,
      ),
    );
  };

  // Валидация и применение JSON
  const handleApplyJson = () => {
    try {
      setJsonError("");
      const parsed = JSON.parse(jsonInput);

      if (!parsed.title || typeof parsed.title !== "string") {
        throw new Error("Неверный формат: отсутствует или некорректен 'title'");
      }

      if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        throw new Error("Неверный формат: 'questions' должен быть непустым массивом");
      }

      const newQuestions: QuestionForm[] = parsed.questions.map((q: any, i: number) => {
        if (!q.question || typeof q.question !== "string") {
          throw new Error(`Ошибка в вопросе ${i + 1}: отсутствует 'question'`);
        }
        if (!Array.isArray(q.options) || q.options.length < 2) {
          throw new Error(`Ошибка в вопросе ${i + 1}: 'options' должен содержать минимум 2 варианта`);
        }
        if (typeof q.correctAnswer !== "number" || q.correctAnswer < 0 || q.correctAnswer >= q.options.length) {
          throw new Error(`Ошибка в вопросе ${i + 1}: неверный 'correctAnswer' (индекс)`);
        }
        if (typeof q.points !== "number" || q.points <= 0) {
          throw new Error(`Ошибка в вопросе ${i + 1}: 'points' должен быть числом > 0`);
        }

        return {
          question: q.question,
          options: q.options.map(String),
          correctAnswer: q.correctAnswer,
          points: q.points,
        };
      });

      setTitle(parsed.title);
      setQuestions(newQuestions);
      setShowJsonImport(false);
      setJsonInput("");
    } catch (err: any) {
      setJsonError(err.message || "Ошибка парсинга JSON. Проверьте синтаксис.");
    }
  };

  const validate = (): string | null => {
    if (!title.trim()) {
      return "Введите название квиза";
    }

    if (questions.length === 0) {
      return "Добавьте хотя бы один вопрос";
    }

    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];

      if (!question.question.trim()) {
        return `Введите текст вопроса №${i + 1}`;
      }

      if (
        question.options.some(
          (option) => !option.trim(),
        )
      ) {
        return `Заполните все варианты ответа в вопросе №${i + 1}`;
      }

      if (question.points <= 0) {
        return `Количество баллов в вопросе №${i + 1} должно быть больше 0`;
      }
    }

    return null;
  };

  const handleCreateQuiz = async () => {
    if (!user) {
      return;
    }

    setError("");
    setSuccess("");

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      const code = generateQuizCode();

      const quizData: CreateQuizRequest = {
        title: title.trim(),
        code,
        teacherId: user.id,
        status: "waiting",
        currentQuestion: 0,
        questionStartedAt: null,
      };

      const quizResponse = await api.post<Quiz>(
        "/quizzes",
        quizData,
      );

      const quizId = quizResponse.data.id;

      for (const question of questions) {
        const questionData: CreateQuestionRequest = {
          quizId,
          question: question.question.trim(),
          options: question.options.map((option) =>
            option.trim(),
          ),
          correctAnswer: question.correctAnswer,
          points: question.points,
        };

        await api.post("/questions", questionData);
      }

      setSuccess(`Квиз создан. Код: ${code}`);
      setTitle("");
      setQuestions([createEmptyQuestion()]);

      await loadQuizzes(user.id);
    } catch (requestError) {
      console.error(requestError);
      setError("Не удалось создать квиз");
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (
    status: Quiz["status"],
  ) => {
    switch (status) {
      case "waiting":
        return "Ожидание";
      case "started":
        return "Идёт игра";
      case "finished":
        return "Завершён";
    }
  };

  const getStatusClass = (
    status: Quiz["status"],
  ) => {
    switch (status) {
      case "waiting":
        return "border-yellow-500/30 bg-yellow-500/10 text-yellow-400";
      case "started":
        return "border-green-500/30 bg-green-500/10 text-green-400";
      case "finished":
        return "border-slate-700 bg-slate-800 text-slate-400";
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    navigate("/login");
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <p className="text-slate-400">
          Загрузка...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">
              Teacher
            </p>

            <h1 className="text-3xl font-bold">
              Панель учителя
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            Выйти
          </button>
        </header>

        <section className="mb-8">
          <div className="mb-4">
            <h2 className="text-xl font-semibold">
              Мои квизы
            </h2>

            <p className="text-sm text-slate-400">
              Созданные вами викторины
            </p>
          </div>

          {loadingQuizzes ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-center text-slate-400">
              Загрузка...
            </div>
          ) : quizzes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900 p-8 text-center">
              <p className="text-slate-400">
                У вас пока нет квизов
              </p>

              <p className="mt-1 text-sm text-slate-600">
                Создайте первый квиз ниже
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {quizzes.map((quiz) => (
                <article
                  key={quiz.id}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">
                        {quiz.title}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Quiz #{quiz.id}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs ${getStatusClass(
                        quiz.status,
                      )}`}
                    >
                      {getStatusLabel(quiz.status)}
                    </span>
                  </div>

                  <div className="mt-5 rounded-lg bg-slate-950 p-4">
                    <p className="text-xs uppercase tracking-wider text-slate-500">
                      Код игры
                    </p>

                    <p className="mt-1 text-2xl font-bold tracking-[0.3em] text-blue-400">
                      {quiz.code}
                    </p>
                  </div>

                  {quiz.status === "waiting" && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/teacher/lobby/${quiz.id}`,
                        )
                      }
                      className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-blue-500"
                    >
                      Открыть lobby
                    </button>
                  )}
                  {quiz.status === "finished" && (
                    <button
                      type="button"
                      onClick={() => navigate(`/teacher/results/${quiz.id}`)}
                      className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
                    >
                      Смотреть результаты
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
          <div className="mb-8 flex items-start justify-between">
            <div>
              <h2 className="text-xl font-semibold">
                Создать квиз
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Добавьте название и вопросы для нового квиза.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowJsonImport(!showJsonImport);
                setJsonError("");
              }}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-700"
            >
              {showJsonImport ? "Ввести вручную" : "Импорт из JSON"}
            </button>
          </div>

          {/* Блок импорта JSON */}
          {showJsonImport ? (
            <div className="mb-8 rounded-xl border border-slate-700 bg-slate-950 p-5">
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Вставьте JSON код квиза
              </label>
              <textarea
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"title": "Пример", "questions": [{"question": "...", "options": ["1", "2"], "correctAnswer": 0, "points": 100}]}'
                className="h-64 w-full resize-y rounded-lg border border-slate-700 bg-slate-900 p-4 font-mono text-sm outline-none transition placeholder:text-slate-700 focus:border-blue-500"
              />
              {jsonError && (
                <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  {jsonError}
                </div>
              )}
              <button
                type="button"
                onClick={handleApplyJson}
                className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-blue-500"
              >
                Применить JSON
              </button>
            </div>
          ) : (
            <>
              {/* Стандартный ручной ввод */}
              <div className="mb-8">
                <label
                  htmlFor="quiz-title"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Название квиза
                </label>
                <input
                  id="quiz-title"
                  type="text"
                  value={title}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                  placeholder="Например: HTML Основы"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>

              <div className="space-y-6">
                {questions.map((question, questionIndex) => (
                  <article
                    key={questionIndex}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-5"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="font-semibold">
                        Вопрос {questionIndex + 1}
                      </h3>

                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            removeQuestion(questionIndex)
                          }
                          className="text-sm text-red-400 transition hover:text-red-300"
                        >
                          Удалить
                        </button>
                      )}
                    </div>

                    <div className="mb-5">
                      <label
                        htmlFor={`question-${questionIndex}`}
                        className="mb-2 block text-sm text-slate-400"
                      >
                        Текст вопроса
                      </label>
                      <input
                        id={`question-${questionIndex}`}
                        type="text"
                        value={question.question}
                        onChange={(event) =>
                          updateQuestion(
                            questionIndex,
                            "question",
                            event.target.value,
                          )
                        }
                        placeholder="Например: Что означает HTML?"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="mb-5">
                      <p className="mb-3 text-sm text-slate-400">
                        Варианты ответа
                      </p>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {question.options.map((option, optionIndex) => (
                          <div
                            key={optionIndex}
                            className={`rounded-lg border p-3 transition ${question.correctAnswer === optionIndex
                                ? "border-green-500 bg-green-500/10"
                                : "border-slate-700 bg-slate-900"
                              }`}
                          >
                            <div className="mb-2 flex items-center justify-between">
                              <span className="text-xs text-slate-500">
                                Вариант {optionIndex + 1}
                              </span>

                              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-400">
                                <input
                                  type="radio"
                                  name={`correct-${questionIndex}`}
                                  checked={
                                    question.correctAnswer === optionIndex
                                  }
                                  onChange={() =>
                                    updateQuestion(
                                      questionIndex,
                                      "correctAnswer",
                                      optionIndex,
                                    )
                                  }
                                />
                                Правильный
                              </label>
                            </div>

                            <input
                              type="text"
                              value={option}
                              onChange={(event) =>
                                updateOption(
                                  questionIndex,
                                  optionIndex,
                                  event.target.value,
                                )
                              }
                              placeholder={`Вариант ${optionIndex + 1}`}
                              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="w-full sm:w-48">
                      <label
                        htmlFor={`points-${questionIndex}`}
                        className="mb-2 block text-sm text-slate-400"
                      >
                        Максимальные баллы
                      </label>
                      <input
                        id={`points-${questionIndex}`}
                        type="number"
                        min="1"
                        value={question.points}
                        onChange={(event) =>
                          updateQuestion(
                            questionIndex,
                            "points",
                            Number(event.target.value),
                          )
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 outline-none focus:border-blue-500"
                      />
                    </div>
                  </article>
                ))}
              </div>

              <button
                type="button"
                onClick={addQuestion}
                className="mt-6 w-full rounded-lg border border-dashed border-slate-700 py-3 text-sm text-slate-400 transition hover:border-blue-500 hover:text-blue-400"
              >
                + Добавить вопрос
              </button>
            </>
          )}

          {/* Ошибки и сабмит */}
          {error && (
            <div className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-6 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-400">
              {success}
            </div>
          )}

          <button
            type="button"
            onClick={handleCreateQuiz}
            disabled={loading || showJsonImport}
            className={`mt-6 w-full rounded-lg px-5 py-3 font-semibold transition ${showJsonImport
                ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-500"
              } disabled:opacity-50`}
          >
            {loading ? "Создание..." : "Создать квиз"}
          </button>
        </section>
      </div>
    </main>
  );
}