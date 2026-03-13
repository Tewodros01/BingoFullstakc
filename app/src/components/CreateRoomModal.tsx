import React, { useState } from "react";
import { FaPlay, FaTimes } from "react-icons/fa";
import { useAuthStore } from "../stores/authStore";
import { useGameStore } from "../stores/gameStore";
import type { BingoPattern, GameSettings } from "../types/game";

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoomCreated: () => void;
}

const PATTERN_OPTIONS: { value: BingoPattern; label: string; emoji: string }[] =
  [
    { value: "line", label: "Lines", emoji: "📏" },
    { value: "four-corners", label: "Four Corners", emoji: "📐" },
    { value: "x-pattern", label: "X Pattern", emoji: "❌" },
    { value: "t-pattern", label: "T Pattern", emoji: "🔤" },
    { value: "l-pattern", label: "L Pattern", emoji: "📐" },
    { value: "plus-pattern", label: "Plus Pattern", emoji: "➕" },
    { value: "diamond-pattern", label: "Diamond", emoji: "💎" },
    { value: "outer-edge", label: "Outer Edge", emoji: "🔲" },
    { value: "inner-square", label: "Inner Square", emoji: "⬜" },
    { value: "full-house", label: "Full House", emoji: "🏠" },
  ];

export default function CreateRoomModal({
  isOpen,
  onClose,
  onRoomCreated,
}: CreateRoomModalProps) {
  const { createRoom } = useGameStore();
  const { user } = useAuthStore();
  const [roomName, setRoomName] = useState("");
  const [settings, setSettings] = useState<GameSettings>({
    callInterval: 5,
    winningPatterns: ["line"],
    allowMultipleWinners: true,
    autoMarkNumbers: false,
    soundEnabled: true,
    maxPlayers: 8,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim() || !user) return;

    createRoom(roomName.trim(), settings, user);
    onRoomCreated();
    onClose();

    // Reset form
    setRoomName("");
    setSettings({
      callInterval: 5,
      winningPatterns: ["line"],
      allowMultipleWinners: true,
      autoMarkNumbers: false,
      soundEnabled: true,
      maxPlayers: 8,
    });
  };

  const togglePattern = (pattern: BingoPattern) => {
    setSettings((prev) => ({
      ...prev,
      winningPatterns: prev.winningPatterns.includes(pattern)
        ? prev.winningPatterns.filter((p) => p !== pattern)
        : [...prev.winningPatterns, pattern],
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Create Room</h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100"
              aria-label="Close create room modal"
            >
              <FaTimes size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Room Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Room Name
              </label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Enter room name..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                maxLength={30}
                required
              />
            </div>

            {/* Max Players */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Players: {settings.maxPlayers}
              </label>
              <input
                type="range"
                min="2"
                max="12"
                value={settings.maxPlayers}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxPlayers: Number(e.target.value),
                  }))
                }
                className="w-full"
                aria-label={`Maximum players: ${settings.maxPlayers}`}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>2 players</span>
                <span>12 players</span>
              </div>
            </div>

            {/* Call Interval */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Call Interval: {settings.callInterval} seconds
              </label>
              <input
                type="range"
                min="3"
                max="10"
                value={settings.callInterval}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    callInterval: Number(e.target.value),
                  }))
                }
                className="w-full"
                aria-label={`Call interval: ${settings.callInterval} seconds`}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Fast (3s)</span>
                <span>Slow (10s)</span>
              </div>
            </div>

            {/* Winning Patterns */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Winning Patterns ({settings.winningPatterns.length} selected)
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                {PATTERN_OPTIONS.map((pattern) => (
                  <label
                    key={pattern.value}
                    className={`flex items-center gap-2 p-3 border rounded-xl cursor-pointer transition-all ${
                      settings.winningPatterns.includes(pattern.value)
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={settings.winningPatterns.includes(pattern.value)}
                      onChange={() => togglePattern(pattern.value)}
                      className="sr-only"
                      aria-label={`Toggle ${pattern.label} pattern`}
                    />
                    <span className="text-lg" aria-hidden="true">
                      {pattern.emoji}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-800 truncate">
                        {pattern.label}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
              {settings.winningPatterns.length === 0 && (
                <p className="text-red-500 text-sm mt-2">
                  Select at least one winning pattern
                </p>
              )}
            </div>

            {/* Game Options */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-700">
                Game Options
              </h3>

              <label className="flex items-center justify-between p-3 border rounded-xl hover:bg-gray-50 cursor-pointer">
                <div>
                  <div className="font-medium text-gray-800">
                    Multiple Winners
                  </div>
                  <div className="text-sm text-gray-600">
                    Allow multiple players to win
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowMultipleWinners}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      allowMultipleWinners: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  aria-label="Allow multiple winners"
                />
              </label>

              <label className="flex items-center justify-between p-3 border rounded-xl hover:bg-gray-50 cursor-pointer">
                <div>
                  <div className="font-medium text-gray-800">
                    Auto Mark Numbers
                  </div>
                  <div className="text-sm text-gray-600">
                    Automatically mark called numbers
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoMarkNumbers}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      autoMarkNumbers: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  aria-label="Auto mark numbers"
                />
              </label>

              <label className="flex items-center justify-between p-3 border rounded-xl hover:bg-gray-50 cursor-pointer">
                <div>
                  <div className="font-medium text-gray-800">Sound Effects</div>
                  <div className="text-sm text-gray-600">
                    Play sounds during game
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      soundEnabled: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  aria-label="Enable sound effects"
                />
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={
                !roomName.trim() || settings.winningPatterns.length === 0
              }
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
            >
              <FaPlay aria-hidden="true" />
              Create Room
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
