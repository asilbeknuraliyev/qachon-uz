"use client";

import { useState, useEffect } from "react";
import { RefreshCw, Download, Users, Calendar, MessageSquare, TrendingUp } from "lucide-react";

interface Stats {
  totalEvents: number;
  activeEvents: number;
  totalParticipants: number;
  totalChats: number;
  dailyActiveUsers: number;
  eventsByMonth: number[];
}

interface Event {
  id: string;
  title: string;
  status: string;
  month: number;
  year: number;
  createdBy: string;
  participants: number;
  createdAt: string;
}

export default function AdminPanel() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    const storedToken = localStorage.getItem("admin_token");
    if (storedToken) {
      setToken(storedToken);
      setAuthorized(true);
      fetchData(storedToken);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (token === "185791049") {
      localStorage.setItem("admin_token", token);
      setAuthorized(true);
      fetchData(token);
    } else {
      alert("Noto'g'ri token");
    }
  };

  const fetchData = async (authToken: string) => {
    setLoading(true);
    try {
      const [statsRes, eventsRes] = await Promise.all([
        fetch("/api/admin/stats", {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch("/api/admin/events?limit=5", {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (eventsRes.ok) {
        const data = await eventsRes.json();
        setEvents(data.events || []);
      }
    } catch (error) {
      console.error("Ma'lumot olishda xatolik:", error);
    }
    setLoading(false);
  };

  const exportData = async (type: "events" | "users" | "all") => {
    const res = await fetch(`/api/admin/export?type=${type}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qachon-uz-${type}-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
          <h1 className="text-3xl font-bold text-center mb-8 text-gray-900">🛡️ Admin</h1>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              placeholder="Admin ID"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition font-medium"
            >
              Kirish
            </button>
          </form>
          <p className="text-center text-gray-500 text-sm mt-6">© QACHON.UZ Admin Panel</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">📊 QACHON.UZ Admin</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchData(token)}
              disabled={loading}
              className="p-2 hover:bg-gray-100 rounded-lg disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() => {
                localStorage.removeItem("admin_token");
                setAuthorized(false);
              }}
              className="px-4 py-2 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition"
            >
              Chiqish
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6">
        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              icon={<Calendar className="w-6 h-6" />}
              title="Tadbirlar"
              value={stats.totalEvents}
              subtitle={`${stats.activeEvents} aktiv`}
              color="blue"
            />
            <StatCard
              icon={<Users className="w-6 h-6" />}
              title="Ishtirokchilar"
              value={stats.totalParticipants}
              subtitle={`${stats.dailyActiveUsers} kunlik`}
              color="green"
            />
            <StatCard
              icon={<MessageSquare className="w-6 h-6" />}
              title="Guruhlar"
              value={stats.totalChats}
              subtitle="bot ulangan"
              color="purple"
            />
            <StatCard
              icon={<TrendingUp className="w-6 h-6" />}
              title="Oxigi Oyda"
              value={stats.eventsByMonth[new Date().getMonth()] || 0}
              subtitle="tadbir"
              color="orange"
            />
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Events Table */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-semibold">So'nggi Tadbirlar</h2>
              <button
                onClick={() => fetchData(token)}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Yangilash
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium text-gray-700">Nomi</th>
                    <th className="px-6 py-3 text-left font-medium text-gray-700">Status</th>
                    <th className="px-6 py-3 text-left font-medium text-gray-700">Ishtirokchi</th>
                    <th className="px-6 py-3 text-left font-medium text-gray-700">Sana</th>
                  </tr>
                </thead>
                <tbody>
                  {events.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                        Tadbir topilmadi
                      </td>
                    </tr>
                  ) : (
                    events.map((event) => (
                      <tr key={event.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="px-6 py-3 font-medium">{event.title}</td>
                        <td className="px-6 py-3">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              event.status === "active"
                                ? "bg-green-100 text-green-800"
                                : event.status === "confirmed"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {event.status === "active"
                              ? "Aktiv"
                              : event.status === "confirmed"
                              ? "Tasdiqlangan"
                              : "Yakunlangan"}
                          </span>
                        </td>
                        <td className="px-6 py-3">{event.participants} kishi</td>
                        <td className="px-6 py-3 text-gray-600">
                          {new Date(event.createdAt).toLocaleDateString("uz-UZ")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold mb-4">Tezkor Amallar</h2>
            <div className="space-y-3">
              <button
                onClick={() => exportData("events")}
                className="w-full px-4 py-2 text-left text-sm bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition font-medium flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Tadbirlarni Export
              </button>
              <button
                onClick={() => exportData("users")}
                className="w-full px-4 py-2 text-left text-sm bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition font-medium flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Userlarni Export
              </button>
              <button
                onClick={() => exportData("all")}
                className="w-full px-4 py-2 text-left text-sm bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition font-medium flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Barcha Ma'lumotlar
              </button>
            </div>

            {/* Info */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-xs text-gray-600">
                <strong>Admin ID:</strong> 185791049
              </p>
              <p className="text-xs text-gray-600 mt-2">
                <strong>Oxirgi yangilanish:</strong>{" "}
                {new Date().toLocaleString("uz-UZ")}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: number;
  subtitle: string;
  color: string;
}

function StatCard({ icon, title, value, subtitle, color }: StatCardProps) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <div className={`w-12 h-12 rounded-lg ${colorClasses[color as keyof typeof colorClasses]} flex items-center justify-center mb-3`}>
        {icon}
      </div>
      <p className="text-gray-600 text-sm font-medium">{title}</p>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
      <p className="text-xs text-gray-500 mt-2">{subtitle}</p>
    </div>
  );
}
