import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Coins, Shield } from "lucide-react";
import { Military, Nation } from "@/api/entities";

export default function TrainingCenter({ nation, military, onUpdate }) {
  const [isTraining, setIsTraining] = useState(false);

  const calculateTrainingCost = (currentLevel) => {
    return currentLevel * 100000;
  };

  const handleTraining = async () => {
    if (!military) return;
    
    const cost = calculateTrainingCost(military.training_level);
    if (nation.treasury < cost) return;

    setIsTraining(true);
    try {
      await Promise.all([
        Military.update(military.id, {
          training_level: Math.min(10, military.training_level + 1),
          military_investment: military.military_investment + cost
        }),
        Nation.update(nation.id, {
          treasury: nation.treasury - cost
        })
      ]);
      onUpdate();
    } catch (error) {
      console.error("Error upgrading training:", error);
    }
    setIsTraining(false);
  };

  if (!military) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-400" />
            Training Center
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-400 text-sm">Deploy military forces first</p>
        </CardContent>
      </Card>
    );
  }

  const trainingCost = calculateTrainingCost(military.training_level);
  const canAfford = nation.treasury >= trainingCost;
  const maxLevel = military.training_level >= 10;
  const trainingProgress = (military.training_level / 10) * 100;

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-400" />
          Training Center
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-slate-300">Training Level</span>
          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
            {military.training_level}/10
          </Badge>
        </div>

        <Progress value={trainingProgress} className="h-2 bg-slate-700" />

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">Combat Effectiveness</span>
            <span className="text-green-400">+{(military.training_level * 10)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Total Investment</span>
            <span className="text-amber-400">${military.military_investment.toLocaleString()}</span>
          </div>
        </div>

        {!maxLevel && (
          <>
            <div className="flex items-center justify-between pt-2">
              <span className="text-slate-400 text-sm">Next Level Cost:</span>
              <div className="flex items-center gap-1">
                <Coins className="w-4 h-4 text-amber-400" />
                <span className={`font-medium ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
                  ${trainingCost.toLocaleString()}
                </span>
              </div>
            </div>

            <Button
              onClick={handleTraining}
              disabled={!canAfford || isTraining}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              {isTraining ? "Training..." : (
                <>
                  <Shield className="w-4 h-4 mr-2" />
                  Upgrade Training
                </>
              )}
            </Button>
          </>
        )}

        {maxLevel && (
          <div className="p-3 bg-amber-500/20 border border-amber-500/30 rounded-lg">
            <p className="text-amber-400 text-sm text-center">
              Maximum training level reached!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}