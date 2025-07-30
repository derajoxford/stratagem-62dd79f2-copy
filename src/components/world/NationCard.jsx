import React from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Banknote, Building, Shield, Eye } from "lucide-react";

export default function NationCard({ nation, onViewDetails }) {
  
  const totalMilitaryStrength = nation.military_strength || 0;

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm flex flex-col justify-between hover:border-amber-500/50 transition-all">
      <CardHeader>
        <CardTitle className="text-white">{nation.name}</CardTitle>
        <p className="text-sm text-slate-400">Led by {nation.leader_name}</p>
        <Badge variant="secondary" className="mt-2 w-fit bg-purple-500/20 text-purple-400 border-purple-500/30">
          {nation.government_type}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-slate-400"><Users className="w-4 h-4" /> Population</span>
          <span className="text-white font-medium">{nation.population.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-slate-400"><Banknote className="w-4 h-4" /> Treasury</span>
          <span className="text-green-400 font-medium">${nation.treasury.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-slate-400"><Building className="w-4 h-4" /> Cities</span>
          <span className="text-white font-medium">{nation.cities}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-slate-400"><Shield className="w-4 h-4" /> Military Power</span>
          <span className="text-red-400 font-medium">{totalMilitaryStrength.toLocaleString()}</span>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={onViewDetails} className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200">
          <Eye className="w-4 h-4 mr-2" />
          View Details
        </Button>
      </CardFooter>
    </Card>
  );
}