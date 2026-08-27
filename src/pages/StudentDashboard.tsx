import { useState } from "react";
import StudentJoinQuiz from "./StudentJoinQuiz";
import StudentLobby from "./StudentLobby";
import type { User } from "../types/auth";
import type { Participant, Quiz } from "../types/quiz";
import StudentGame from "./StudentGame";
import StudentResults from "./StudentResults";
// import StudentGame from "./StudentGame";

interface StudentDashboardProps {
  user: User;
  onLogout: () => void;
}

// type StudentScreen = "dashboard" | "join" | "lobby";
// type StudentScreen = "dashboard" | "join" | "lobby" | "game";
type StudentScreen =
  | "dashboard"
  | "join"
  | "lobby"
  | "game"
  | "results";

export default function StudentDashboard({
  user,
  onLogout,
}: StudentDashboardProps) {
  const [screen, setScreen] = useState<StudentScreen>("dashboard");

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(null);

  const handleJoined = (joinedQuiz: Quiz, joinedParticipant: Participant) => {
    setQuiz(joinedQuiz);
    setParticipant(joinedParticipant);
    setScreen("lobby");
  };

  if (
  screen === "results" &&
  quiz &&
  participant
) {
  return (
    <StudentResults
      quiz={quiz}
      participant={participant}
      onExit={() => {
        setQuiz(null);
        setParticipant(null);
        setScreen("dashboard");
      }}
    />
  );
}

  if (screen === "game" && quiz && participant) {
    return (
      <StudentGame
        quiz={quiz}
        participant={participant}
        onFinish={() => {
          setScreen("results");
        }}
      />
    );
  }

  if (screen === "lobby" && quiz && participant) {
    return (
      <StudentLobby
        user={user}
        quiz={quiz}
        participant={participant}
        onExit={() => {
          setQuiz(null);
          setParticipant(null);
          setScreen("dashboard");
        }}
        onStart={(startedQuiz) => {
  setQuiz(startedQuiz);
  setScreen("game");
}}
      />
    );
  }

  if (screen === "join") {
    return (
      <StudentJoinQuiz
        user={user}
        onJoined={handleJoined}
        onBack={() => setScreen("dashboard")}
      />
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">Student</p>

            <h1 className="text-3xl font-bold">Панель ученика</h1>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            Выйти
          </button>
        </header>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => setScreen("join")}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-left transition hover:border-blue-500 hover:bg-slate-800"
          >
            <div className="text-3xl">+</div>

            <h2 className="mt-4 text-xl font-semibold">Играть</h2>

            <p className="mt-2 text-sm text-slate-400">
              Введите код игры и присоединитесь к квизу
            </p>
          </button>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-500">Ваш аккаунт</p>

            <h2 className="mt-2 text-xl font-semibold">{user.email}</h2>

            <p className="mt-2 text-sm text-slate-400">Роль: ученик</p>
          </div>
        </section>
      </div>
    </main>
  );
}
