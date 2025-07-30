import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Fuel, 
  Gem, 
  Zap, 
  Mountain,
  Wheat,
  Coins,
  Pickaxe,
  Drill,
  Trees,
  Hammer,
  Layers
} from "lucide-react";

const resourceIcons = {
  oil: Fuel,
  iron: Mountain,
  steel: Hammer,
  aluminum: Layers,
  coal: Pickaxe,
  uranium: Zap,
  food: Wheat,
  gold: Coins,
  bauxite: Mountain,
  copper: Drill,
  diamonds: Gem,
  wood: Trees
};

const resourceColors = {
  oil: "text-amber-500",
  iron: "text-gray-400",
  steel: "text-slate-400",
  aluminum: "text-slate-300",
  coal: "text-slate-600",
  uranium: "text-green-400",
  food: "text-yellow-400",
  gold: "text-amber-400",
  bauxite: "text-orange-400",
  copper: "text-orange-600",
  diamonds: "text-cyan-400",
  wood: "text-lime-500"
};

export default function ResourceStatus({ resources }) {
  if (!resources) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white">Resources</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-400 text-sm">No resources data available</p>
        </CardContent>
      </Card>
    );
  }

  const resourceTypes = ['oil', 'iron', 'steel', 'aluminum', 'coal', 'uranium', 'food', 'gold', 'bauxite', 'copper', 'diamonds', 'wood'];

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white">Resource Stockpiles</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {resourceTypes.map((resourceType) => {
          const Icon = resourceIcons[resourceType];
          const amount = resources[resourceType] || 0;
          const production = resources.daily_production?.[resourceType] || 0;
          const colorClass = resourceColors[resourceType];
          
          return (
            <div key={resourceType} className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${colorClass}`} />
                  <span className="text-slate-300 capitalize text-sm">
                    {resourceType === 'bauxite' ? 'Bauxite' : resourceType}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-white font-medium text-sm">{amount.toLocaleString()}</div>
                  {production > 0 && (
                    <div className="text-green-400 text-xs">+{production}/day</div>
                  )}
                </div>
              </div>
              <Progress 
                value={Math.min((amount / 1000) * 100, 100)} 
                className="h-1 bg-slate-700"
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}