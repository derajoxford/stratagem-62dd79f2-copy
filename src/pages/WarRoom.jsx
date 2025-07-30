import React, { useState, useEffect } from "react";
import { User, Nation, War, Military, GameConfig } from "@/api/entities";
import { Swords, Target, Hourglass, ShieldCheck, Globe } from "lucide-react";
import ActiveConflict from "../components/war/ActiveConflict";
import PeacetimeView from "../components/war/PeacetimeView";

export default function WarRoomPage() {
    const [user, setUser] = useState(null);
    const [myNation, setMyNation] = useState(null);
    const [myMilitary, setMyMilitary] = useState(null);
    const [myWar, setMyWar] = useState(null);
    const [allNations, setAllNations] = useState([]);
    const [gameConfig, setGameConfig] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadWarRoomData();
    }, []);

    const loadWarRoomData = async () => {
        setIsLoading(true);
        setError(null);
        
        try {
            console.log("Loading War Room data...");
            
            const currentUser = await User.me();
            console.log("Current user:", currentUser);
            setUser(currentUser);

            const [configData, nationsData, warsData] = await Promise.all([
                GameConfig.list(),
                Nation.list(),
                War.filter({ status: "active" })
            ]);
            
            console.log("Game config:", configData);
            console.log("All nations data:", nationsData);
            console.log("Active wars:", warsData);
            
            setGameConfig(configData[0] || null);
            setAllNations(nationsData);

            // Try multiple ways to find the user's nation
            let nation = null;
            
            // Method 1: Filter by created_by email
            const nationsByEmail = await Nation.filter({ created_by: currentUser.email });
            console.log("Nations by email filter:", nationsByEmail);
            
            if (nationsByEmail.length > 0) {
                nation = nationsByEmail[0];
                console.log("Found nation by email filter:", nation);
            } else {
                // Method 2: Search through all nations for matching email
                nation = nationsData.find(n => n.created_by === currentUser.email);
                console.log("Found nation by manual search:", nation);
            }
            
            if (!nation) {
                console.log("No nation found. User email:", currentUser.email);
                console.log("Available nations:", nationsData.map(n => ({ name: n.name, created_by: n.created_by })));
                setMyNation(null);
                setIsLoading(false);
                return;
            }
            
            console.log("Final nation found:", nation);
            setMyNation(nation);
            
            // Get military data
            const militaryData = await Military.filter({ nation_id: nation.id });
            console.log("Military data:", militaryData);
            setMyMilitary(militaryData[0] || null);

            // Check if nation is in any active war
            const war = warsData.find(w => 
                w.attacker_nation_id === nation.id || w.defender_nation_id === nation.id
            );
            console.log("Active war for nation:", war);
            setMyWar(war || null);
            
        } catch (error) {
            console.error("Error loading War Room data:", error);
            setError(`Failed to load War Room: ${error.message}`);
        }
        setIsLoading(false);
    };

    if (isLoading) {
        return (
            <div className="p-8 text-center">
                <Hourglass className="animate-spin w-12 h-12 mx-auto text-amber-400 mb-4" />
                <p className="text-slate-400">Loading War Room...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-8 text-center">
                <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-6 max-w-md mx-auto">
                    <Target className="w-12 h-12 mx-auto text-red-400 mb-4" />
                    <h2 className="text-xl font-bold text-red-400 mb-2">War Room Error</h2>
                    <p className="text-slate-300">{error}</p>
                    <button 
                        onClick={loadWarRoomData}
                        className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }
    
    if (!myNation) {
        return (
            <div className="p-8">
                <div className="max-w-4xl mx-auto text-center">
                    <Swords className="w-16 h-16 text-red-400 mx-auto mb-4" />
                    <h1 className="text-3xl font-bold text-white mb-4">No Nation Found</h1>
                    <p className="text-slate-400 mb-6">
                        You need to create a nation before you can access the War Room.
                    </p>
                    <p className="text-slate-500 text-sm mb-4">
                        Go to the Dashboard to create your nation first.
                    </p>
                    <div className="bg-slate-700 rounded-lg p-4 text-left max-w-md mx-auto">
                        <h3 className="text-white font-medium mb-2">Debug Info:</h3>
                        <p className="text-slate-400 text-sm">User Email: {user?.email}</p>
                        <p className="text-slate-400 text-sm">Total Nations: {allNations.length}</p>
                        <button 
                            onClick={loadWarRoomData}
                            className="mt-2 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                        >
                            Refresh
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8 text-center">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <Swords className="w-16 h-16 text-red-500" />
                        <div>
                            <h1 className="text-4xl font-bold text-white">War Room</h1>
                            <p className="text-amber-400">{myNation.name} Command Center</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center justify-center gap-6 mb-6">
                        <div className="flex items-center gap-2">
                            <Globe className="w-5 h-5 text-blue-400" />
                            <span className="text-slate-300">Nations: {allNations.length}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Target className="w-5 h-5 text-red-400" />
                            <span className="text-slate-300">Action Points: {myNation.action_points || 0}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-green-400" />
                            <span className="text-slate-300">
                                Status: {myWar ? "At War" : "Peaceful"}
                            </span>
                        </div>
                    </div>
                    
                    <p className="text-xl text-slate-400">
                        {myWar ? 
                            "Command your forces and lead your nation to victory!" : 
                            "Monitor global tensions and plan your military strategy."
                        }
                    </p>
                </div>
                
                {myWar ? (
                    <ActiveConflict 
                        war={myWar}
                        myNation={myNation}
                        myMilitary={myMilitary}
                        allNations={allNations}
                        gameConfig={gameConfig}
                        onUpdate={loadWarRoomData}
                    />
                ) : (
                    <PeacetimeView
                        myNation={myNation}
                        myMilitary={myMilitary}
                        allNations={allNations}
                        gameConfig={gameConfig}
                        onUpdate={loadWarRoomData}
                    />
                )}
            </div>
        </div>
    );
}