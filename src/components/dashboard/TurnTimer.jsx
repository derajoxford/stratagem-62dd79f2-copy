import React from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

export default function TurnTimer({ gameState, gameConfig }) {
    if (!gameState || !gameConfig) {
        return (
            <div className="bg-slate-700/50 rounded-lg p-3">
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Manual Mode - Check Admin Panel</span>
                </div>
            </div>
        );
    }

    const getTimeSinceLastTurn = () => {
        if (!gameState?.last_turn_processed_at) return "Never";
        
        const lastTurn = new Date(gameState.last_turn_processed_at);
        const now = new Date();
        const diffInMinutes = Math.floor((now - lastTurn) / (1000 * 60));
        
        if (diffInMinutes < 1) return "Just processed";
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `${diffInHours}h ago`;
        
        const diffInDays = Math.floor(diffInHours / 24);
        return `${diffInDays}d ago`;
    };

    return (
        <div className="bg-slate-700/50 rounded-lg p-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300 text-sm">
                    <Clock className="w-4 h-4" />
                    <span>Turn {gameState.current_turn_number}</span>
                </div>
                <div className="text-slate-400 text-sm">
                    {getTimeSinceLastTurn()}
                </div>
            </div>
        </div>
    );
}