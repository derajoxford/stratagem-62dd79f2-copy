
import React, { useState, useEffect } from 'react';
import { Nation, User, MarketListing, Resource, BuyOrder, GameConfig, MarketSnapshot } from "@/api/entities";
import { Loader2, Store, AlertTriangle, ShieldBan, DollarSign } from 'lucide-react';
import MarketListings from '../components/marketplace/MarketListings';
import CreateListing from '../components/marketplace/CreateListing';
import BuyOrders from '../components/marketplace/BuyOrders';
import CreateBuyOrder from '../components/marketplace/CreateBuyOrder';
import MyTransactions from '../components/marketplace/MyTransactions';
import MarketTicker from '../components/marketplace/MarketTicker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MarketTrendChart from "../components/marketplace/MarketTrendChart";

export default function MarketplacePage() {
    const [myNation, setMyNation] = useState(null);
    const [resources, setResources] = useState(null);
    const [listings, setListings] = useState([]);
    const [buyOrders, setBuyOrders] = useState([]);
    const [allNations, setAllNations] = useState([]);
    const [gameConfig, setGameConfig] = useState(null);
    const [marketHistory, setMarketHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("listings");

    const loadData = async () => {
        setIsLoading(true);
        try {
            const currentUser = await User.me();
            
            // First, explicitly fetch the user's nation
            const userNations = await Nation.filter({ created_by: currentUser.email, active: true });
            
            if (!userNations || userNations.length === 0) {
                setMyNation(null);
                setIsLoading(false);
                return;
            }
            
            const userNation = userNations[0];
            setMyNation(userNation);

            // Now fetch all other data in parallel
            const [allNationsData, listingsData, resourcesData, buyOrdersData, configData, historyData] = await Promise.all([
                Nation.list(),
                MarketListing.filter({ status: 'active' }, '-created_date'),
                Resource.filter({ nation_id: userNation.id }),
                BuyOrder.filter({ status: 'active' }, '-created_date'),
                GameConfig.list(),
                MarketSnapshot.list('-turn_number', 50)
            ]);

            setAllNations(allNationsData);
            setResources(resourcesData[0] || null);
            setListings(listingsData);
            setBuyOrders(buyOrdersData);
            setGameConfig(configData[0]);
            setMarketHistory(historyData);

        } catch (error) {
            console.error("Error loading market data:", error);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    const calculateMarketStats = () => {
        const averagePrices = {};
        const resourceCounts = {};
        let totalMarketValue = 0;

        listings.forEach(listing => {
            const resource = listing.resource_type;
            
            if (!averagePrices[resource]) {
                averagePrices[resource] = 0;
                resourceCounts[resource] = 0;
            }
            
            averagePrices[resource] += listing.price_per_unit;
            resourceCounts[resource] += 1;
            totalMarketValue += listing.total_value;
        });

        Object.keys(averagePrices).forEach(resource => {
            averagePrices[resource] = averagePrices[resource] / resourceCounts[resource];
        });

        return {
            averagePrices,
            totalMarketValue,
            totalListings: listings.length
        };
    };

    const marketStats = calculateMarketStats();

    if (isLoading) {
        return (
            <div className="p-8 flex justify-center items-center h-full">
                <Loader2 className="w-12 h-12 text-amber-400 animate-spin" />
            </div>
        );
    }
    
    if (!myNation) {
        return (
            <div className="p-8 text-center">
                 <h2 className="text-2xl font-bold text-white mb-2">Create Your Nation First</h2>
                 <p className="text-slate-400">You need a nation to access the Global Marketplace.</p>
            </div>
        );
    }

    const BlockadeBanner = () => (
        <Card className="mb-6 bg-red-900/50 border-red-500/50">
            <CardContent className="p-4 flex items-center gap-4">
                <ShieldBan className="w-10 h-10 text-red-300 flex-shrink-0" />
                <div>
                    <h3 className="text-xl font-bold text-red-300">Naval Blockade Active</h3>
                    <p className="text-red-200">Your nation is under a naval blockade. All trading activities on the Global Marketplace are suspended until the blockade is lifted.</p>
                </div>
            </CardContent>
        </Card>
    );

    return (
        <div className="p-6 space-y-8 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                <div>
                    <h1 className="text-4xl font-bold text-white mb-2">Global Marketplace</h1>
                    <p className="text-xl text-slate-400">Trade resources with other nations across the world</p>
                </div>
                {myNation && (
                    <div className="flex items-center gap-3 bg-slate-800/50 px-4 py-2 rounded-lg">
                        <DollarSign className="w-5 h-5 text-amber-400" />
                        <span className="text-white font-medium">
                            Treasury: ${myNation.treasury?.toLocaleString() || 0}
                        </span>
                    </div>
                )}
            </div>

            {myNation.is_blockaded && <BlockadeBanner />}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <MarketTrendChart marketHistory={marketHistory} />
                <div className="space-y-4">
                    <MarketTicker 
                        averagePrices={marketStats.averagePrices}
                        totalMarketValue={marketStats.totalMarketValue}
                        totalListings={marketStats.totalListings}
                        marketHistory={marketHistory}
                        tickerSpeed={gameConfig?.market_ticker_speed_seconds || 30}
                    />
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 mb-6">
                    <TabsTrigger value="listings">Sell Orders</TabsTrigger>
                    <TabsTrigger value="buy-orders">Buy Orders</TabsTrigger>
                    <TabsTrigger value="my-transactions">My Transactions</TabsTrigger>
                    <TabsTrigger value="create-listing" disabled={myNation.is_blockaded}>Create Sell Order</TabsTrigger>
                    <TabsTrigger value="create-buy-order" disabled={myNation.is_blockaded}>Create Buy Order</TabsTrigger>
                </TabsList>
                
                <TabsContent value="listings">
                    <MarketListings 
                        listings={listings} 
                        myNation={myNation} 
                        allNations={allNations} 
                        onUpdate={loadData}
                        isBlockaded={myNation.is_blockaded}
                    />
                </TabsContent>
                <TabsContent value="buy-orders">
                    <BuyOrders 
                        buyOrders={buyOrders} 
                        myNation={myNation} 
                        allNations={allNations} 
                        onUpdate={loadData}
                        resources={resources}
                        isBlockaded={myNation.is_blockaded}
                    />
                </TabsContent>
                <TabsContent value="my-transactions">
                    <MyTransactions 
                        nation={myNation}
                        listings={listings.filter(l => l.seller_nation_id === myNation.id)}
                        buyOrders={buyOrders.filter(o => o.buyer_nation_id === myNation.id)}
                        onUpdate={loadData}
                    />
                </TabsContent>
                <TabsContent value="create-listing">
                    <CreateListing nation={myNation} resources={resources} onUpdate={loadData} />
                </TabsContent>
                <TabsContent value="create-buy-order">
                    <CreateBuyOrder myNation={myNation} onUpdate={loadData} />
                </TabsContent>
            </Tabs>
        </div>
    );
}
