import React, { useState, useEffect } from "react";
import { Nation, Resource, User, City, GameConfig } from "@/api/entities";
import { Coins, Loader2, Store, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import NationalEconomyStats from "../components/economy/NationalEconomyStats";
import ResourceProduction from "../components/economy/ResourceProduction";
import CityEconomicReport from "../components/economy/CityEconomicReport";

const buildingToResourceMap = {
    uranium_mines: 'uranium', coal_mines: 'coal', iron_mines: 'iron',
    steel_mills: 'steel', aluminum_smelters: 'aluminum', bauxite_mines: 'bauxite',
    oil_wells: 'oil', farms: 'food', copper_mines: 'copper', gold_mines: 'gold',
    diamond_mines: 'diamonds', forestry: 'wood'
};

export default function EconomyPage() {
    const [nation, setNation] = useState(null);
    const [resources, setResources] = useState(null);
    const [cities, setCities] = useState([]);
    const [gameConfig, setGameConfig] = useState(null);
    const [resourceProduction, setResourceProduction] = useState({});
    const [totalIncome, setTotalIncome] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadEconomyData();
    }, []);

    const loadEconomyData = async () => {
        setIsLoading(true);
        try {
            const currentUser = await User.me();
            const nations = await Nation.filter({ created_by: currentUser.email });

            if (nations.length > 0) {
                const userNation = nations[0];
                setNation(userNation);

                const [resourceData, cityData, configData] = await Promise.all([
                    Resource.filter({ nation_id: userNation.id }),
                    City.filter({ nation_id: userNation.id }),
                    GameConfig.list()
                ]);
                
                const currentResources = resourceData[0] || {};
                const currentCities = cityData || [];
                const currentConfig = configData[0] || {};

                setResources(currentResources);
                setCities(currentCities);
                setGameConfig(currentConfig);

                calculateTotals(currentCities, currentConfig);
            }
        } catch (error) {
            console.error("Error loading economy data:", error);
        }
        setIsLoading(false);
    };

    const calculateTotals = (currentCities, currentConfig) => {
        // Calculate Total Income
        const income = currentCities.reduce((sum, city) => sum + (city.income_per_turn || 0), 0);
        setTotalIncome(income);

        // Calculate Resource Production
        const production = {};
        const productionRates = currentConfig.resource_production_rates || {};
        
        currentCities.forEach(city => {
            const cityInfra = city.infrastructure || {};
            for (const [building, count] of Object.entries(cityInfra)) {
                const resourceProduced = buildingToResourceMap[building];
                if (resourceProduced) {
                    const rate = productionRates[building] || 0;
                    production[resourceProduced] = (production[resourceProduced] || 0) + (count * rate);
                }
            }
        });
        setResourceProduction(production);
    };

    if (isLoading) {
        return (
            <div className="p-8 flex justify-center items-center h-full">
                <Loader2 className="w-12 h-12 text-amber-400 animate-spin" />
            </div>
        );
    }

    if (!nation) {
        return (
            <div className="p-8">
                <div className="max-w-4xl mx-auto text-center">
                    <Coins className="w-16 h-16 text-amber-400 mx-auto mb-4" />
                    <h1 className="text-3xl font-bold text-white mb-4">No Nation Found</h1>
                    <p className="text-slate-400">Please create a nation first to access economic features.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">Economy & Trade</h1>
                    <p className="text-xl text-slate-400">Manage your nation's economic engine and production.</p>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-3 space-y-6">
                         <NationalEconomyStats nation={nation} totalIncome={totalIncome} cities={cities} />
                    </div>
                    <div className="lg:col-span-3 space-y-6">
                        <ResourceProduction currentStockpile={resources} productionPerTurn={resourceProduction} />
                    </div>
                    <div className="lg:col-span-3 space-y-6">
                         <CityEconomicReport cities={cities} />
                    </div>
                    <div className="lg:col-span-3 space-y-6">
                        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="text-white flex items-center gap-2">
                                  <Store className="w-5 h-5 text-purple-400" />
                                  Global Marketplace
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <p className="text-slate-400 text-sm">
                                  Trade resources with other nations on the global marketplace. Buy what you need, sell your surplus.
                                </p>
                                <Link to={createPageUrl("Marketplace")}>
                                  <Button className="w-full bg-purple-600 hover:bg-purple-700">
                                    <Store className="w-4 h-4 mr-2" />
                                    Visit Marketplace
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                  </Button>
                                </Link>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}