import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Shield,
  Target,
  Zap,
  Award
} from "lucide-react";

export default function MilitaryStats({ military }) {
  if (!military) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-400" />
            Combat Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-400 text-sm">No military data available</p>
        </CardContent>
      </Card>
    );
  }

  const totalUnits = military.soldiers + military.tanks + military.aircraft + military.warships;
  const offensiveUnits = military.tanks + military.aircraft + military.conventional_bombs + military.nuclear_weapons;
  const defensiveUnits = military.soldiers + military.warships;
  
  const offensiveRating = Math.min(100, (offensiveUnits / Math.max(totalUnits, 1)) * 100);
  const defensiveRating = Math.min(100, (defensiveUnits / Math.max(totalUnits, 1)) * 100);
  const readinessRating = Math.min(100, military.training_level * 10);

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-red-400" />
          Combat Statistics
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-red-400" />
                <span className="text-slate-300 text-sm">Offensive Power</span>
              </div>
              <span className="text-red-400 font-medium">{Math.floor(offensiveRating)}%</span>
            </div>
            <Progress value={offensiveRating} className="h-2 bg-slate-700" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-400" />
                <span className="text-slate-300 text-sm">Defensive Power</span>
              </div>
              <span className="text-blue-400 font-medium">{Math.floor(defensiveRating)}%</span>
            </div>
            <Progress value={defensiveRating} className="h-2 bg-slate-700" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-green-400" />
                <span className="text-slate-300 text-sm">Readiness</span>
              </div>
              <span className="text-green-400 font-medium">{readinessRating}%</span>
            </div>
            <Progress value={readinessRating} className="h-2 bg-slate-700" />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <Award className="w-4 h-4 text-amber-400" />
            <span className="text-slate-300 text-sm">Military Summary</span>
          </div>
          <div className="space-y-1 text-xs text-slate-400">
            <div>Total Units: {totalUnits.toLocaleString()}</div>
            <div>Nuclear Arsenal: {military.nuclear_weapons}</div>
            <div>Investment: ${military.military_investment.toLocaleString()}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}