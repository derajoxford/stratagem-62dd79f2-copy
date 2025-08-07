
import React, { useState, useEffect, useCallback } from "react";
import { User, Nation, Military, Resource, City, GameConfig, GameState } from "@/api/entities";
import { Loader2, ShieldX, AlertTriangle } from "lucide-react";

import CreateNationModal from "../components/dashboard/CreateNationModal";
import NationOverview from "../components/dashboard/NationOverview";
import QuickActions from "../components/dashboard/QuickActions";
import ResourceStatus from "../components/dashboard/ResourceStatus";
import MilitaryStatus from "../components/dashboard/MilitaryStatus";
import MarketplacePreview from "../components/dashboard/MarketplacePreview";
import TurnTimer from "@/components/dashboard/TurnTimer"; // Updated import path

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [nation, setNation] = useState(null); // Renamed from myNation
  const [military, setMilitary] = useState(null); // Renamed from myMilitary
  const [resources, setResources] = useState(null); // Renamed from myResources
  const [gameState, setGameState] = useState(null);
  const [gameConfig, setGameConfig] = useState(null);
  const [cities, setCities] = useState([]);
  const [isLoading, setIsLoading] = useState(true); // Renamed from loading
  const [isBanned, setIsBanned] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false); // New state
  const [error, setError] = useState(null); // New state
  const [showCreateNationModal, setShowCreateNationModal] = useState(false); // New state

  const loadData = useCallback(async () => { // Renamed from loadDashboardData, wrapped in useCallback
    setIsLoading(true);
    setError(null); // Clear any previous errors
    let currentUser;
    try {
      currentUser = await User.me();
      setUser(currentUser);
    } catch (error) {
      // User is not logged in or session expired.
      setIsLoading(false);
      return;
    }

    if (currentUser.is_banned) {
      setIsBanned(true);
      setNation(null); // Ensure no stale data
      setIsLoading(false);
      return;
    }

    try {
      const nations = await Nation.filter({ created_by: currentUser.email, active: true });
      if (nations && nations.length > 0) {
        const foundNation = nations[0];
        setNation(foundNation);

        const [militaryData, resourceData, gameStateData, cityData, gameConfigData] = await Promise.all([
          Military.filter({ nation_id: foundNation.id }),
          Resource.filter({ nation_id: foundNation.id }),
          GameState.list(),
          City.filter({ nation_id: foundNation.id }),
          GameConfig.list()
        ]);

        setMilitary(militaryData[0]);
        setResources(resourceData[0]);
        setGameState(gameStateData[0]);
        setGameConfig(gameConfigData[0]);
        setCities(cityData);
        setShowCreateNationModal(false); // Hide creation modal if nation found
      } else {
        setNation(null);
        setMilitary(null);
        setResources(null);
        setCities([]);
        setShowCreateNationModal(true); // Show creation modal if no nation found
      }
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
      setError("There was a problem loading your nation's data. Please try refreshing.");
    } finally {
      setIsLoading(false);
    }
  }, []); // Empty dependency array means this function is created once

  useEffect(() => {
    loadData();
  }, [loadData]); // Dependency on loadData to prevent infinite loops and ensure latest loadData is used

  const handleDeleteNation = async () => {
    if (!nation || !military || !resources) {
      alert("Cannot delete nation: essential data is missing.");
      return;
    }

    if (window.confirm("Are you sure you want to delete your nation? This action is irreversible and will permanently erase all your progress, including cities, military, and resources. You will then be able to create a new nation.")) {
      setIsDeleting(true);
      setError(null);
      try {
        // Delete dependent records first to avoid integrity issues
        // It's crucial to delete cities first, as they often have foreign keys pointing to nation_id
        for (const city of cities) {
          await City.delete(city.id);
        }
        await Resource.delete(resources.id);
        await Military.delete(military.id);

        // Finally, delete the nation itself
        await Nation.delete(nation.id);

        // Reset state and reload to show the creation modal
        setNation(null);
        setMilitary(null);
        setResources(null);
        setCities([]);
        setShowCreateNationModal(true); // Explicitly show the create nation modal
        alert("Your nation has been successfully deleted.");

      } catch (e) {
        console.error("Failed to delete nation:", e);
        setError("An error occurred while deleting your nation. Please refresh and try again.");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  if (isLoading) {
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

  // If no nation exists or a nation was deleted, show the create nation modal
  if (!nation || showCreateNationModal) {
    return <CreateNationModal onNationCreated={loadData} />;
  }

  return (
    <div className="p-4 md:p-8 space-y-8">
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 p-4 rounded-lg flex items-center gap-3">
          <AlertTriangle className="w-5 h-5" />
          <p>{error}</p>
        </div>
      )}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white">
            Welcome, Commander {nation.leader_name}
          </h1>
          <p className="text-lg text-slate-400">
            Your nation, {nation.name}, awaits your command.
          </p>
        </div>
        <div className="w-full md:w-auto">
          {gameState && gameConfig && (
            <TurnTimer gameState={gameState} gameConfig={gameConfig} onReload={loadData} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-8">
          <NationOverview nation={nation} onDeleteNation={handleDeleteNation} isDeleting={isDeleting} />
          <QuickActions nation={nation} cities={cities} onUpdate={loadData} gameConfig={gameConfig} />
          <MilitaryStatus military={military} />
        </div>
        <div className="space-y-8">
          <ResourceStatus resources={resources} />
          <MarketplacePreview />
        </div>
      </div>
    </div>
  );
}
