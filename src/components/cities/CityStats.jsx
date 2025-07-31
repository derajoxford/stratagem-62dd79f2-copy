import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  MapPin, 
  TrendingUp, 
  Smile, 
  Factory, 
  Zap,
  AlertTriangle
} from "lucide-react";

export default function CityStats({ city }) {
  const totalBuildings = Object.values(city.infrastructure || {}).reduce((sum, count) => sum + count, 0);
  const availableSlots = Math.floor((city.infrastructure_slots || 0) / 50) - totalBuildings;
  
  const powerCapacity = city.power_capacity || 0;
  const powerConsumption = city.infrastructure_slots || 0;
  const hasPowerDeficit = powerCapacity < powerConsumption;

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          City Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-slate-700/50 rounded-lg">
            <div className="text-2xl font-bold text-white">{(city.population || 0).toLocaleString()}</div>
            <div className="text-sm text-slate-400">Population</div>
          </div>
          <div className="text-center p-3 bg-slate-700/50 rounded-lg">
            <div className="text-2xl font-bold text-green-400">${(city.income_per_turn || 0).toLocaleString()}</div>
            <div className="text-sm text-slate-400">Income/Turn</div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Land Area</span>
            <span className="text-white">{city.land_area || 0} acres</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Infrastructure</span>
            <span className="text-white">{city.infrastructure_slots || 0} points</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Building Slots</span>
            <span className={`font-medium ${availableSlots <= 0 ? 'text-red-400' : 'text-green-400'}`}>
              {availableSlots} available
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Power Status</span>
            {hasPowerDeficit ? (
              <div className="flex items-center gap-1 text-red-400">
                <AlertTriangle className="w-4 h-4" />
                <span>Deficit</span>
              </div>
            ) : (
              <span className="text-green-400">Online</span>
            )}
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Happiness</span>
            <div className="flex items-center gap-2">
              <span className="text-white">{city.happiness || 0}%</span>
              <Smile className={`w-4 h-4 ${(city.happiness || 0) >= 70 ? 'text-green-400' : (city.happiness || 0) >= 40 ? 'text-yellow-400' : 'text-red-400'}`} />
            </div>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Pollution</span>
            <span className={`${(city.pollution_level || 0) <= 25 ? 'text-green-400' : (city.pollution_level || 0) <= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
              {city.pollution_level || 0}%
            </span>
          </div>
        </div>

        {city.specialization && city.specialization !== 'none' && (
          <div className="pt-3 border-t border-slate-700">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Specialization</span>
              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 capitalize">
                {city.specialization}
              </Badge>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}