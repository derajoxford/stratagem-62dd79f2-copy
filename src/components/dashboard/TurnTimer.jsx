import React, { useState, useEffect } from "react";
import { GameState, GameConfig } from "@/api/entities";
import { Clock, Zap } from "lucide-react";

export default function TurnTimer() {
  const [gameState, setGameState] = useState(null);
  const [gameConfig, setGameConfig] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadGameData();
    const interval = setInterval(loadGameData, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!gameState || !gameConfig) return;

    const updateTimer = () => {
      const lastProcessed = new Date(gameState.last_turn_processed_at);
      const turnDuration = gameConfig.turn_duration_minutes * 60 * 1000; // Convert to milliseconds
      const nextTurnDue = lastProcessed.getTime() + turnDuration;
      const now = Date.now();
      const remaining = Math.max(0, nextTurnDue - now);
      
      setTimeRemaining(remaining);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000); // Update every second
    return () => clearInterval(timer);
  }, [gameState, gameConfig]);

  const loadGameData = async () => {
    try {
      const [gameStates, gameConfigs] = await Promise.all([
        GameState.list(),
        GameConfig.list()
      ]);
      
      setGameState(gameStates[0] || null);
      setGameConfig(gameConfigs[0] || null);
    } catch (error) {
      console.error("Failed to load game data for timer:", error);
    }
    setIsLoading(false);
  };

  const formatTime = (milliseconds) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-slate-400">
        <Clock className="w-4 h-4 animate-spin" />
        <span className="text-sm">Loading...</span>
      </div>
    );
  }

  if (!gameState || !gameConfig) {
    return (
      <div className="flex items-center gap-2 text-slate-400">
        <Clock className="w-4 h-4" />
        <span className="text-sm">Game not configured</span>
      </div>
    );
  }

  const isProcessingDue = timeRemaining === 0 && !gameState.is_processing;
  const isCurrentlyProcessing = gameState.is_processing;

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        {isCurrentlyProcessing ? (
          <Zap className="w-4 h-4 text-yellow-400 animate-pulse" />
        ) : isProcessingDue ? (
          <Clock className="w-4 h-4 text-red-400" />
        ) : (
          <Clock className="w-4 h-4 text-cyan-400" />
        )}
        <div className="text-sm">
          <div className="text-slate-300 font-medium">
            Turn {gameState.current_turn_number}
          </div>
          <div className={`text-xs ${
            isCurrentlyProcessing ? 'text-yellow-400' : 
            isProcessingDue ? 'text-red-400' : 
            'text-slate-400'
          }`}>
            {isCurrentlyProcessing 
              ? 'Processing...' 
              : isProcessingDue 
                ? 'Processing Due' 
                : formatTime(timeRemaining)
            }
          </div>
        </div>
      </div>
    </div>
  );
}