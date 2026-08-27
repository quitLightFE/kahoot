export interface Quiz {
  id: number;
  title: string;
  code: string;
  teacherId: number;
  status: "waiting" | "started" | "finished";
  currentQuestion: number;
  questionStartedAt: string | null;
}

export interface Question {
  id: number;
  quizId: number;
  question: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

export interface Participant {
  id: number;
  quizId: number;
  studentId: number;
  username: string;
  score: number;
}

export interface Answer {
  id: number;
  quizId: number;
  questionId: number;
  participantId: number;
  selectedAnswer: number;
  isCorrect: boolean;
  score: number;
  answeredAt: string;
}

export interface CreateQuizRequest {
  title: string;
  code: string;
  teacherId: number;
  status: "waiting";
  currentQuestion: number;
  questionStartedAt: string | null;
}

export interface CreateQuestionRequest {
  quizId: number;
  question: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

export interface CreateParticipantRequest {
  quizId: number;
  studentId: number;
  username: string;
  score: number;
}