
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { City, Nation, GameConfig } from '@/api/entities';
import { 
    Plus, Factory, Landmark, Hospital, School, Castle, Plane, Anchor, Trees, 
    Coins, Smile, AlertTriangle, TrendingUp, Recycle, Waves, Bus, BatteryCharging,
    Zap, Mountain, Pickaxe, Fuel, Wheat, Drill, Gem, Store, Building, Truck, Droplets,
    Shield
} from 'lucide-react';

const buildingCategories = {
  commerce: { 
    name: 'Commerce & Industry', 
    icon: Factory,
    buildings: {
      banks: { name: 'Bank', icon: Landmark },
      factories: { name: 'Factory', icon: Factory },
      shopping_malls: { name: 'Shopping Mall', icon: Store },
      corporate_offices: { name: 'Corporate Office', icon: Building },
      logistics_hubs: { name: 'Logistics Hub', icon: Truck },
    }
  },
  resources: {
    name: 'Natural Resource Production',
    icon: Mountain,
    buildings: {
      uranium_mines: { name: 'Uranium Mine', icon: Mountain },
      coal_mines: { name: 'Coal Mine', icon: Pickaxe },
      iron_mines: { name: 'Iron Mine', icon: Pickaxe },
      steel_mills: { name: 'Steel Mill', icon: Factory },
      aluminum_smelters: { name: 'Aluminum Smelter', icon: Factory },
      bauxite_mines: { name: 'Bauxite Mine', icon: Mountain },
      oil_wells: { name: 'Oil Well', icon: Fuel },
      farms: { name: 'Farm', icon: Wheat },
      copper_mines: { name: 'Copper Mine', icon: Drill },
      gold_mines: { name: 'Gold Mine', icon: Gem },
      diamond_mines: { name: 'Diamond Mine', icon: Gem },
      forestry: { name: 'Forestry', icon: Trees },
    }
  },
  civic: {
    name: 'Civic Improvements',
    icon: Hospital,
    buildings: {
      hospitals: { name: 'Hospital', icon: Hospital },
      schools: { name: 'School', icon: School },
      recycling_center: { name: 'Recycling Center', icon: Recycle },
      stormwater_management: { name: 'Stormwater Mgmt', icon: Droplets },
      public_transit: { name: 'Public Transit', icon: Bus },
      ev_incentives: { name: 'EV Incentives', icon: BatteryCharging },
    }
  },
  military: {
    name: 'Military',
    icon: Castle,
    buildings: {
      military_bases: { name: 'Military Base', icon: Castle, description: 'Houses soldiers and provides basic military training facilities' },
      ground_armaments: { name: 'Ground Armaments', icon: Shield, description: 'Armored vehicle depot where tanks and heavy equipment are stationed' },
      airports: { name: 'Air Force Base', icon: Plane, description: 'Military airfield for aircraft operations and pilot training' },
      seaports: { name: 'Naval Base', icon: Anchor, description: 'Maritime military facility for warships and naval operations' },
    }
  }
};

const powerPlants = {
  coal_power_plants: { name: 'Coal Power Plant', icon: Zap },
  nuclear_power_plants: { name: 'Nuclear Power Plant', icon: Zap },
};

const BuildingCard = ({ buildingKey, building, city, nation, onUpdate, gameConfig, powerStatus, totalBuildings, availableSlots }) => {
  const [isBuilding, setIsBuilding] = React.useState(false);

  const Icon = building.icon;
  const buildingCost = gameConfig?.city_improvement_costs?.[buildingKey] || 0;
  const canAfford = nation.treasury >= buildingCost;
  const hasEnoughSlots = (quantity) => (totalBuildings + quantity) <= availableSlots;
  const currentCount = city.infrastructure?.[buildingKey] || 0;
  const effects = gameConfig?.city_improvement_effects?.[buildingKey] || {};
  
  const isPowerPlant = buildingKey.includes('power_plant');

  // For non-power plants, check if city has sufficient power capacity
  const hasSufficientPower = isPowerPlant || (powerStatus && powerStatus.surplus >= 0);

  const handleBuild = async () => {
    const quantity = 1;
    const totalCost = buildingCost * quantity;

    if (!canAfford || !hasEnoughSlots(quantity)) {
      return;
    }

    setIsBuilding(true);
    try {
      const cityUpdatePayload = {
        infrastructure: {
          ...city.infrastructure,
          [buildingKey]: (city.infrastructure[buildingKey] || 0) + quantity,
        },
        income_per_turn: (city.income_per_turn || 0), // Changed from daily_income
        happiness: (city.happiness || 75),
        pollution_level: (city.pollution_level || 0),
        power_capacity: (city.power_capacity || 0),
      };

      const powerConfig = gameConfig?.power_plant_settings;

      // Update income and happiness based on effects
      if (effects.income) {
        cityUpdatePayload.income_per_turn += (effects.income * quantity); // Changed from daily_income
      }
      if (effects.happiness) {
        const newHappiness = (city.happiness || 75) + (effects.happiness * quantity);
        cityUpdatePayload.happiness = Math.max(0, Math.min(100, newHappiness));
      }

      // Update power capacity and pollution based on building type
      if (buildingKey === 'coal_power_plants' && powerConfig?.coal_power_plants) {
        cityUpdatePayload.power_capacity += (powerConfig.coal_power_plants.power_output * quantity);
        const newPollution = (city.pollution_level || 0) + (powerConfig.coal_power_plants.pollution_per_plant * quantity);
        cityUpdatePayload.pollution_level = Math.max(0, Math.min(100, newPollution));
      } else if (buildingKey === 'nuclear_power_plants' && powerConfig?.nuclear_power_plants) {
        cityUpdatePayload.power_capacity += (powerConfig.nuclear_power_plants.power_output * quantity);
        const newPollution = (city.pollution_level || 0) + (powerConfig.nuclear_power_plants.pollution_per_plant * quantity);
        cityUpdatePayload.pollution_level = Math.max(0, Math.min(100, newPollution));
      } else {
        // For non-power plants, update pollution from city_improvement_effects
        if (effects.pollution) {
          const newPollution = (city.pollution_level || 0) + (effects.pollution * quantity);
          cityUpdatePayload.pollution_level = Math.max(0, Math.min(100, newPollution));
        }
      }
      
      const updatePromises = [
        City.update(city.id, cityUpdatePayload),
        Nation.update(nation.id, {
          treasury: nation.treasury - totalCost,
        })
      ];

      await Promise.all(updatePromises);
      onUpdate();
    } catch (error) {
      console.error(`Error building ${buildingKey}:`, error);
    }
    setIsBuilding(false);
  };

  return (
    <div className={`p-4 rounded-lg space-y-3 ${isPowerPlant ? 'bg-yellow-900/20 border border-yellow-500/30' : 'bg-slate-700/50'}`}>
      <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
              <Icon className={`w-5 h-5 ${isPowerPlant ? 'text-yellow-400' : 'text-slate-300'}`} />
              <h4 className="font-semibold text-white">{building.name}</h4>
              {isPowerPlant && (
                <Badge className="bg-yellow-500/20 text-yellow-400 text-xs">POWER</Badge>
              )}
          </div>
          <span className="text-sm text-white font-mono px-2 py-1 bg-slate-900 rounded">{currentCount}</span>
      </div>

      {building.description && (
        <p className="text-slate-400 text-xs italic">{building.description}</p>
      )}

      {isPowerPlant && gameConfig?.power_plant_settings && (
        <div className="text-xs space-y-1">
          <div className="flex items-center justify-between text-yellow-400">
            <span>Power Output:</span>
            <span>+{gameConfig.power_plant_settings[buildingKey]?.power_output || 0} units</span>
          </div>
          <div className="flex items-center justify-between text-orange-400">
            <span>Pollution:</span>
            <span>+{gameConfig.power_plant_settings[buildingKey]?.pollution_per_plant || 0} per plant</span>
          </div>
        </div>
      )}

      {!isPowerPlant && !hasSufficientPower && (
        <div className="text-xs">
          <div className="flex items-center justify-between text-red-400">
            <span>Power Required!</span>
            <AlertTriangle className="w-3 h-3" />
          </div>
        </div>
      )}

      <div className="text-xs space-y-1">
        {effects.income ? (
          <div className="flex items-center justify-between text-green-400">
            <span>Income:</span>
            <span>+${effects.income.toLocaleString()}/turn</span> {/* Changed from /day */}
          </div>
        ) : null}
        {effects.happiness ? (
          <div className={`flex items-center justify-between ${effects.happiness > 0 ? 'text-blue-400' : 'text-yellow-400'}`}>
            <span>Happiness:</span>
            <span>{effects.happiness > 0 ? '+' : ''}{effects.happiness}</span>
          </div>
        ) : null}
        {effects.pollution ? (
          <div className={`flex items-center justify-between ${effects.pollution > 0 ? 'text-red-400' : 'text-green-400'}`}>
            <span>Pollution:</span>
            <span>{effects.pollution > 0 ? '+' : ''}{effects.pollution}</span>
          </div>
        ) : null}
      </div>

      <div className="text-xs text-slate-400 flex justify-between">
        <span>Cost: ${buildingCost.toLocaleString()}</span>
      </div>
      
      <Button 
        className="w-full"
        variant="outline"
        disabled={!canAfford || !hasEnoughSlots(1) || (!isPowerPlant && !hasSufficientPower) || isBuilding}
        onClick={handleBuild}
      >
        {isBuilding ? 'Building...' : (<><Plus className="w-4 h-4 mr-2" /> Build</>)}
      </Button>
      
      {!hasSufficientPower && !isPowerPlant && (
        <div className="flex items-center gap-1 text-red-400 text-xs">
          <AlertTriangle className="w-3 h-3" />
          <span>Insufficient power capacity</span>
        </div>
      )}
      {!canAfford && (
        <div className="flex items-center gap-1 text-red-400 text-xs">
          <AlertTriangle className="w-3 h-3" />
          <span>Not enough money</span>
        </div>
      )}
      {!hasEnoughSlots(1) && (
        <div className="flex items-center gap-1 text-red-400 text-xs">
          <AlertTriangle className="w-3 h-3" />
          <span>No available slots</span>
        </div>
      )}
    </div>
  );
};

export default function CityInfrastructure({ city, nation, onUpdate }) {
  const [gameConfig, setGameConfig] = React.useState(null);

  React.useEffect(() => {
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

  const totalBuildings = Object.values(city.infrastructure || {}).reduce((sum, count) => sum + count, 0);
  const availableSlots = Math.floor(city.infrastructure_slots / 50);

  const calculatePowerStatus = () => {
    if (!gameConfig?.power_plant_settings) return null;

    const coalPlants = city.infrastructure?.coal_power_plants || 0;
    const nuclearPlants = city.infrastructure?.nuclear_power_plants || 0;

    const coalPower = coalPlants * (gameConfig.power_plant_settings.coal_power_plants?.power_output || 0);
    const nuclearPower = nuclearPlants * (gameConfig.power_plant_settings.nuclear_power_plants?.power_output || 0);
    const totalPowerCapacity = coalPower + nuclearPower;

    const totalPowerNeeded = city.infrastructure_slots || 0;

    return {
      capacity: totalPowerCapacity,
      consumption: totalPowerNeeded,
      surplus: totalPowerCapacity - totalPowerNeeded,
      coalContribution: coalPower,
      nuclearContribution: nuclearPower
    };
  };

  const calculateCityEffects = () => {
    if (!gameConfig?.city_improvement_effects || !city.infrastructure) return null;

    let totalIncome = 0;
    let totalHappiness = 0;
    let totalPollution = 0;

    Object.entries(city.infrastructure).forEach(([buildingType, count]) => {
      const effects = gameConfig.city_improvement_effects[buildingType];
      if (effects && count > 0) {
        totalIncome += (effects.income || 0) * count;
        totalHappiness += (effects.happiness || 0) * count;
        
        // Pollution calculation needs to consider power plants pollution from power_plant_settings
        const powerPlantSettings = gameConfig.power_plant_settings;
        if (buildingType === 'coal_power_plants' && powerPlantSettings?.coal_power_plants) {
            totalPollution += (powerPlantSettings.coal_power_plants.pollution_per_plant || 0) * count;
        } else if (buildingType === 'nuclear_power_plants' && powerPlantSettings?.nuclear_power_plants) {
            totalPollution += (powerPlantSettings.nuclear_power_plants.pollution_per_plant || 0) * count;
        } else {
            // For non-power plants, use pollution from city_improvement_effects
            totalPollution += (effects.pollution || 0) * count;
        }
      }
    });

    return { totalIncome, totalHappiness, totalPollution };
  };

  const effects = calculateCityEffects();
  const powerStatus = calculatePowerStatus();

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="text-white">City Buildings</CardTitle>
          <span className="text-sm font-medium text-amber-400">
            Building Slots: {totalBuildings} / {availableSlots}
          </span>
        </div>
        
        {powerStatus && (
          <div className="mt-4 p-4 bg-slate-900/50 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-yellow-400" />
              <span className="text-white font-medium">Power Grid Status</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-slate-400">Total Capacity</div>
                <div className="text-yellow-400 font-bold">{powerStatus.capacity} units</div>
                <div className="text-xs text-slate-500">
                  Coal: {powerStatus.coalContribution} | Nuclear: {powerStatus.nuclearContribution}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Infrastructure Need</div>
                <div className="text-blue-400 font-bold">{powerStatus.consumption} units</div>
                <div className={`text-xs font-medium ${powerStatus.surplus >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {powerStatus.surplus >= 0 ? `+${powerStatus.surplus} surplus` : `${Math.abs(powerStatus.surplus)} deficit`}
                </div>
              </div>
            </div>
            {powerStatus.capacity > 0 && (
              <div className="mt-3">
                <Progress 
                  value={Math.min((powerStatus.consumption / powerStatus.capacity) * 100, 100)} 
                  className="h-2 bg-slate-700" 
                />
              </div>
            )}
            {powerStatus.surplus < 0 && (
              <div className="flex items-center gap-2 mt-2 text-red-400 text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Power shortage! City income reduced proportionally.</span>
              </div>
            )}
          </div>
        )}

        {effects && (
          <div className="grid grid-cols-3 gap-4 mt-4 p-4 bg-slate-900/50 rounded-lg">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Coins className="w-4 h-4 text-green-400" />
                <span className="text-sm text-slate-400">Total Income</span>
              </div>
              <span className="text-green-400 font-bold">${effects.totalIncome.toLocaleString()}/turn</span> {/* Changed from /day */}
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Smile className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-slate-400">Happiness Effect</span>
              </div>
              <span className={`font-bold ${effects.totalHappiness >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {effects.totalHappiness > 0 ? '+' : ''}{effects.totalHappiness}
              </span>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <AlertTriangle className="w-4 h-4 text-orange-400" />
                <span className="text-sm text-slate-400">Pollution Effect</span>
              </div>
              <span className={`font-bold ${effects.totalPollution <= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {effects.totalPollution > 0 ? '+' : ''}{effects.totalPollution}
              </span>
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-yellow-400 mb-3 flex items-center gap-2">
                <Zap /> Power Generation
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(powerPlants).map(([key, building]) => (
                    <BuildingCard key={key} buildingKey={key} building={building} city={city} nation={nation} onUpdate={onUpdate} gameConfig={gameConfig} powerStatus={powerStatus} totalBuildings={totalBuildings} availableSlots={availableSlots} />
                ))}
            </div>
          </div>
          <Accordion type="multiple" defaultValue={['commerce', 'resources', 'civic', 'military']} className="w-full">
            {Object.entries(buildingCategories).map(([catKey, category]) => {
              const CategoryIcon = category.icon;
              return (
                <AccordionItem key={catKey} value={catKey}>
                  <AccordionTrigger className="text-lg font-semibold text-purple-400 hover:text-purple-300">
                    <div className="flex items-center gap-2">
                        <CategoryIcon /> {category.name}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                      {Object.entries(category.buildings).map(([key, building]) => (
                          <BuildingCard key={key} buildingKey={key} building={building} city={city} nation={nation} onUpdate={onUpdate} gameConfig={gameConfig} powerStatus={powerStatus} totalBuildings={totalBuildings} availableSlots={availableSlots} />
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
        {totalBuildings >= availableSlots && (
            <p className="text-center text-amber-400 mt-6 text-sm">
                No available building slots. Purchase more infrastructure to expand.
            </p>
        )}
      </CardContent>
    </Card>
  );
}
