
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { City } from "@/api/entities";
import { Nation } from "@/api/entities";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Coins, AlertTriangle, Building2, Loader2, Minus, Plus } from "lucide-react";

export default function ManageInfrastructure({ city, nation, gameConfig, onUpdate }) {
  const [buyPoints, setBuyPoints] = useState(50);
  const [sellPoints, setSellPoints] = useState(50);
  const [isProcessing, setIsProcessing] = useState(false);

  // Guard against rendering with incomplete data
  if (!nation || !city || !gameConfig) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            Manage Infrastructure
          </CardTitle>
        </CardHeader>
        <CardContent className="h-24 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </CardContent>
      </Card>
    );
  }

  const calculateInfrastructureCost = (points) => {
    if (!gameConfig) return points * 1000;
    const baseCost = gameConfig.infrastructure_cost_per_point || 1000;
    const scalingFactor = gameConfig.infrastructure_scaling_factor || 1.02;
    const currentInfra = city.infrastructure_slots || 0;
    
    let totalCost = 0;
    for (let i = 0; i < points; i++) {
      totalCost += Math.floor(baseCost * Math.pow(scalingFactor, currentInfra + i));
    }
    return totalCost;
  };

  const calculateInfrastructureRefund = (points) => {
    if (!gameConfig) return points * 500;
    const baseCost = gameConfig.infrastructure_cost_per_point || 1000;
    const sellPercentage = gameConfig.infrastructure_sell_percentage || 50;
    return Math.floor(points * baseCost * (sellPercentage / 100));
  };

  const buyCost = calculateInfrastructureCost(buyPoints);
  const canAffordBuy = nation.treasury >= buyCost;
  const sellRefund = calculateInfrastructureRefund(sellPoints);
  const canSell = (city.infrastructure_slots || 0) >= sellPoints;

  const handleBuy = async () => {
    if (!canAffordBuy || buyPoints <= 0) return;
    setIsProcessing(true);
    try {
      await Promise.all([
        City.update(city.id, { infrastructure_slots: (city.infrastructure_slots || 0) + buyPoints }),
        Nation.update(nation.id, { treasury: nation.treasury - buyCost })
      ]);
      await onUpdate();
      setBuyPoints(50);
    } catch (error) {
      console.error("Failed to buy infrastructure:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSell = async () => {
    if (!canSell || sellPoints <= 0) return;
    setIsProcessing(true);
    try {
      await Promise.all([
        City.update(city.id, { infrastructure_slots: (city.infrastructure_slots || 0) - sellPoints }),
        Nation.update(nation.id, { treasury: nation.treasury + sellRefund })
      ]);
      await onUpdate();
      setSellPoints(50);
    } catch (error) {
      console.error("Failed to sell infrastructure:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Building2 className="w-5 h-5 text-amber-400" />
          Manage Infrastructure
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="buy">
          <TabsList className="grid w-full grid-cols-2 bg-slate-700">
            <TabsTrigger value="buy" className="data-[state=active]:bg-green-900/50 data-[state=active]:text-green-400">Buy</TabsTrigger>
            <TabsTrigger value="sell" className="data-[state=active]:bg-red-900/50 data-[state=active]:text-red-400">Sell</TabsTrigger>
          </TabsList>
          <TabsContent value="buy" className="pt-4 space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Points to Buy</Label>
              <Input type="number" min="1" value={buyPoints} onChange={(e) => setBuyPoints(Math.max(1, parseInt(e.target.value) || 1))} className="bg-slate-700 border-slate-600 text-white" />
              <p className="text-xs text-slate-400">Each 50 points = 1 building slot.</p>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-lg text-sm space-y-1">
              <div className="flex justify-between"><span className="text-slate-400">Cost:</span> <span className={`font-bold ${canAffordBuy ? 'text-green-400' : 'text-red-400'}`}>${buyCost.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Treasury:</span> <span className="text-white">${nation.treasury.toLocaleString()}</span></div>
            </div>
            <Button onClick={handleBuy} disabled={!canAffordBuy || isProcessing || buyPoints <= 0} className="w-full bg-green-600 hover:bg-green-700">
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-2" />Buy Infrastructure</>}
            </Button>
          </TabsContent>
          <TabsContent value="sell" className="pt-4 space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Points to Sell</Label>
              <Input type="number" min="1" value={sellPoints} onChange={(e) => setSellPoints(Math.max(1, parseInt(e.target.value) || 1))} className="bg-slate-700 border-slate-600 text-white" />
            </div>
            <div className="p-3 bg-slate-700/50 rounded-lg text-sm space-y-1">
              <div className="flex justify-between"><span className="text-slate-400">Refund:</span> <span className="font-bold text-green-400">${sellRefund.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Current Points:</span> <span className="text-white">{(city.infrastructure_slots || 0).toLocaleString()}</span></div>
            </div>
            <Button onClick={handleSell} disabled={!canSell || isProcessing || sellPoints <= 0} className="w-full bg-red-600 hover:bg-red-700">
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Minus className="w-4 h-4 mr-2" />Sell Infrastructure</>}
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
