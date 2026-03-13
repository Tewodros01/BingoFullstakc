import React, { useState } from "react";
import { FaTimes, FaUsers } from "react-icons/fa";
import { useAuthStore } from "../stores/authStore";
import { useGameStore } from "../stores/gameStore";

interface JoinRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoomJoined: () => void;
}

export default function JoinRoomModal({
  isOpen,
  onClose,
  onRoomJoined,
}: JoinRoomModalProps) {
  const { joinRoom } = useGameStore();
  const { user } = useAuthStore();
  const [roomCode, setRoomCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim() || !user) return;

    setIsJoining(true);
    setError("");

    try {
      // Call joinRoom with backend integration
      joinRoom(roomCode.trim().toUpperCase(), user);

      // Wait a bit for socket response
      await new Promise((resolve) => setTimeout(resolve, 1000));

      onRoomJoined();
      onClose();
      setRoomCode("");
    } catch {
      setError("Failed to join room. Please check the room code.");
    } finally {
      setIsJoining(false);
    }
  };

  const handleClose = () => {
    setRoomCode("");
    setError("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Join Room</h2>
            <button
              onClick={handleClose}
              className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100"
              aria-label="Close join room modal"
            >
              <FaTimes size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Room Code Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Room Code
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => {
                  setRoomCode(e.target.value.toUpperCase());
                  setError("");
                }}
                placeholder="Enter room ID..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-lg font-mono tracking-wider"
                required
                disabled={isJoining}
                aria-describedby={error ? "room-code-error" : undefined}
              />
              {error && (
                <p
                  id="room-code-error"
                  className="text-red-500 text-sm mt-2"
                  role="alert"
                >
                  {error}
                </p>
              )}
              <p className="text-gray-500 text-sm mt-2">
                Ask the host for the room ID
              </p>
            </div>

            {/* Join Button */}
            <button
              type="submit"
              disabled={!roomCode.trim() || isJoining}
              className="w-full bg-gradient-to-r from-green-500 to-blue-600 text-white py-3 rounded-xl font-semibold hover:from-green-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
            >
              {isJoining ? (
                <>
                  <div
                    className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"
                    aria-hidden="true"
                  ></div>
                  <span>Joining...</span>
                </>
              ) : (
                <>
                  <FaUsers aria-hidden="true" />
                  <span>Join Room</span>
                </>
              )}
            </button>
          </form>

          {/* Help Text */}
          <div className="mt-6 p-4 bg-blue-50 rounded-xl">
            <h3 className="font-medium text-blue-900 mb-2">How to join:</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Get the room ID from the host</li>
              <li>• Enter the ID above</li>
              <li>• Click "Join Room" to enter the game</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
