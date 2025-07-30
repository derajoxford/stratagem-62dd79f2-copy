
import React, { useState, useEffect } from "react";
import { Nation, Military, GameConfig, User, Resource } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  Users, 
  Truck, 
  Plane, 
  Ship, 
  Bomb, 
  Zap,
  Plus,
  TrendingUp,
  AlertTriangle
} from "lucide-react";

import MilitaryUnits from "../components/military/MilitaryUnits";
import TrainingCenter from "../components/military/TrainingCenter";
import MilitaryStats from "../components/military/MilitaryStats";

export default function MilitaryPage() {
  const [nation, setNation] = useState(null);
  const [military, setMilitary] = useState(null);
  const [resources, setResources] = useState(null);
  const [gameConfig, setGameConfig] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMilitaryData();
  }, []);

  const loadMilitaryData = async () => {
    try {
      const user = await User.me();
      const nations = await Nation.filter({ created_by: user.email });
      
      if (nations.length > 0) {
        const userNation = nations[0];
        setNation(userNation);

        const [militaryData, resourceData, configData] = await Promise.all([
          Military.filter({ nation_id: userNation.id }),
          Resource.filter({ nation_id: userNation.id }),
          GameConfig.list()
        ]);

        setMilitary(militaryData[0] || null);
        setResources(resourceData[0] || null);
        setGameConfig(configData[0] || null);
      }
    } catch (error) {
      console.error("Error loading military data:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-700 rounded w-64"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-48 bg-slate-700 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!nation) {
    return (
      <div className="p-8">
        <div className="max-w-4xl mx-auto text-center">
          <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-4">No Nation Found</h1>
          <p className="text-slate-400">Please create a nation first to access military features.</p>
        </div>
      </div>
    );
  }

  const calculateMilitaryStrength = () => {
    if (!military) return 0;
    return (
      (military.soldiers * 1) +
      (military.tanks * 10) +
      (military.aircraft * 15) +
      (military.warships * 20) +
      (military.conventional_bombs * 25) +
      (military.nuclear_weapons * 100)
    ) * (military.training_level / 10 + 0.9);
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              Military Command
            </h1>
            <p className="text-slate-400 text-lg">
              {nation.name} Armed Forces
            </p>
          </div>
          <div className="flex gap-3">
            <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
              Strength: {Math.floor(calculateMilitaryStrength())}
            </Badge>
            {military && (
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                Training Lv. {military.training_level}
              </Badge>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <MilitaryUnits 
              nation={nation}
              military={military}
              resources={resources}
              gameConfig={gameConfig}
              onUpdate={loadMilitaryData}
            />
          </div>
          
          <div className="space-y-6">
            <MilitaryStats military={military} />
            <TrainingCenter 
              nation={nation}
              military={military}
              onUpdate={loadMilitaryData}
            />
            
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <CardTitle className="text-white">Military Alerts</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {!military && (
                  <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-lg">
                    <p className="text-red-400 text-sm">No military forces deployed</p>
                  </div>
                )}
                {military && calculateMilitaryStrength() < 1000 && (
                  <div className="p-3 bg-yellow-500/20 border border-yellow-500/30 rounded-lg">
                    <p className="text-yellow-400 text-sm">Military strength below recommended levels</p>
                  </div>
                )}
                {military && military.training_level < 3 && (
                  <div className="p-3 bg-blue-500/20 border border-blue-500/30 rounded-lg">
                    <p className="text-blue-400 text-sm">Consider investing in military training</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
