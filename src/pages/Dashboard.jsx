
import React, { useState, useEffect } from "react";
import { User, Nation, Military, Resource, GameState, City } from "@/api/entities";
import { Loader2, ShieldX } from "lucide-react";
import CreateNationModal from "../components/dashboard/CreateNationModal";
import NationOverview from "../components/dashboard/NationOverview";
import QuickActions from "../components/dashboard/QuickActions";
import ResourceStatus from "../components/dashboard/ResourceStatus";
import MilitaryStatus from "../components/dashboard/MilitaryStatus";
import Marketplace from "../components/economy/Marketplace";
import TurnTimer from "../components/dashboard/TurnTimer";

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [myNation, setMyNation] = useState(null);
  const [myMilitary, setMyMilitary] = useState(null);
  const [myResources, setMyResources] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBanned, setIsBanned] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    let currentUser;
    try {
      currentUser = await User.me();
      setUser(currentUser);
    } catch (error) {
      // User is not logged in.
      setLoading(false);
      return;
    }

    if (currentUser.is_banned) {
      setIsBanned(true);
      setMyNation(null);
      setLoading(false);
      return;
    }

    try {
      const nations = await Nation.filter({ created_by: currentUser.email, active: true });
      if (nations && nations.length > 0) {
        const nation = nations[0];
        setMyNation(nation);

        const [militaryData, resourceData, gameStateData, cityData] = await Promise.all([
          Military.filter({ nation_id: nation.id }),
          Resource.filter({ nation_id: nation.id }),
          GameState.list(),
          City.filter({ nation_id: nation.id })
        ]);

        setMyMilitary(militaryData[0]);
        setMyResources(resourceData[0]);
        setGameState(gameStateData[0]);
        setCities(cityData);
      } else {
        setMyNation(null);
      }
    } catch (error) {
      console.error("Error loading nation data:", error);
      setMyNation(null); // Ensure no stale data
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-16 h-16 animate-spin text-amber-400" />
      </div>
    );
  }

  if (isBanned) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="w-full max-w-md text-center bg-slate-800 p-8 rounded-lg shadow-lg border border-red-500/50">
          <ShieldX className="w-20 h-20 text-red-500 mx-auto mb-6" />
          <h1 className="text-3xl font-bold text-red-400 mb-4">Access Denied</h1>
          <p className="text-slate-300 mb-2">Your account has been banned from participating in the game due to rule violations.</p>
          <p className="text-slate-400 text-sm">If you believe this is a mistake, please contact a game administrator.</p>
        </div>
      </div>
    );
  }
  
  if (!myNation) {
    return <CreateNationModal onNationCreated={loadDashboardData} />;
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white">{myNation.name}</h1>
            <p className="text-lg text-slate-400">Led by {myNation.leader_name}</p>
          </div>
          <div className="w-full md:w-auto">
            <TurnTimer />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <QuickActions nation={myNation} military={myMilitary} cities={cities} onUpdate={loadDashboardData}/>
            <ResourceStatus resources={myResources} />
          </div>
          <div className="space-y-8">
            <NationOverview nation={myNation} />
            <MilitaryStatus military={myMilitary} />
            <Marketplace />
          </div>
        </div>
      </div>
    </div>
  );
}
