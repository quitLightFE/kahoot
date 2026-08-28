import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api";
import type { Participant, Quiz } from "../types/quiz";

// interface TeacherLobbyProps {
// quiz: Quiz;
// }

export default function TeacherLobby() {
    const navigate = useNavigate();
    const { quizId } = useParams<{ quizId: string }>();

    const [quiz, setQuiz] = useState<Quiz | null>(null);
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [starting, setStarting] = useState(false);
    const [error, setError] = useState("");

    const loadData = async () => {
        if (!quizId) {
            setError("Игра не найдена")
            return;
        }
        try {
            const [quizResponse, participantsResponse] = await Promise.all([
                api.get<Quiz>(`/quizzes/${quizId}`),
                api.get<Participant[]>(`/participants?quizId=${quizId}`)
            ]);

            setQuiz(quizResponse.data);
            setParticipants(participantsResponse.data);
        } catch (requestError) {
            console.error(requestError);
        }
    };

    useEffect(() => {
        void loadData();

        const interval = window.setInterval(() => {
            void loadData();
        }, 2000);

        return () => {
            window.clearInterval(interval);
        };
    }, [quizId]);

    const handleStart = async () => {
        if (!quiz) {
            return;
        }
        try {
            setStarting(true);
            setError("");

            const startedAt = new Date().toISOString();

            const response = await api.patch<Quiz>(`/quizzes/${quiz.id}`, {
                status: "started",
                currentQuestion: 0,
                questionStartedAt: startedAt
            });

            setQuiz(response.data);

            navigate(`/teacher/game/${response.data.id}`);
        } catch (requestError) {
            console.error(requestError);
            setError("Не удалось начать игру");
        } finally {
            setStarting(false);
        }
    };

    const handleBack = () => {
        navigate("/teacher");
    };

    if (!quiz)
        return (
            <div className="min-h-dvh flex items-center justify-center flex-col text-white bg-slate-950">
                <h1 className="text-3xl">loading...</h1>
            </div>
        );

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
            <div className="mx-auto max-w-3xl">
                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="text-sm text-slate-400 transition hover:text-white"
                    >
                        ← Назад
                    </button>

                    <div className="mt-8 text-center">
                        <p className="text-sm text-slate-400">Код игры</p>

                        <div className="mt-2 text-5xl font-black tracking-[0.3em] text-blue-400">
                            {quiz.code}
                        </div>

                        <h1 className="mt-6 text-2xl font-bold">
                            {quiz.title}
                        </h1>

                        <p className="mt-2 text-slate-400">
                            {quiz.status === "waiting"
                                ? "Ожидание участников"
                                : "Игра началась"}
                        </p>
                    </div>

                    <div className="mt-10">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-semibold">Участники</h2>

                            <span className="rounded-full bg-slate-800 px-3 py-1 text-sm">
                                {participants.length}
                            </span>
                        </div>

                        {participants.length === 0 ? (
                            <div className="mt-4 rounded-xl border border-dashed border-slate-800 p-8 text-center">
                                <p className="text-slate-400">
                                    Пока никто не присоединился
                                </p>

                                <p className="mt-1 text-sm text-slate-600">
                                    Ожидаем учеников...
                                </p>
                            </div>
                        ) : (
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                {participants.map(participant => (
                                    <div
                                        key={participant.id}
                                        className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-4"
                                    >
                                        <span className="font-medium">
                                            {participant.username}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {error && (
                        <div className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                            {error}
                        </div>
                    )}

                    {quiz.status === "waiting" && (
                        <button
                            type="button"
                            onClick={() => void handleStart()}
                            disabled={starting || participants.length === 0}
                            className="mt-8 w-full rounded-xl bg-green-600 px-5 py-4 font-bold transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {starting ? "Запуск..." : "Начать игру"}
                        </button>
                    )}

                    {quiz.status === "started" && (
                        <div className="mt-8 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-center text-green-400">
                            Игра запущена
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
