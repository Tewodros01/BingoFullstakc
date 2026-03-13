import { useEffect, useState } from "react";
import {
  FaCog,
  FaCrown,
  FaHistory,
  FaPlus,
  FaSignOutAlt,
  FaTrophy,
  FaUsers,
} from "react-icons/fa";
import { GiLion } from "react-icons/gi";
import { apiService } from "../services/api.service";
import { useAuthStore } from "../stores/authStore";
import type { GameHistoryEntry } from "../types/game";
import { getWinRate } from "../utils/gameUtils";

interface MainMenuProps {
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  onViewHistory: () => void;
  onSettings: () => void;
}

export default function MainMenu({
  onCreateRoom,
  onJoinRoom,
  onViewHistory,
  onSettings,
}: MainMenuProps) {
  const { user, logout } = useAuthStore();
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>([]);
  const [stats, setStats] = useState({
    gamesPlayed: 0,
    gamesWon: 0,
  });

  useEffect(() => {
    const loadUserData = async () => {
      try {
        // Load user stats
        const userStats = await apiService.getMyStats();
        setStats({
          gamesPlayed: userStats.gamesPlayed,
          gamesWon: userStats.gamesWon,
        });

        // Load game history
        const history = await apiService.getMyGameHistory(3);
        setGameHistory(history);
      } catch (error) {
        console.error("Failed to load user data:", error);
      }
    };

    if (user) {
      loadUserData();
    }
  }, [user]);

  if (!user) return null;

  const winRate = getWinRate(stats.gamesPlayed, stats.gamesWon);
  const recentGames = gameHistory.slice(0, 3);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-600 to-pink-500 p-4">
      <div className="max-w-md mx-auto">
        {/* User Profile Header */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <img
                  src={user.avatar}
                  alt={`${user.username}'s avatar`}
                  className="w-12 h-12 rounded-full ring-2 ring-blue-500"
                />
                {stats.gamesWon > 0 && (
                  <FaCrown
                    className="absolute -top-1 -right-1 text-yellow-500"
                    size={16}
                    aria-label="Winner badge"
                  />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {user.username}
                </h2>
                <p className="text-sm text-gray-600">
                  {stats.gamesWon > 10
                    ? "Bingo Legend"
                    : stats.gamesWon > 5
                      ? "Bingo Master"
                      : stats.gamesWon > 0
                        ? "Bingo Player"
                        : "Newcomer"}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              className="p-2 text-gray-500 hover:text-red-500 transition-colors rounded-full hover:bg-red-50"
              aria-label="Logout"
            >
              <FaSignOutAlt size={20} />
            </button>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-blue-50 rounded-xl p-3 hover:bg-blue-100 transition-colors">
              <div className="text-2xl font-bold text-blue-600">
                {stats.gamesPlayed}
              </div>
              <div className="text-xs text-gray-600">Games</div>
            </div>
            <div className="bg-green-50 rounded-xl p-3 hover:bg-green-100 transition-colors">
              <div className="text-2xl font-bold text-green-600">
                {stats.gamesWon}
              </div>
              <div className="text-xs text-gray-600">Wins</div>
            </div>
            <div className="bg-yellow-50 rounded-xl p-3 hover:bg-yellow-100 transition-colors">
              <div className="text-2xl font-bold text-yellow-600">
                {winRate}%
              </div>
              <div className="text-xs text-gray-600">Win Rate</div>
            </div>
          </div>

          {/* Recent Games */}
          {recentGames.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Recent Games
              </h3>
              <div className="space-y-1">
                {recentGames.map((game) => (
                  <div
                    key={game.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-gray-600">{game.roomName}</span>
                    <span
                      className={`font-medium ${game.winner === user.username ? "text-green-600" : "text-gray-500"}`}
                    >
                      {game.winner === user.username ? "🏆 Won" : "🎯 Played"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Game Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-2">
            <GiLion
              size={40}
              className="text-orange-400 mr-2 animate-bounce"
              aria-hidden="true"
            />
            <h1 className="text-3xl font-bold text-white drop-shadow-lg">
              Bingo Beast
            </h1>
          </div>
          <p className="text-blue-100">The Ultimate Bingo Experience</p>
        </div>

        {/* Menu Options */}
        <div className="space-y-4">
          <button
            onClick={onCreateRoom}
            className="w-full bg-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-3 rounded-xl group-hover:from-blue-600 group-hover:to-blue-700 transition-all">
                <FaPlus className="text-white" size={24} aria-hidden="true" />
              </div>
              <div className="text-left flex-1">
                <h3 className="text-lg font-bold text-gray-800">Create Room</h3>
                <p className="text-sm text-gray-600">Start a new bingo game</p>
              </div>
              <div
                className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-hidden="true"
              >
                →
              </div>
            </div>
          </button>

          <button
            onClick={onJoinRoom}
            className="w-full bg-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-r from-green-500 to-green-600 p-3 rounded-xl group-hover:from-green-600 group-hover:to-green-700 transition-all">
                <FaUsers className="text-white" size={24} aria-hidden="true" />
              </div>
              <div className="text-left flex-1">
                <h3 className="text-lg font-bold text-gray-800">Join Room</h3>
                <p className="text-sm text-gray-600">Enter a room code</p>
              </div>
              <div
                className="text-green-500 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-hidden="true"
              >
                →
              </div>
            </div>
          </button>

          <button
            onClick={onViewHistory}
            className="w-full bg-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-3 rounded-xl group-hover:from-purple-600 group-hover:to-purple-700 transition-all">
                <FaHistory
                  className="text-white"
                  size={24}
                  aria-hidden="true"
                />
              </div>
              <div className="text-left flex-1">
                <h3 className="text-lg font-bold text-gray-800">
                  Game History
                </h3>
                <p className="text-sm text-gray-600">
                  {gameHistory.length > 0
                    ? `${gameHistory.length} recent games`
                    : "No games yet"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {stats.gamesWon > 0 && (
                  <FaTrophy
                    className="text-yellow-500"
                    size={20}
                    aria-label="Trophy for wins"
                  />
                )}
                <div
                  className="text-purple-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-hidden="true"
                >
                  →
                </div>
              </div>
            </div>
          </button>

          <button
            onClick={onSettings}
            className="w-full bg-white rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-r from-gray-500 to-gray-600 p-3 rounded-xl group-hover:from-gray-600 group-hover:to-gray-700 transition-all">
                <FaCog className="text-white" size={24} aria-hidden="true" />
              </div>
              <div className="text-left flex-1">
                <h3 className="text-lg font-bold text-gray-800">Settings</h3>
                <p className="text-sm text-gray-600">Game preferences</p>
              </div>
              <div
                className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-hidden="true"
              >
                →
              </div>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-blue-100 text-sm space-y-2">
          <p className="flex items-center justify-center gap-4">
            <span>🎯 10 Patterns</span>
            <span>💬 Real-time Chat</span>
            <span>🏆 Statistics</span>
          </p>
          <p className="text-xs opacity-75">
            Joined {new Date(user.joinedAt).toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
}
