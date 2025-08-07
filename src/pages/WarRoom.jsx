
import React, { useState, useEffect } from "react";
import { User, Nation, War, Military, GameConfig, Resource, CeasefireProposal } from "@/api/entities";
import { Swords, Target, Hourglass, ShieldCheck, Globe, History, RadioTower } from "lucide-react";
import { Button } from "@/components/ui/button";

import WarSelector from "../components/war/WarSelector";
import ActiveConflict from "../components/war/ActiveConflict";
import PeacetimeView from "../components/war/PeacetimeView";
import WarConclusionReport from "../components/war/WarConclusionReport";
import WarArchives from "../components/war/WarArchives";

export default function WarRoomPage() {
    const [user, setUser] = useState(null);
    const [myNation, setMyNation] = useState(null);
    const [myMilitary, setMyMilitary] = useState(null);
    const [selectedWar, setSelectedWar] = useState(null);
    const [allActiveWars, setAllActiveWars] = useState([]);
    const [allConcludedWars, setAllConcludedWars] = useState([]);
    const [allNations, setAllNations] = useState([]);
    const [allMilitaries, setAllMilitaries] = useState([]);
    const [allResources, setAllResources] = useState([]);
    const [gameConfig, setGameConfig] = useState(null);
    const [ceasefireProposals, setCeasefireProposals] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [warToShowInReport, setWarToShowInReport] = useState(null);
    const [view, setView] = useState('live');

    useEffect(() => {
        loadWarRoomData();
    }, []);

    const loadWarRoomData = async () => {
        setIsLoading(true);
        setError(null);
        
        try {
            const currentUser = await User.me();
            setUser(currentUser);

            const [myNationData, configData, allNationsData] = await Promise.all([
                Nation.filter({ created_by: currentUser.email, active: true }),
                GameConfig.list(),
                Nation.list(),
            ]);

            setGameConfig(configData[0] || null);
            setAllNations(allNationsData);

            if (!myNationData || myNationData.length === 0) {
                setMyNation(null);
                setIsLoading(false);
                return;
            }
            
            const nation = myNationData[0];
            setMyNation(nation);
            
            const warsAsAttacker = await War.filter({ attacker_nation_id: nation.id });
            const warsAsDefender = await War.filter({ defender_nation_id: nation.id });
            
            const allMyWars = [...warsAsAttacker, ...warsAsDefender].filter((war, index, self) => 
                index === self.findIndex(w => w.id === war.id)
            );
            
            const activeWars = allMyWars.filter(w => w.status === 'active');
            const concludedWars = allMyWars
                .filter(w => w.status !== 'active')
                .sort((a, b) => new Date(b.updated_date) - new Date(a.updated_date));

            setAllActiveWars(activeWars);
            setAllConcludedWars(concludedWars);

            // Load ceasefire proposals
            const proposalsAsRecipient = await CeasefireProposal.filter({ 
                recipient_nation_id: nation.id, 
                status: 'pending' 
            });
            const proposalsAsProposer = await CeasefireProposal.filter({ 
                proposer_nation_id: nation.id, 
                status: 'pending' 
            });
            setCeasefireProposals([...proposalsAsRecipient, ...proposalsAsProposer]);

            // If a war just ended, show its report automatically.
            // A war is "just ended" if it's the most recent concluded war and was updated in the last 5 minutes.
            if (concludedWars.length > 0 && !sessionStorage.getItem(`war_report_seen_${concludedWars[0].id}`)) {
                const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
                if (new Date(concludedWars[0].updated_date) > fiveMinutesAgo) {
                    setWarToShowInReport(concludedWars[0]);
                    sessionStorage.setItem(`war_report_seen_${concludedWars[0].id}`, 'true');
                }
            }
            
            if (activeWars.length > 0) {
                const currentSelectedWarId = selectedWar?.id;
                const newSelectedWar = activeWars.find(w => w.id === currentSelectedWarId) || activeWars[0];
                setSelectedWar(newSelectedWar);
            }

            const nationIdsInvolved = new Set(allMyWars.flatMap(war => [war.attacker_nation_id, war.defender_nation_id]));
            nationIdsInvolved.add(nation.id);
            
            const nationsToFetch = Array.from(nationIdsInvolved);

            let militaryData = [];
            let resourceData = [];
            if (nationsToFetch.length > 0) {
                 const militaryPromises = nationsToFetch.map(nationId => Military.filter({ nation_id: nationId }));
                const resourcePromises = nationsToFetch.map(nationId => Resource.filter({ nation_id: nationId }));
                const [militaryResults, resourceResults] = await Promise.all([
                    Promise.all(militaryPromises),
                    Promise.all(resourcePromises)
                ]);
                militaryData = militaryResults.flat();
                resourceData = resourceResults.flat();
            }
            
            setAllMilitaries(militaryData);
            setAllResources(resourceData);
            
            const military = militaryData.find(m => m.nation_id === nation.id);
            setMyMilitary(military || null);
            
        } catch (error) {
            console.error("Error loading War Room data:", error);
            setError(`Failed to load War Room: ${error.message}`);
        }
        setIsLoading(false);
    };

    const handleReturnFromReport = () => {
        setWarToShowInReport(null);
        // No need to change view, stay in whichever view ('live' or 'archives') the user was in.
    };
    
    const renderContent = () => {
        if (view === 'live') {
            return allActiveWars.length > 0 ? (
                <div className="space-y-6">
                    <WarSelector 
                        wars={allActiveWars}
                        selectedWar={selectedWar}
                        onSelectWar={setSelectedWar}
                        myNation={myNation}
                        allNations={allNations}
                    />
                    
                    {selectedWar && (
                        <ActiveConflict 
                            war={selectedWar}
                            myNation={myNation}
                            myMilitary={myMilitary}
                            allNations={allNations}
                            allMilitaries={allMilitaries}
                            allResources={allResources}
                            gameConfig={gameConfig}
                            ceasefireProposals={ceasefireProposals} // Pass ceasefire proposals
                            onUpdate={loadWarRoomData}
                        />
                    )}
                </div>
            ) : (
                <PeacetimeView
                    myNation={myNation}
                    myMilitary={myMilitary}
                    allNations={allNations}
                    allMilitaries={allMilitaries}
                    gameConfig={gameConfig}
                    onUpdate={loadWarRoomData}
                />
            );
        }

        if (view === 'archives') {
            return (
                <WarArchives 
                    wars={allConcludedWars}
                    myNation={myNation}
                    allNations={allNations}
                    onViewReport={setWarToShowInReport}
                />
            );
        }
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
                    <p className="text-slate-400">You need to create a nation before you can access the War Room.</p>
                </div>
            </div>
        );
    }

    if (warToShowInReport) {
        return (
            <WarConclusionReport
                war={warToShowInReport}
                onReturn={handleReturnFromReport}
            />
        );
    }

    return (
        <div className="p-6 md:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <Swords className="w-16 h-16 text-red-500" />
                        <div>
                            <h1 className="text-4xl font-bold text-white">War Room</h1>
                            <p className="text-amber-400">{myNation.name} Command Center</p>
                        </div>
                    </div>
                </div>

                <div className="flex justify-center gap-2 mb-8">
                    <Button 
                        variant={view === 'live' ? 'default' : 'outline'}
                        onClick={() => setView('live')}
                        className={view === 'live' ? 'bg-red-600 hover:bg-red-700' : 'border-slate-600'}
                    >
                        <RadioTower className="w-4 h-4 mr-2" />
                        Live Operations
                    </Button>
                    <Button 
                        variant={view === 'archives' ? 'default' : 'outline'}
                        onClick={() => setView('archives')}
                        className={view === 'archives' ? 'bg-blue-600 hover:bg-blue-700' : 'border-slate-600'}
                    >
                        <History className="w-4 h-4 mr-2" />
                        War Archives
                    </Button>
                </div>
                
                {renderContent()}
            </div>
        </div>
    );
}
