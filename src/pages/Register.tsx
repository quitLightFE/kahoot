import { useState } from "react";
import type { SubmitEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import type { LoginResponse } from "../types/auth";

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");

    if (username.trim().length < 3) {
      setError(
        "Логин должен содержать минимум 3 символа",
      );
      return;
    }

    if (password.length < 6) {
      setError(
        "Пароль должен содержать минимум 6 символов",
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Пароли не совпадают");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post<LoginResponse>(
        "/register",
        {
          email: username.trim(),
          password,
          role: "student",
        },
      );

      const { accessToken, user } = response.data;

      localStorage.setItem(
        "accessToken",
        accessToken,
      );

      localStorage.setItem(
        "user",
        JSON.stringify(user),
      );

      navigate("/student", { replace: true });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
      ) {
        const axiosError = error as {
          response?: {
            status?: number;
          };
        };

        if (axiosError.response?.status === 400) {
          setError("Этот логин уже занят");
          return;
        }
      }

      setError("Не удалось создать аккаунт");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-slate-700 p-8 shadow-xl text-white"
      >
        <h1 className="text-3xl font-bold">
          Создать аккаунт
        </h1>

        <p className="mt-2 text-gray-500">
          Придумайте логин и пароль
        </p>

        <div className="mt-6">
          <label
            htmlFor="username"
            className="mb-2 block text-sm font-medium"
          >
            Логин
          </label>

          <input
            id="username"
            type="text"
            value={username}
            onChange={(event) =>
              setUsername(event.target.value)
            }
            placeholder="Например: ali"
            autoComplete="username"
            required
            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-black"
          />
        </div>

        <div className="mt-4">
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-medium"
          >
            Пароль
          </label>

          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder="Минимум 6 символов"
            autoComplete="new-password"
            required
            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-black"
          />
        </div>

        <div className="mt-4">
          <label
            htmlFor="confirm-password"
            className="mb-2 block text-sm font-medium"
          >
            Повторите пароль
          </label>

          <input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(event) =>
              setConfirmPassword(event.target.value)
            }
            placeholder="Повторите пароль"
            autoComplete="new-password"
            required
            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-black"
          />
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-black py-3 font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "Создаём аккаунт..."
            : "Создать аккаунт"}
        </button>

        <div className="mt-5 text-center text-sm text-gray-500">
          Уже есть аккаунт?{" "}

          <button
            type="button"
            onClick={() => navigate("/login")}
            className="font-medium text-black hover:underline"
          >
            Войти
          </button>
        </div>
      </form>
    </main>
  );
}