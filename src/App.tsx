import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";

import StudentDashboard from "./pages/StudentDashboard";
import StudentJoin from "./pages/StudentJoinQuiz";
import StudentLobby from "./pages/StudentLobby";
import StudentGame from "./pages/StudentGame";
import StudentResults from "./pages/StudentResults";

import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherLobby from "./pages/TeacherLobby";
import TeacherGame from "./pages/TeacherGame";

import ProtectedRoute from "./components/ProtectedRoute";
import TeacherResults from "./pages/TeacherResult";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* Student */}

        <Route element={<ProtectedRoute role="student" />}>
          <Route
            path="/student"
            element={<StudentDashboard />}
          />

          <Route
            path="/student/join"
            element={<StudentJoin />}
          />

          <Route
            path="/student/lobby/:quizId"
            element={<StudentLobby />}
          />

          <Route
            path="/student/game/:quizId"
            element={<StudentGame />}
          />

          <Route
            path="/student/results/:quizId"
            element={<StudentResults />}
          />
          <Route element={<StudentResults />} path={"/student/results/:quizId"} />
        </Route>

        {/* Teacher */}

        <Route element={<ProtectedRoute role="teacher" />}>
          <Route
            path="/teacher"
            element={<TeacherDashboard />}
          />

          <Route
            path="/teacher/lobby/:quizId"
            element={<TeacherLobby />}
          />

          <Route
            path="/teacher/game/:quizId"
            element={<TeacherGame />}
          />
          <Route
            path="/teacher/results/:quizId"
            element={<TeacherResults />}
          />
        </Route>

        {/* Default */}

        <Route
          path="/"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />

        <Route
          path="*"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}