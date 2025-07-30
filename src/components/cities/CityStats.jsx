import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Map, 
  TrendingUp, 
  Smile, 
  Wind,
  Zap,
  AlertTriangle
} from "lucide-react";

export default function CityStats({ city }) {
  const specializationBadges = {
    none: "bg-slate-500/20 text-slate-300",
    industrial: "bg-blue-500/20 text-blue-400",
    commercial: "bg-amber-500/20 text-amber-400",
    mining: "bg-gray-500/20 text-gray-300",
    agricultural: "bg-green-500/20 text-green-400",
    military: "bg-red-500/20 text-red-400"
  };

  const powerCapacity = city.power_capacity || 0;
  const powerConsumption = city.infrastructure_slots || 0;
  const powerRatio = powerConsumption > 0 ? (powerCapacity / powerConsumption) * 100 : 100;
  const hasPowerDeficit = powerCapacity < powerConsumption;

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white">City Statistics</CardTitle>
        <Badge className={`mt-2 ${specializationBadges[city.specialization]}`}>
          {city.specialization.charAt(0).toUpperCase() + city.specialization.slice(1)}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300">
            <Users className="w-4 h-4" />
            <span>Population</span>
          </div>
          <span className="text-white font-medium">{city.population.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300">
            <Map className="w-4 h-4" />
            <span>Land Area</span>
          </div>
          <span className="text-white font-medium">{city.land_area.toLocaleString()} Acres</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300">
            <TrendingUp className="w-4 h-4" />
            <span>Daily Income</span>
          </div>
          <span className="text-green-400 font-medium">${city.daily_income.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300">
            <Smile className="w-4 h-4" />
            <span>Happiness</span>
          </div>
          <span className="text-white font-medium">{city.happiness}%</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300">
            <Wind className="w-4 h-4" />
            <span>Pollution</span>
          </div>
          <span className="text-white font-medium">{city.pollution_level}%</span>
        </div>

        {/* Power Status Section */}
        <div className="pt-4 mt-4 border-t border-slate-700">
            <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2 text-slate-300">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <span className="font-medium">Power Status</span>
                </div>
                <Badge variant={hasPowerDeficit ? "destructive" : "default"} className={!hasPowerDeficit ? "bg-green-500/20 text-green-400" : ""}>
                    {hasPowerDeficit ? 'Deficit' : 'Operational'}
                </Badge>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-2.5">
                <div
                    className={`h-2.5 rounded-full ${hasPowerDeficit ? 'bg-red-500' : 'bg-green-500'}`}
                    style={{ width: `${Math.min(100, powerRatio)}%` }}
                ></div>
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-1">
                <span>{powerCapacity.toLocaleString()} Capacity</span>
                <span>{powerConsumption.toLocaleString()} Consumption</span>
            </div>
            {hasPowerDeficit && (
                <div className="flex items-center gap-2 mt-2 text-sm text-red-400 p-2 bg-red-500/10 rounded-lg border border-red-500/20">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Power deficit is reducing city income.</span>
                </div>
            )}
        </div>
      </CardContent>
    </Card>
  );
}