
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label"; // Added Label import
import { City, Nation, GameConfig, Resource } from "@/api/entities";
import {
  Building,
  Coins,
  AlertTriangle,
  Landmark,
  Factory,
  Zap,
  Hospital,
  School,
  Mountain,
  Pickaxe,
  Fuel,
  Wheat,
  Drill,
  Gem,
  Trees,
  Recycle,
  Droplets,
  Bus,
  Car,
  Shield,
  Plane,
  Ship,
  Plus,
  Hammer,
  Layers,
  Building2 // Added Building2 import
} from "lucide-react";

const improvementData = {
  economic: {
    commerce_hubs: { name: "Commerce Hubs", icon: Landmark, description: "Boosts trade income and economic growth.", category: 'economic' },
    manufacturing_plants: { name: "Manufacturing Plants", icon: Factory, description: "Increases industrial output and production capacity.", category: 'economic' },
    power_plants: { name: "Power Plants", icon: Zap, description: "Generates energy to power your cities and industries.", category: 'economic' },
    hospitals: { name: "Hospitals", icon: Hospital, description: "Improves public health and population growth.", category: 'economic' },
    universities: { name: "Universities", icon: School, description: "Boosts research output and technological advancement.", category: 'economic' },
    transport_networks: { name: "Transport Networks", icon: Bus, description: "Enhances logistics and goods distribution.", category: 'economic' },
    residential_zones: { name: "Residential Zones", icon: Car, description: "Provides housing for citizens, increasing population capacity.", category: 'economic' },
  },
  resource: {
    uranium_mines: { name: "Uranium Mines", icon: Mountain, description: "Extract uranium for nuclear programs.", category: 'resource' },
    coal_mines: { name: "Coal Mines", icon: Pickaxe, description: "Mine coal for energy production.", category: 'resource' },
    steel_mills: { name: "Steel Mills", icon: Hammer, description: "Produce steel for advanced construction.", category: 'resource' },
    aluminum_smelters: { name: "Aluminum Smelters", icon: Layers, description: "Smelt bauxite into lightweight aluminum.", category: 'resource' },
    bauxite_mines: { name: "Bauxite Mines", icon: Mountain, description: "Extract bauxite ore for aluminum.", category: 'resource' },
    oil_wells: { name: "Oil Wells", icon: Fuel, description: "Drill for crude oil reserves.", category: 'resource' },
    farms: { name: "Farms", icon: Wheat, description: "Produce food for your population.", category: 'resource' },
    copper_mines: { name: "Copper Mines", icon: Drill, description: "Mine copper for industrial use.", category: 'resource' },
    gold_mines: { name: "Gold Mines", icon: Gem, description: "Extract precious gold reserves.", category: 'resource' },
    diamond_mines: { name: "Diamond Mines", icon: Gem, description: "Mine rare diamonds for luxury trade.", category: 'resource' },
    forestry: { name: "Forestry", icon: Trees, description: "Harvest wood from managed forests.", category: 'resource' }
  },
  environmental: {
    water_purification: { name: "Water Purification", icon: Droplets, description: "Improves water quality and public health.", category: 'environmental' },
    waste_recycling: { name: "Waste Recycling", icon: Recycle, description: "Reduces pollution and generates new resources.", category: 'environmental' },
  },
  military: {
    military_bases: { name: "Military Bases", icon: Shield, description: "Enhances defensive capabilities and troop deployment.", category: 'military' },
    airports: { name: "Airports", icon: Plane, description: "Facilitates air travel and rapid deployment of air units.", category: 'military' },
    naval_ports: { name: "Naval Ports", icon: Ship, description: "Enables naval operations and maritime trade.", category: 'military' },
  }
};

// Removed INFRA_COST_PER_POINT as it's replaced by gameConfig

export default function BuyInfrastructure({ city, nation, onUpdate }) {
  const [infrastructurePoints, setInfrastructurePoints] = useState(50);
  const [gameConfig, setGameConfig] = useState(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    loadGameConfig();
  }, []);

  const loadGameConfig = async () => {
    try {
      const configs = await GameConfig.list();
      if (configs.length > 0) {
        setGameConfig(configs[0]);
      }
    } catch (error) {
      console.error("Error loading game config:", error);
    }
  };

  // Calculate scalable infrastructure cost
  const calculateInfrastructureCost = (points, currentInfra) => {
    if (!gameConfig) return points * 1000; // fallback cost if config not loaded
    
    const baseCost = gameConfig.infrastructure_cost_per_point || 1000;
    const scalingFactor = gameConfig.infrastructure_scaling_factor || 1.02;
    
    let totalCost = 0;
    for (let i = 0; i < points; i++) {
      const currentLevel = currentInfra + i;
      const pointCost = Math.floor(baseCost * Math.pow(scalingFactor, currentLevel));
      totalCost += pointCost;
    }
    
    return totalCost;
  };

  const totalCost = calculateInfrastructureCost(infrastructurePoints, city.infrastructure_slots);
  const canAfford = nation.treasury >= totalCost;
  const currentSlots = Math.floor(city.infrastructure_slots / 50);
  const newSlots = Math.floor((city.infrastructure_slots + infrastructurePoints) / 50);
  const slotsGained = newSlots - currentSlots;

  const handlePurchase = async () => {
    if (!canAfford || infrastructurePoints <= 0) {
      setFeedback({ type: 'error', message: 'Cannot purchase: Insufficient funds or invalid quantity.' });
      return;
    }

    setIsPurchasing(true);
    setFeedback(null);
    try {
      await Promise.all([
        City.update(city.id, {
          infrastructure_slots: city.infrastructure_slots + infrastructurePoints
        }),
        Nation.update(nation.id, {
          treasury: nation.treasury - totalCost
        })
      ]);

      setFeedback({ type: 'success', message: `Successfully purchased ${infrastructurePoints} infrastructure points!` });
      onUpdate();
      // Optionally reset points or keep current value
      // setInfrastructurePoints(50); 
    } catch (error) {
      console.error("Error purchasing infrastructure:", error);
      setFeedback({ type: 'error', message: 'Failed to purchase infrastructure.' });
    }
    setIsPurchasing(false);
  };

  if (!gameConfig) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            Buy Infrastructure
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-slate-400 text-center py-8">Loading infrastructure costs...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Building2 className="w-5 h-5 text-amber-400" />
          Buy Infrastructure
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {feedback && (
          <div className={`p-3 rounded-lg text-sm ${
            feedback.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
          }`}>
            {feedback.message}
          </div>
        )}

        <div className="bg-slate-700/50 p-4 rounded-lg">
          <div className="text-amber-400 font-medium mb-2">Current Infrastructure</div>
          <div className="text-white text-2xl font-bold">{city.infrastructure_slots}</div>
          <div className="text-slate-400 text-sm">
            {currentSlots} building slots available
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="infra-points" className="text-slate-300 mb-2 block">
              Infrastructure Points to Purchase
            </Label>
            <Input
              id="infra-points"
              type="number"
              min="50"
              step="50"
              value={infrastructurePoints}
              onChange={(e) => setInfrastructurePoints(parseInt(e.target.value) || 50)}
              className="bg-slate-700 border-slate-600 text-white"
            />
          </div>

          <div className="bg-slate-700/50 p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Points to Purchase:</span>
              <span className="text-white font-medium">{infrastructurePoints}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">New Building Slots:</span>
              <span className="text-green-400 font-medium">+{slotsGained}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Total After Purchase:</span>
              <span className="text-white font-medium">{city.infrastructure_slots + infrastructurePoints} points ({newSlots} slots)</span>
            </div>
            <div className="border-t border-slate-600 pt-2 mt-2">
              <div className="flex justify-between">
                <span className="text-slate-300">Total Cost:</span>
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span className={`font-bold ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
                    ${totalCost.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {!canAfford && (
            <div className="text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Insufficient funds. Need ${(totalCost - nation.treasury).toLocaleString()} more.
            </div>
          )}
        </div>

        <Button
          onClick={handlePurchase}
          disabled={!canAfford || isPurchasing || infrastructurePoints <= 0}
          className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
        >
          {isPurchasing ? "Purchasing..." : `Purchase Infrastructure - $${totalCost.toLocaleString()}`}
        </Button>
      </CardContent>
    </Card>
  );
}
