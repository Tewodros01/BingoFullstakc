import { useEffect, useState } from "react";
import { FaCalendarAlt, FaClock, FaTimes, FaTrophy } from "react-icons/fa";
import { apiService } from "../services/api.service";
import { useAuthStore } from "../stores/authStore";
import type { GameHistoryEntry } from "../types/game";
import { formatDuration } from "../utils/gameUtils";

interface GameHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GameHistoryModal({
  isOpen,
  onClose,
}: GameHistoryModalProps) {
  const { user } = useAuthStore();
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>([]);
  const [stats, setStats] = useState({
    gamesPlayed: 0,
    gamesWon: 0,
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadGameHistory = async () => {
      if (!isOpen || !user) return;

      setIsLoading(true);
      try {
        // Load user stats
        const userStats = await apiService.getMyStats();
        setStats({
          gamesPlayed: userStats.gamesPlayed,
          gamesWon: userStats.gamesWon,
        });

        // Load game history
        const history = await apiService.getMyGameHistory(50);
        setGameHistory(history);
      } catch (error) {
        console.error("Failed to load game history:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadGameHistory();
  }, [isOpen, user]);

  if (!isOpen) return null;

  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
      : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Game History</h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100"
              aria-label="Close game history modal"
            >
              <FaTimes size={20} />
            </button>
          </div>

          {/* Stats Summary */}
          {user && (
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 mb-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">
                    {stats.gamesPlayed}
                  </div>
                  <div className="text-xs text-gray-600">Total Games</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {stats.gamesWon}
                  </div>
                  <div className="text-xs text-gray-600">Wins</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-600">
                    {winRate}%
                  </div>
                  <div className="text-xs text-gray-600">Win Rate</div>
                </div>
              </div>
            </div>
          )}

          {/* Loading State */}
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading history...</p>
            </div>
          ) : (
            /* Game History List */
            <div className="space-y-4">
              {gameHistory.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 mb-4">
                    <FaTrophy
                      size={48}
                      className="mx-auto opacity-50"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-gray-600">No games played yet</p>
                  <p className="text-sm text-gray-500">
                    Start playing to see your history here!
                  </p>
                </div>
              ) : (
                <div className="max-h-96 overflow-y-auto space-y-3">
                  {gameHistory.map((game) => (
                    <div
                      key={game.id}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        game.winner === user?.username
                          ? "border-green-200 bg-green-50"
                          : "border-gray-200 bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-800">
                          {game.roomName}
                        </h3>
                        {game.winner === user?.username && (
                          <FaTrophy
                            className="text-yellow-500"
                            size={16}
                            aria-label="You won this game"
                          />
                        )}
                      </div>

                      <div className="space-y-1 text-sm">
                        <div className="flex items-center gap-2 text-gray-600">
                          <FaTrophy size={12} aria-hidden="true" />
                          <span>Winner: {game.winner}</span>
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                          <span className="text-xs" aria-hidden="true">
                            🎯
                          </span>
                          <span>
                            Pattern:{" "}
                            {game.pattern.replace("-", " ").toUpperCase()}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                          <FaClock size={12} aria-hidden="true" />
                          <span>Duration: {formatDuration(game.duration)}</span>
                        </div>

                        <div className="flex items-center gap-2 text-gray-600">
                          <FaCalendarAlt size={12} aria-hidden="true" />
                          <span>
                            {new Date(game.playedAt).toLocaleDateString()} at{" "}
                            {new Date(game.playedAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Info Note */}
          {gameHistory.length > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500 text-center">
                Showing your last {gameHistory.length} games
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
