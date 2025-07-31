import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, MapPin, Calendar, DollarSign, Coins } from "lucide-react";
import { format } from "date-fns";

export default function NationOverview({ nation }) {
  const populationDensity = nation.population / nation.territory;

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-amber-400" />
          Nation Statistics
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Treasury Display - Prominently Featured */}
        <div className="bg-gradient-to-r from-amber-500/10 to-yellow-500/10 p-4 rounded-lg border border-amber-500/20">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="w-6 h-6 text-amber-400" />
            <span className="text-amber-400 font-medium">National Treasury</span>
          </div>
          <div className="text-3xl font-bold text-white">
            ${nation.treasury.toLocaleString()}
          </div>
          <div className="text-sm text-slate-400 mt-1">
            Available funds for development and military
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-400 text-sm">Cities Developed</span>
                <span className="text-amber-400 text-sm font-medium">{nation.cities} Cities</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4 text-slate-500" />
                <span className="text-slate-400">Density:</span>
                <span className="text-white font-medium">{populationDensity.toFixed(0)}/km²</span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-sm">
              <Calendar className="w-4 h-4 text-slate-500" />
              <span className="text-slate-400">Established:</span>
              <span className="text-white font-medium">
                {format(new Date(nation.created_date), "MMM dd, yyyy")}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-slate-300 font-medium">Government</h4>
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              {nation.government_type.charAt(0).toUpperCase() + nation.government_type.slice(1)}
            </Badge>
            
            <div className="mt-4">
              <h4 className="text-slate-300 font-medium mb-2">National Metrics</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Military Strength</span>
                  <span className="text-white">{nation.military_strength || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Economic Power</span>
                  <span className="text-green-400">{Math.floor(nation.treasury / 100000)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Action Points</span>
                  <span className="text-blue-400">{nation.action_points || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}