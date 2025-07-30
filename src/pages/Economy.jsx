import React, { useState, useEffect } from "react";
import { Nation, Resource, User, City } from "@/api/entities";
import { Coins } from "lucide-react";

import EconomyStats from "../components/economy/EconomyStats";
import Marketplace from "../components/economy/Marketplace";

export default function EconomyPage() {
  const [myNation, setMyNation] = useState(null);
  const [resources, setResources] = useState(null);
  const [cities, setCities] = useState([]);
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
        setMyNation(userNation);

        const [resourceData, cityData] = await Promise.all([
          Resource.filter({ nation_id: userNation.id }),
          City.filter({ nation_id: userNation.id })
        ]);
        
        setResources(resourceData[0]);
        setCities(cityData);
      }
    } catch (error) {
      console.error("Error loading economy data:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-700 rounded w-64"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-64 bg-slate-700 rounded"></div>
              <div className="h-64 bg-slate-700 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!myNation) {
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
          <p className="text-xl text-slate-400">Review your nation's economic stats and engage in global trade.</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
             <EconomyStats nation={myNation} cities={cities} />
          </div>
          
          <div className="lg:col-span-2 space-y-6">
            <Marketplace nation={myNation} />
          </div>
        </div>
      </div>
    </div>
  );
}