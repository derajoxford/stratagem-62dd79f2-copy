
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { City, Nation } from "@/api/entities";
import { Map, Coins, AlertTriangle } from "lucide-react";

const LAND_COST_PER_ACRE = 50000;

export default function BuyLand({ city, nation, onUpdate }) {
  const [quantity, setQuantity] = useState(10);
  const [isBuying, setIsBuying] = useState(false);

  const totalCost = quantity * LAND_COST_PER_ACRE;
  const canAfford = nation.treasury >= totalCost;

  const handlePurchase = async () => {
    if (!canAfford || quantity <= 0) return;

    setIsBuying(true);
    try {
      await City.update(city.id, {
        land_area: city.land_area + quantity
      });
      await Nation.update(nation.id, {
        treasury: nation.treasury - totalCost
      });
      onUpdate();
      setQuantity(10);
    } catch (error) {
      console.error("Error purchasing land:", error);
    }
    setIsBuying(false);
  };

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Map className="w-5 h-5 text-green-400" />
          Buy Land
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-slate-400">
          Expand your city's territory. More land is required for large scale developments.
        </p>
        <div className="flex items-end gap-4">
          <div className="flex-grow">
            <label htmlFor="land-quantity" className="text-xs text-slate-300">Area (Acres)</label>
            <Input
              id="land-quantity"
              type="number"
              min="1"
              step="5"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              className="bg-slate-700 border-slate-600 text-white"
            />
          </div>
          <Button
            onClick={handlePurchase}
            disabled={isBuying || !canAfford || quantity <= 0}
            className="bg-green-600 hover:bg-green-700"
          >
            {isBuying ? "Purchasing..." : "Buy"}
          </Button>
        </div>
        <div className="text-sm text-slate-300 flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
          <span className="font-medium">Total Cost:</span>
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className={canAfford ? 'text-green-400' : 'text-red-400'}>
              ${totalCost.toLocaleString()}
            </span>
            {!canAfford && <AlertTriangle className="w-4 h-4 text-red-400" />}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
