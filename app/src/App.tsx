import { useEffect, useState } from "react";
import CreateRoomModal from "./components/CreateRoomModal";
import GameHistoryModal from "./components/GameHistoryModal";
import GameRoom from "./components/GameRoom";
import JoinRoomModal from "./components/JoinRoomModal";
import LoginScreen from "./components/LoginScreen";
import MainMenu from "./components/MainMenu";
import { useAuthStore } from "./stores/authStore";
import { useGameStore } from "./stores/gameStore";

type AppScreen = "menu" | "create-room" | "join-room" | "game" | "history";

export default function App() {
  const { user, isLoading, loadProfile } = useAuthStore();
  const { currentRoom, initializeSocket } = useGameStore();
  const [manualScreen, setManualScreen] = useState<AppScreen>("menu");

  // Load profile on mount
  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Initialize socket when user logs in
  useEffect(() => {
    if (user) {
      initializeSocket(user.id);
    }
  }, [user, initializeSocket]);

  const currentScreen = currentRoom && user ? "game" : manualScreen;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-600 to-pink-500 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading Bingo Beast...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <>
      {currentScreen === "menu" && !currentRoom && (
        <MainMenu
          onCreateRoom={() => setManualScreen("create-room")}
          onJoinRoom={() => setManualScreen("join-room")}
          onViewHistory={() => setManualScreen("history")}
          onSettings={() => {}}
        />
      )}

      {currentScreen === "game" && currentRoom && (
        <GameRoom onLeaveRoom={() => setManualScreen("menu")} />
      )}

      <CreateRoomModal
        isOpen={currentScreen === "create-room"}
        onClose={() => setManualScreen("menu")}
        onRoomCreated={() => setManualScreen("game")}
      />

      <JoinRoomModal
        isOpen={currentScreen === "join-room"}
        onClose={() => setManualScreen("menu")}
        onRoomJoined={() => setManualScreen("game")}
      />

      <GameHistoryModal
        isOpen={currentScreen === "history"}
        onClose={() => setManualScreen("menu")}
      />
    </>
  );
}
