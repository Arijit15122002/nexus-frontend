import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { initializeTheme } from "./redux/slices/themeSlice";
import MainLayout from "./Layouts/MainLayout";
import Home2 from "./pages/Home2";

const Auth = lazy(() => import("./pages/Auth"));
const Chat = lazy(() => import("./pages/Chat"));

function AuthRoute({ token, register }) {
  const { state } = useLocation();
  if (token) return <Navigate to="/chat" replace state={state?.prompt ? { prompt: state.prompt } : null} />;
  return <Auth key={register ? "register" : "login"} register={register} />;
}

export default function App() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  useEffect(() => { dispatch(initializeTheme()); }, [dispatch]);

  return (
    <BrowserRouter>
      <Suspense fallback={<div className="route-status" role="status">Loading ORKA…</div>}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={token ? <Navigate to="/chat" replace /> : <Home2 />} />
            <Route path="login" element={<AuthRoute token={token} />} />
            <Route path="register" element={<AuthRoute token={token} register />} />
          </Route>
          <Route path="chat" element={token ? <Chat key={token} /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
