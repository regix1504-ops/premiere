import { Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function AdminIcon() {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate("/admin-login")}
      className="admin-icon fixed bottom-4 right-4 p-2 rounded-full bg-card/50 backdrop-blur-sm border border-border/30 hover:border-primary/50 transition-all duration-300 z-40"
      aria-label="Admin Login"
    >
      <Shield className="w-4 h-4 text-muted-foreground hover:text-primary transition-colors" />
    </button>
  );
}
