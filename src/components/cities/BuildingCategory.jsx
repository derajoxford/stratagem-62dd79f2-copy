
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { City, Nation, Resource } from '@/api/entities';
import {
  Building, Building2, Store, Truck, Factory, Hammer, Zap, Package, Shield, Plane, Anchor, Bomb, Atom,
  Pickaxe, Mountain, Droplets, Gem, Trees, Wheat, Heart, Recycle, Bus, Leaf,
  Coins, Box, Loader2, AlertCircle, Plus, AlertTriangle, CheckCircle, MaximizeIcon,
  HeartPulse, University, Wrench, RefreshCw
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";


const resourceIcons = {
  oil: Droplets,
  iron: Mountain,
  steel: Hammer,
  aluminum: Box,
  coal: Mountain,
  uranium: Atom,
  food: Wheat,
  gold: Coins,
  bauxite: Mountain,
  copper: Pickaxe,
  diamonds: Gem,
  wood: Trees,
  ammo: Package,
  gasoline: Droplets,
};

// Modified component props as per outline: 'categoryName' instead of 'category',
// 'myResources' instead of 'resources'. 'buildings' and 'availableSlots' are new props.
export default function BuildingCategory({ categoryName, buildings, city, nation, myResources, gameConfig, onUpdate, availableSlots }) {
    const [quantities, setQuantities] = useState({});
    const [isProcessing, setIsProcessing] = useState(false);

    // Defensive check - ensure all required data is available
    // Adjusted check for new prop names 'myResources'
    if (!city || !gameConfig || !myResources) {
      return (
        <div className="p-8 text-center text-slate-400">
          Loading building data...
        </div>
      );
    }

    // Replaced 'buildingMetadata' with 'allBuildingTypes' as per outline.
    // The 'color' property from the old 'buildingMetadata' is removed as it's not in the outline.
    const allBuildingTypes = {
        // Commercial Buildings
        banks: {
            name: 'Banks',
            description: 'Financial institutions that boost city income',
            icon: Building2,
            type: 'banks'
        },
        factories: {
            name: 'Factories',
            description: 'Industrial facilities that generate income and jobs',
            icon: Factory,
            type: 'factories'
        },
        shopping_malls: {
            name: 'Shopping Malls',
            description: 'Commercial centers that attract consumers and boost economy',
            icon: Store,
            type: 'shopping_malls'
        },
        corporate_offices: {
            name: 'Corporate Offices',
            description: 'Business headquarters that generate steady income',
            icon: Building2,
            type: 'corporate_offices'
        },
        logistics_hubs: {
            name: 'Logistics Hubs',
            description: 'Distribution centers that improve economic efficiency',
            icon: Truck,
            type: 'logistics_hubs'
        },

        // Social Buildings
        hospitals: {
            name: 'Hospitals',
            description: 'Healthcare facilities that improve population happiness',
            icon: HeartPulse,
            type: 'hospitals'
        },
        schools: {
            name: 'Schools',
            description: 'Educational institutions that boost happiness and productivity',
            icon: University,
            type: 'schools'
        },

        // Power Generation
        coal_power_plants: {
            name: 'Coal Power Plants',
            description: 'Generate electricity using coal as fuel',
            icon: Zap,
            type: 'coal_power_plants'
        },
        nuclear_power_plants: {
            name: 'Nuclear Power Plants',
            description: 'High-output clean energy using uranium fuel',
            icon: Atom,
            type: 'nuclear_power_plants'
        },

        // Resource Extraction
        uranium_mines: {
            name: 'Uranium Mines',
            description: 'Extract uranium ore for nuclear energy and weapons',
            icon: Atom,
            type: 'uranium_mines'
        },
        coal_mines: {
            name: 'Coal Mines',
            description: 'Extract coal for power generation and steel production',
            icon: Pickaxe,
            type: 'coal_mines'
        },
        iron_mines: {
            name: 'Iron Mines',
            description: 'Extract iron ore for steel production',
            icon: Pickaxe,
            type: 'iron_mines'
        },
        bauxite_mines: {
            name: 'Bauxite Mines',
            description: 'Extract bauxite ore for aluminum production',
            icon: Pickaxe,
            type: 'bauxite_mines'
        },
        oil_wells: {
            name: 'Oil Wells',
            description: 'Extract crude oil for refining into gasoline',
            icon: Droplets,
            type: 'oil_wells'
        },
        farms: {
            name: 'Farms',
            description: 'Produce food to feed the population',
            icon: Wheat,
            type: 'farms'
        },
        copper_mines: {
            name: 'Copper Mines',
            description: 'Extract copper for electronics and advanced manufacturing',
            icon: Pickaxe,
            type: 'copper_mines'
        },
        gold_mines: {
            name: 'Gold Mines',
            description: 'Extract precious gold for economic reserves',
            icon: Gem,
            type: 'gold_mines'
        },
        diamond_mines: {
            name: 'Diamond Mines',
            description: 'Extract diamonds for industrial and luxury applications',
            icon: Gem,
            type: 'diamond_mines'
        },
        forestry: {
            name: 'Forestry',
            description: 'Harvest wood for construction and manufacturing',
            icon: Leaf,
            type: 'forestry'
        },

        // Resource Processing
        steel_mills: {
            name: 'Steel Mills',
            description: 'Convert iron ore into steel for military and construction',
            icon: Wrench,
            type: 'steel_mills'
        },
        aluminum_smelters: {
            name: 'Aluminum Smelters',
            description: 'Process bauxite into aluminum for aircraft and vehicles',
            icon: Zap,
            type: 'aluminum_smelters'
        },
        oil_refineries: { // NEW BUILDING: Oil Refineries
            name: 'Oil Refineries',
            description: 'Process crude oil into gasoline for military and civilian use',
            icon: Droplets,
            type: 'oil_refineries'
        },
        ammunition_factories: {
            name: 'Ammunition Factories',
            description: 'Produce ammunition for military forces',
            icon: Package,
            type: 'ammunition_factories'
        },

        // Military Buildings
        military_bases: {
            name: 'Military Bases',
            description: 'House and train ground forces and armored units',
            icon: Shield,
            type: 'military_bases'
        },
        airports: {
            name: 'Airports',
            description: 'House and maintain aircraft for military operations',
            icon: Plane,
            type: 'airports'
        },
        seaports: {
            name: 'Seaports',
            description: 'House and maintain naval vessels',
            icon: Anchor,
            type: 'seaports'
        },
        bomb_factories: {
            name: 'Bomb Factories',
            description: 'Manufacture conventional explosive ordnance',
            icon: AlertTriangle,
            type: 'bomb_factories'
        },
        high_energy_weapons_center: {
            name: 'High Energy Weapons Center',
            description: 'Develop and maintain nuclear weapons',
            icon: Atom,
            type: 'high_energy_weapons_center'
        },

        // Environmental Buildings
        recycling_center: {
            name: 'Recycling Center',
            description: 'Process waste and reduce environmental pollution',
            icon: RefreshCw,
            type: 'recycling_center'
        },
        stormwater_management: {
            name: 'Stormwater Management',
            description: 'Manage water runoff and reduce pollution',
            icon: Droplets,
            type: 'stormwater_management'
        },
        public_transit: {
            name: 'Public Transit',
            description: 'Reduce traffic congestion and pollution while boosting happiness',
            icon: Bus,
            type: 'public_transit'
        },
        ev_incentives: {
            name: 'EV Incentives',
            description: 'Promote electric vehicles to reduce pollution',
            icon: Zap,
            type: 'ev_incentives'
        }
    };

    // 'categoryToBuildingKeys' mapping removed as per outline.

    const handlePurchase = async (buildingType, quantity) => {
        // Early exit if quantity is invalid or already processing
        if (quantity <= 0 || isProcessing) return;

        const building = allBuildingTypes[buildingType];
        if (!building) {
            console.error(`Attempted to purchase unknown building type: ${buildingType}`);
            return;
        }

        // The outline implies gameConfig.city_improvement_costs[buildingType] is a number (money cost)
        const moneyCostPerUnit = gameConfig.city_improvement_costs?.[buildingType] || 0;
        const totalMoneyCost = moneyCostPerUnit * quantity;
        
        // The outline implies gameConfig.unit_resource_requirements[buildingType] is an object of resources
        const resourceRequirements = gameConfig.unit_resource_requirements?.[buildingType] || {};

        // Check if nation has enough treasury
        if (nation.treasury < totalMoneyCost) {
            console.warn("Insufficient funds for purchase.");
            return;
        }

        // Check resource requirements using 'myResources'
        const hasEnoughResources = Object.entries(resourceRequirements).every(([resource, requiredPerUnit]) => {
            const available = myResources[resource] || 0;
            const totalRequired = requiredPerUnit * quantity;
            return available >= totalRequired;
        });

        if (!hasEnoughResources) {
            console.warn("Insufficient resources for purchase.");
            return;
        }

        // Check current building count against limit
        const currentCount = city.infrastructure?.[buildingType] || 0;
        const limit = gameConfig.city_improvement_limits?.[buildingType]; // Can be null/undefined for no limit
        if (limit !== null && limit !== undefined && (currentCount + quantity) > limit) {
            console.warn(`Building limit reached for ${building.name}. Cannot build ${quantity} units.`);
            return;
        }

        // Check available city slots
        if (availableSlots < quantity) {
            console.warn(`Not enough available city slots. ${quantity} needed, ${availableSlots} available.`);
            return;
        }

        setIsProcessing(true); // Set processing true to prevent multiple clicks
        try {
            const newInfrastructure = { ...city.infrastructure };
            newInfrastructure[buildingType] = (newInfrastructure[buildingType] || 0) + quantity;

            // Prepare resource updates for Resource entity
            const resourceUpdatePayload = {};
            Object.entries(resourceRequirements).forEach(([resource, requiredPerUnit]) => {
                const totalRequired = requiredPerUnit * quantity;
                if (totalRequired > 0) {
                    resourceUpdatePayload[resource] = (myResources[resource] || 0) - totalRequired;
                }
            });

            // Perform updates
            await Promise.all([
                City.update(city.id, { infrastructure: newInfrastructure }),
                Nation.update(nation.id, { treasury: nation.treasury - totalMoneyCost }),
                Object.keys(resourceUpdatePayload).length > 0 ? Resource.update(myResources.id, resourceUpdatePayload) : Promise.resolve(),
            ]);

            if (onUpdate) {
                await onUpdate(); // Trigger a data refresh
            }
        } catch (error) {
            console.error("Error purchasing building:", error);
        } finally {
            setIsProcessing(false); // Reset processing status
        }
    };

    // BuildingCard component for rendering individual building details
    const BuildingCard = ({ buildingType, building }) => {
        const currentCount = city.infrastructure?.[buildingType] || 0;
        const limit = gameConfig.city_improvement_limits?.[buildingType]; // Can be undefined/null for no limit
        const displayLimit = (limit === null || limit === undefined) ? 'N/A' : limit;

        const moneyCostPerUnit = gameConfig.city_improvement_costs?.[buildingType] || 0;
        const resourceRequirements = gameConfig.unit_resource_requirements?.[buildingType] || {};

        // Get quantity from state, default to 1
        const quantity = quantities[buildingType] || 1;
        const totalMoneyCost = moneyCostPerUnit * quantity;
        
        // Calculate max purchasable quantity
        let maxAffordableByMoney = Infinity;
        if (moneyCostPerUnit > 0) {
            maxAffordableByMoney = Math.floor(nation.treasury / moneyCostPerUnit);
        } else if (moneyCostPerUnit === 0) { // If money cost is 0, money affordability is infinite
            maxAffordableByMoney = Infinity;
        }
        
        const maxBySlots = availableSlots; // Prop directly provides available slots
        
        let maxByLimit = Infinity;
        if (limit !== null && limit !== undefined) {
             maxByLimit = Math.max(0, limit - currentCount);
        }

        let maxByResources = Infinity; 
        if (Object.keys(resourceRequirements).length > 0) {
            maxByResources = Math.min(...Object.entries(resourceRequirements).map(([resource, required]) => {
                const available = myResources[resource] || 0;
                return required > 0 ? Math.floor(available / required) : Infinity; // Avoid division by zero
            }));
        }
        
        // Combine all limits, capping at a reasonable number for UI purposes (e.g., 50 or 100)
        // Also ensure it's at least 1 if building is possible, otherwise 0
        const rawMaxPurchase = Math.min(maxAffordableByMoney, maxBySlots, maxByLimit, maxByResources);
        const maxPurchase = Math.max(0, Math.min(rawMaxPurchase, 50)); // Cap at 50 for practical UI input

        // Determine if purchase is possible
        const canAffordMoney = nation.treasury >= totalMoneyCost;
        const hasEnoughResources = Object.entries(resourceRequirements).every(([resource, requiredPerUnit]) => {
            const available = myResources[resource] || 0;
            const totalRequired = requiredPerUnit * quantity;
            return available >= totalRequired;
        });
        const withinLimit = (limit === null || limit === undefined) || (currentCount + quantity) <= limit;
        const hasEnoughSlots = availableSlots >= quantity;

        const canPurchase = canAffordMoney && hasEnoughResources && withinLimit && hasEnoughSlots && !isProcessing && quantity > 0 && maxPurchase >= quantity;


        return (
            <Card className="bg-slate-700/50 border-slate-600">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <building.icon className="w-6 h-6 text-amber-400" />
                            <div>
                                <CardTitle className="text-white text-lg">{building.name}</CardTitle>
                                <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="secondary" className="text-xs">
                                        {currentCount} Owned
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                        Limit: {displayLimit}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-2xl font-bold text-green-400">
                                ${moneyCostPerUnit.toLocaleString()}
                            </div>
                            <div className="text-xs text-slate-400">per unit</div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-slate-400 text-sm">{building.description}</p>
                    
                    {Object.keys(resourceRequirements).length > 0 && (
                        <div>
                            <h4 className="text-white font-medium text-sm mb-2">Resource Requirements:</h4>
                            <div className="flex flex-wrap gap-1">
                                {Object.entries(resourceRequirements).map(([resource, requiredPerUnit]) => {
                                    const available = myResources[resource] || 0;
                                    const totalRequired = requiredPerUnit * quantity;
                                    const hasEnough = available >= totalRequired;
                                    const ResourceIcon = resourceIcons[resource]; // Get icon for resource
                                    
                                    return (
                                        <Badge 
                                            key={resource}
                                            className={`text-xs ${
                                                hasEnough 
                                                    ? 'bg-green-500/20 text-green-400 border-green-500/30' 
                                                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                                            } flex items-center gap-1`}
                                        >
                                            {ResourceIcon && <ResourceIcon className="w-3 h-3" />}
                                            {totalRequired} {resource.replace(/_/g, ' ')} (Have: {available.toLocaleString()})
                                        </Badge>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="flex items-center gap-2">
                        <div className="flex-1">
                            <Label htmlFor={`quantity-${buildingType}`} className="text-slate-300 text-sm">
                                Quantity
                            </Label>
                            <Input
                                id={`quantity-${buildingType}`}
                                type="number"
                                min="1"
                                // Ensure max is at least 1 if any can be built, otherwise 0.
                                // It should be the min of all max calculations including current available slots.
                                max={maxPurchase === 0 ? 1 : maxPurchase} // Allow min 1 for display if 0 buildable, to prevent empty input
                                value={quantity}
                                onChange={(e) => {
                                    const val = parseInt(e.target.value) || 1; // Default to 1 if empty or invalid
                                    setQuantities(prev => ({
                                        ...prev,
                                        [buildingType]: Math.max(1, Math.min(maxPurchase === 0 ? 1 : maxPurchase, val)) // Clamp between 1 and maxPurchase
                                    }));
                                }}
                                className="bg-slate-600 border-slate-500 text-white"
                            />
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setQuantities(prev => ({ ...prev, [buildingType]: Math.max(1, maxPurchase) }))} // Max button sets to at least 1
                            disabled={maxPurchase <= 1 || isProcessing} // Disable if max is 0 or 1, or processing
                            className="mt-6 border-slate-500 hover:bg-slate-600 text-slate-300"
                        >
                            Max
                        </Button>
                    </div>

                    <div className="bg-slate-600/50 rounded-lg p-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-400">Total Cost ({quantity} units):</span>
                            <span className={`font-bold ${canAffordMoney ? 'text-green-400' : 'text-red-400'}`}>
                                ${totalMoneyCost.toLocaleString()}
                            </span>
                        </div>
                        {(!canAffordMoney || !hasEnoughResources || !withinLimit || !hasEnoughSlots) && quantity > 0 && (
                            <div className="text-xs text-red-400 mt-2">
                                {!canAffordMoney && `Insufficient funds ($${totalMoneyCost.toLocaleString()} required). `}
                                {!hasEnoughResources && "Insufficient resources. "}
                                {!withinLimit && "Building limit reached. "}
                                {!hasEnoughSlots && "Not enough city slots. "}
                            </div>
                        )}
                    </div>

                    <Button
                        onClick={() => handlePurchase(buildingType, quantity)}
                        disabled={!canPurchase}
                        className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
                    >
                        {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                        Build {building.name} (x{quantity})
                    </Button>
                </CardContent>
            </Card>
        );
    };

    // Filter buildings that belong to this category (using the 'buildings' prop)
    // The `buildings` prop now directly contains the list of buildingType keys relevant for this category/list.
    // Ensure only valid building types are processed.
    const categoryBuildings = buildings.filter(buildingType => allBuildingTypes[buildingType]);

    if (categoryBuildings.length === 0) {
        return (
            <div className="text-center py-8">
                <p className="text-slate-400">No buildings available in this category.</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
                {categoryBuildings.map(buildingType => {
                    const building = allBuildingTypes[buildingType];
                    return building ? (
                        <BuildingCard
                            key={buildingType}
                            buildingType={buildingType}
                            building={building}
                        />
                    ) : null;
                })}
            </div>
        </div>
    );
}
