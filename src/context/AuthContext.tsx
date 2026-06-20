import React, { createContext, useContext, useState, useEffect } from "react";

export type UserRole = "client" | "cleaner" | "admin";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  avatarColor: string;
}

interface AuthContextType {
  user: UserSession | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserSession>;
  signUp: (name: string, email: string, password: string, role: UserRole) => Promise<UserSession>;
  logout: () => void;
  sendPasswordReset: (email: string) => Promise<boolean>;
  authLogs: string[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AVATAR_COLORS = [
  "from-indigo-600 to-indigo-800",
  "from-emerald-600 to-emerald-800",
  "from-violet-600 to-purple-850",
  "from-rose-600 to-red-500",
  "from-amber-600 to-amber-700"
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authLogs, setAuthLogs] = useState<string[]>([]);

  // Local Accounts database in localStorage to persist across refreshes!
  const getStoredUsers = () => {
    try {
      const stored = localStorage.getItem("aastaclean_registered_users");
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
    // Default seed users
    return [
      { id: "usr-01", name: "Sarah Reynolds", email: "sarah.reynolds@enterprise.com.au", password: "password123", role: "client", avatarColor: AVATAR_COLORS[0] },
      { id: "usr-02", name: "Sarah Jenkins", email: "sarah.jenkins@aastaclean.com.au", password: "password123", role: "cleaner", avatarColor: AVATAR_COLORS[1] },
      { id: "usr-03", name: "David Miller", email: "david.miller@aastaclean.com.au", password: "password123", role: "cleaner", avatarColor: AVATAR_COLORS[2] },
      { id: "usr-04", name: "Admin Dispatch", email: "admin@aastaclean.com.au", password: "adminpassword", role: "admin", avatarColor: AVATAR_COLORS[3] }
    ];
  };

  const saveUsersToStorage = (users: any[]) => {
    try {
      localStorage.setItem("aastaclean_registered_users", JSON.stringify(users));
    } catch (e) {
      console.error(e);
    }
  };

  // Restore session
  useEffect(() => {
    try {
      const activeSession = localStorage.getItem("aastaclean_active_session");
      if (activeSession) {
        setUser(JSON.parse(activeSession));
        addLogEntry("Session restored for " + JSON.parse(activeSession).email);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  const addLogEntry = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setAuthLogs(prev => [`[${time}] ${msg}`, ...prev.slice(0, 19)]);
  };

  const login = async (email: string, password: string): Promise<UserSession> => {
    return new Promise((resolve, reject) => {
      setTimeout(async () => {
        const users = getStoredUsers();
        const found = users.find((u: any) => u.email.toLowerCase().trim() === email.toLowerCase().trim());
        
        if (!found) {
          addLogEntry(`❌ Failed login attempt: Email "${email}" not found.`);
          reject(new Error("Login failed. Check your email and password."));
          return;
        }

        if (found.password !== password) {
          addLogEntry(`❌ Failed login attempt: Incorrect password for "${email}".`);
          reject(new Error("Incorrect password. Please try again."));
          return;
        }

        const session: UserSession = {
          id: found.id,
          name: found.name,
          email: found.email,
          role: found.role as UserRole,
          isActive: true,
          avatarColor: found.avatarColor || AVATAR_COLORS[0]
        };

        // Sync with central database backend
        try {
          await fetch("/api/v1/auth/login-event", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: session.id, email: session.email, role: session.role })
          });
        } catch (e) {
          console.warn("API logging event unavailable", e);
        }

        localStorage.setItem("aastaclean_active_session", JSON.stringify(session));
        setUser(session);
        addLogEntry(`🔑 User ${session.name} logged in as [${session.role.toUpperCase()}].`);
        resolve(session);
      }, 700);
    });
  };

  const signUp = async (name: string, email: string, password: string, role: UserRole): Promise<UserSession> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = getStoredUsers();
        const exists = users.some((u: any) => u.email.toLowerCase().trim() === email.toLowerCase().trim());

        if (exists) {
          addLogEntry(`❌ Failed sign up: Email "${email}" is already registered.`);
          reject(new Error("An account already exists with this email address."));
          return;
        }

        const newUser = {
          id: `usr-${Math.floor(Math.random() * 9000 + 1000)}`,
          name,
          email,
          password,
          role,
          avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
        };

        const updatedUsers = [...users, newUser];
        saveUsersToStorage(updatedUsers);

        const session: UserSession = {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role as UserRole,
          isActive: true,
          avatarColor: newUser.avatarColor
        };

        localStorage.setItem("aastaclean_active_session", JSON.stringify(session));
        setUser(session);
        addLogEntry(`🆕 New user signed up: ${newUser.name} with role [${newUser.role.toUpperCase()}].`);
        resolve(session);
      }, 700);
    });
  };

  const logout = () => {
    localStorage.removeItem("aastaclean_active_session");
    addLogEntry(`🚪 User ${user?.name || "Anonymous"} logged out.`);
    setUser(null);
  };

  const sendPasswordReset = async (email: string): Promise<boolean> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = getStoredUsers();
        const exists = users.some((u: any) => u.email.toLowerCase().trim() === email.toLowerCase().trim());

        if (!exists) {
          addLogEntry(`⚠️ Forgot password request: Non-existing recipient ${email}.`);
          reject(new Error("Email address not found."));
          return;
        }

        addLogEntry(`📨 Password reset dispatch: Dispatched verification OTP block to "${email}".`);
        resolve(true);
      }, 600);
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signUp, logout, sendPasswordReset, authLogs }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
