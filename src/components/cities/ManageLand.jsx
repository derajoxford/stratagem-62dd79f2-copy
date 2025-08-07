
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { City } from "@/api/entities";
import { Nation } from "@/api/entities";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Coins, Loader2, Minus, Plus } from "lucide-react";

export default function ManageLand({ city, nation, gameConfig, onUpdate }) {
  const [buyAcres, setBuyAcres] = useState(50);
  const [sellAcres, setSellAcres] = useState(50);
  const [isProcessing, setIsProcessing] = useState(false);

  // Guard against rendering with incomplete data
  if (!nation || !city || !gameConfig) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-green-400" />
            Manage Territory
          </CardTitle>
        </CardHeader>
        <CardContent className="h-24 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </CardContent>
      </Card>
    );
  }

  const calculateLandCost = (acres) => {
    const baseCostPerAcre = 1000;
    const currentLand = city.land_area || 0;
    const scalingFactor = 1 + (currentLand / 2000);
    return Math.floor(acres * baseCostPerAcre * scalingFactor);
  };
  
  const calculateLandRefund = (acres) => {
    const baseCostPerAcre = 1000;
    const currentLand = city.land_area || 0;
    const scalingFactor = 1 + (currentLand / 2000);
    const avgCost = baseCostPerAcre * scalingFactor;
    const sellPercentage = gameConfig?.land_sell_percentage || 50; // Use gameConfig for sell percentage
    return Math.floor(acres * avgCost * (sellPercentage / 100));
  };

  const buyCost = calculateLandCost(buyAcres);
  const canAffordBuy = nation.treasury >= buyCost;
  const sellRefund = calculateLandRefund(sellAcres);
  const canSell = (city.land_area || 0) >= sellAcres;

  const handleBuy = async () => {
    if (!canAffordBuy || buyAcres <= 0) return;
    setIsProcessing(true);
    try {
      await Promise.all([
        City.update(city.id, { land_area: (city.land_area || 0) + buyAcres }),
        Nation.update(nation.id, { treasury: nation.treasury - buyCost, territory: (nation.territory || 0) + buyAcres })
      ]);
      await onUpdate();
      setBuyAcres(50);
    } catch (error) {
      console.error("Failed to buy land:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSell = async () => {
    if (!canSell || sellAcres <= 0) return;
    setIsProcessing(true);
    try {
      await Promise.all([
        City.update(city.id, { land_area: (city.land_area || 0) - sellAcres }),
        Nation.update(nation.id, { treasury: nation.treasury + sellRefund, territory: (nation.territory || 0) - sellAcres })
      ]);
      await onUpdate();
      setSellAcres(50);
    } catch (error) {
      console.error("Failed to sell land:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <MapPin className="w-5 h-5 text-green-400" />
          Manage Territory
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
              <Label className="text-slate-300">Acres to Buy</Label>
              <Input type="number" min="1" value={buyAcres} onChange={(e) => setBuyAcres(Math.max(1, parseInt(e.target.value) || 1))} className="bg-slate-700 border-slate-600 text-white" />
            </div>
            <div className="p-3 bg-slate-700/50 rounded-lg text-sm space-y-1">
              <div className="flex justify-between"><span className="text-slate-400">Cost:</span> <span className={`font-bold ${canAffordBuy ? 'text-green-400' : 'text-red-400'}`}>${buyCost.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Treasury:</span> <span className="text-white">${nation.treasury.toLocaleString()}</span></div>
            </div>
            <Button onClick={handleBuy} disabled={!canAffordBuy || isProcessing || buyAcres <= 0} className="w-full bg-green-600 hover:bg-green-700">
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-2" />Buy Land</>}
            </Button>
          </TabsContent>
          <TabsContent value="sell" className="pt-4 space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Acres to Sell</Label>
              <Input type="number" min="1" value={sellAcres} onChange={(e) => setSellAcres(Math.max(1, parseInt(e.target.value) || 1))} className="bg-slate-700 border-slate-600 text-white" />
            </div>
            <div className="p-3 bg-slate-700/50 rounded-lg text-sm space-y-1">
              <div className="flex justify-between"><span className="text-slate-400">Refund:</span> <span className="font-bold text-green-400">${sellRefund.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Current Land:</span> <span className="text-white">{(city.land_area || 0).toLocaleString()} acres</span></div>
            </div>
            <Button onClick={handleSell} disabled={!canSell || isProcessing || sellAcres <= 0} className="w-full bg-red-600 hover:bg-red-700">
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Minus className="w-4 h-4 mr-2" />Sell Land</>}
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
