import { FormEvent, useState } from "react";
import { api } from "../services/api";
import type {
  LoginRequest,
  LoginResponse,
  User,
} from "../types/auth";

interface LoginProps {
  onLogin: (user: User) => void;
  onRegisterClick: () => void;
}

export default function Login({ onLogin, onRegisterClick }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    const data: LoginRequest = {
      email,
      password,
    };

    try {
      const response = await api.post<LoginResponse>(
        "/login",
        data
      );

      const { accessToken, user } = response.data;

      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("user", JSON.stringify(user));

      onLogin(user);
    } catch {
      setError("Неверный email или пароль");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl"
      >
        <h1 className="text-3xl font-bold">
          Quiz
        </h1>

        <p className="mt-2 text-gray-500">
          Войдите в аккаунт
        </p>

        <div className="mt-6">
          <label className="mb-2 block text-sm font-medium">
            Email
          </label>

          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="student@test.com"
            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-black"
          />
        </div>

        <div className="mt-4">
          <label className="mb-2 block text-sm font-medium">
            Пароль
          </label>

          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-black"
          />
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-500">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-black py-3 font-medium text-white disabled:opacity-50"
        >
          {loading ? "Входим..." : "Войти"}
        </button>
        <div className="mt-5 text-center text-sm text-gray-500">
  Нет аккаунта?{" "}
  <button
    type="button"
    onClick={onRegisterClick}
    className="font-medium text-black hover:underline"
  >
    Создать аккаунт
  </button>
</div>
      </form>
    </main>
  );
}