import { Navigate } from "react-router-dom";
import { useAuthModal } from "../context/AuthModalContext";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthModal();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}
