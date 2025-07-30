
import React, { useState, useEffect } from "react";
import { 
  MarketListing, 
  BuyOrder, 
  Nation, 
  Resource, 
  User 
} from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { 
  Store, 
  TrendingUp, 
  ShoppingCart, 
  DollarSign,
  Package,
  Users,
  Search,
  Filter,
  ArrowUpDown
} from "lucide-react";

import MarketListings from "../components/marketplace/MarketListings";
import CreateListing from "../components/marketplace/CreateListing";
import BuyOrders from "../components/marketplace/BuyOrders";
import CreateBuyOrder from "../components/marketplace/CreateBuyOrder";
import MyTransactions from "../components/marketplace/MyTransactions";

export default function MarketplacePage() {
  const [nation, setNation] = useState(null);
  const [resources, setResources] = useState(null);
  const [listings, setListings] = useState([]);
  const [buyOrders, setBuyOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // New filtering and sorting state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedResource, setSelectedResource] = useState("all");
  const [sortBy, setSortBy] = useState("price_asc");
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });

  useEffect(() => {
    loadMarketplaceData();
  }, []);

  const loadMarketplaceData = async () => {
    try {
      const user = await User.me();
      const nations = await Nation.filter({ created_by: user.email });
      
      if (nations.length > 0) {
        const userNation = nations[0];
        setNation(userNation);

        const [resourceData, listingData, orderData] = await Promise.all([
          Resource.filter({ nation_id: userNation.id }),
          MarketListing.list("-created_date", 100),
          BuyOrder.list("-created_date", 100)
        ]);
        
        setResources(resourceData[0] || null);
        setListings(listingData);
        setBuyOrders(orderData);
      }
    } catch (error) {
      console.error("Error loading marketplace data:", error);
    }
    setIsLoading(false);
  };

  // Filter and sort listings
  const getFilteredAndSortedListings = () => {
    let filtered = listings.filter(l => l.status === 'active');
    
    // Users should be able to see their own listings in the market, so no filter out own listings
    
    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(l => 
        l.resource_type.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Resource filter
    if (selectedResource !== "all") {
      filtered = filtered.filter(l => l.resource_type === selectedResource);
    }
    
    // Price range filter
    if (priceRange.min) {
      filtered = filtered.filter(l => l.price_per_unit >= parseFloat(priceRange.min));
    }
    if (priceRange.max) {
      filtered = filtered.filter(l => l.price_per_unit <= parseFloat(priceRange.max));
    }
    
    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "price_asc":
          return a.price_per_unit - b.price_per_unit;
        case "price_desc":
          return b.price_per_unit - a.price_per_unit;
        case "quantity_asc":
          return a.quantity - b.quantity;
        case "quantity_desc":
          return b.quantity - a.quantity;
        case "total_asc":
          return a.total_value - b.total_value;
        case "total_desc":
          return b.total_value - a.total_value;
        case "resource":
          return a.resource_type.localeCompare(b.resource_type);
        case "newest":
          return new Date(b.created_date) - new Date(a.created_date);
        case "oldest":
          return new Date(a.created_date) - new Date(b.created_date);
        default:
          return 0;
      }
    });
    
    return filtered;
  };

  const getFilteredAndSortedBuyOrders = () => {
    let filtered = buyOrders.filter(o => o.status === 'active');
    
    // Users should be able to see their own buy orders in the market, so no filter out own buy orders
    
    if (searchTerm) {
      filtered = filtered.filter(o => 
        o.resource_type.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (selectedResource !== "all") {
      filtered = filtered.filter(o => o.resource_type === selectedResource);
    }
    
    return filtered;
  };

  const resourceTypes = [
    "oil", "iron", "steel", "aluminum", "coal", "uranium", 
    "food", "gold", "bauxite", "copper", "diamonds", "wood"
  ];

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-700 rounded w-64"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-64 bg-slate-700 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!nation) {
    return (
      <div className="p-8">
        <div className="max-w-4xl mx-auto text-center">
          <Store className="w-16 h-16 text-amber-400 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-4">No Nation Found</h1>
          <p className="text-slate-400">Please create a nation first to access the marketplace.</p>
        </div>
      </div>
    );
  }

  const activeListings = listings.filter(l => l.status === 'active');
  const activeBuyOrders = buyOrders.filter(o => o.status === 'active');
  const myListings = activeListings.filter(l => l.seller_nation_id === nation.id);
  const myBuyOrders = activeBuyOrders.filter(o => o.buyer_nation_id === nation.id);

  const filteredListings = getFilteredAndSortedListings();
  const filteredBuyOrders = getFilteredAndSortedBuyOrders();

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
              Global Marketplace
            </h1>
            <p className="text-slate-400 text-lg">
              Trade resources with other nations worldwide
            </p>
          </div>
          <div className="flex gap-3">
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
              <Package className="w-4 h-4 mr-1" />
              {activeListings.length} Active Listings
            </Badge>
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
              <ShoppingCart className="w-4 h-4 mr-1" />
              {activeBuyOrders.length} Buy Orders
            </Badge>
          </div>
        </div>

        {/* Market Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">My Listings</CardTitle>
                <Store className="w-5 h-5 text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {myListings.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Active sales
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">My Buy Orders</CardTitle>
                <ShoppingCart className="w-5 h-5 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {myBuyOrders.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Active purchases
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Market Activity</CardTitle>
                <TrendingUp className="w-5 h-5 text-amber-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {activeListings.length + activeBuyOrders.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Total active orders
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-300 text-sm font-medium">Treasury</CardTitle>
                <DollarSign className="w-5 h-5 text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                ${nation.treasury.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Available funds
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Marketplace Tabs */}
        <Tabs defaultValue="browse" className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-slate-800/50">
            <TabsTrigger value="browse" className="data-[state=active]:bg-slate-700">
              Browse Market ({filteredListings.length})
            </TabsTrigger>
            <TabsTrigger value="sell" className="data-[state=active]:bg-slate-700">
              Sell Resources
            </TabsTrigger>
            <TabsTrigger value="buy" className="data-[state=active]:bg-slate-700">
              Buy Orders ({filteredBuyOrders.length})
            </TabsTrigger>
            <TabsTrigger value="create-order" className="data-[state=active]:bg-slate-700">
              Create Buy Order
            </TabsTrigger>
            <TabsTrigger value="my-trades" className="data-[state=active]:bg-slate-700">
              My Trades
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="browse" className="mt-6">
            {/* Advanced Filters */}
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm mb-6">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  Market Filters & Search
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm">Search Resources</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="Search by resource type..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm">Resource Type</label>
                    <Select value={selectedResource} onValueChange={setSelectedResource}>
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                        <SelectValue placeholder="All Resources" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        <SelectItem value="all" className="text-white">All Resources</SelectItem>
                        {resourceTypes.map(type => (
                          <SelectItem key={type} value={type} className="text-white capitalize">
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm">Sort By</label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        <SelectItem value="price_asc" className="text-white">Price: Low to High</SelectItem>
                        <SelectItem value="price_desc" className="text-white">Price: High to Low</SelectItem>
                        <SelectItem value="quantity_asc" className="text-white">Quantity: Low to High</SelectItem>
                        <SelectItem value="quantity_desc" className="text-white">Quantity: High to Low</SelectItem>
                        <SelectItem value="total_asc" className="text-white">Total Value: Low to High</SelectItem>
                        <SelectItem value="total_desc" className="text-white">Total Value: High to Low</SelectItem>
                        <SelectItem value="resource" className="text-white">Resource Type</SelectItem>
                        <SelectItem value="newest" className="text-white">Newest First</SelectItem>
                        <SelectItem value="oldest" className="text-white">Oldest First</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm">Price Range</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Min"
                        type="number"
                        value={priceRange.min}
                        onChange={(e) => setPriceRange({...priceRange, min: e.target.value})}
                        className="bg-slate-700 border-slate-600 text-white text-sm"
                      />
                      <Input
                        placeholder="Max"
                        type="number"
                        value={priceRange.max}
                        onChange={(e) => setPriceRange({...priceRange, max: e.target.value})}
                        className="bg-slate-700 border-slate-600 text-white text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchTerm("");
                      setSelectedResource("all");
                      setSortBy("price_asc");
                      setPriceRange({ min: "", max: "" });
                    }}
                    className="border-slate-600 text-slate-300"
                  >
                    Clear Filters
                  </Button>
                  <Badge variant="outline" className="border-slate-600 text-slate-300">
                    Showing {filteredListings.length} of {activeListings.length} listings
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <MarketListings 
              listings={filteredListings} 
              nation={nation}
              resources={resources}
              onUpdate={loadMarketplaceData}
            />
          </TabsContent>
          
          <TabsContent value="sell" className="mt-6">
            <CreateListing 
              nation={nation}
              resources={resources}
              onUpdate={loadMarketplaceData}
            />
          </TabsContent>

          <TabsContent value="buy" className="mt-6">
            {/* Same filter controls for buy orders */}
            <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm mb-6">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  Buy Order Filters
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm">Search Resources</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="Search by resource type..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm">Resource Type</label>
                    <Select value={selectedResource} onValueChange={setSelectedResource}>
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                        <SelectValue placeholder="All Resources" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        <SelectItem value="all" className="text-white">All Resources</SelectItem>
                        {resourceTypes.map(type => (
                          <SelectItem key={type} value={type} className="text-white capitalize">
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-slate-300 text-sm"></label>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedResource("all");
                      }}
                      className="border-slate-600 text-slate-300 w-full"
                    >
                      Clear Filters
                    </Button>
                  </div>
                </div>

                <Badge variant="outline" className="border-slate-600 text-slate-300">
                  Showing {filteredBuyOrders.length} of {activeBuyOrders.length} buy orders
                </Badge>
              </CardContent>
            </Card>

            <BuyOrders 
              buyOrders={filteredBuyOrders} 
              nation={nation}
              resources={resources}
              onUpdate={loadMarketplaceData}
            />
          </TabsContent>

          <TabsContent value="create-order" className="mt-6">
            <CreateBuyOrder 
              nation={nation}
              onUpdate={loadMarketplaceData}
            />
          </TabsContent>
          
          <TabsContent value="my-trades" className="mt-6">
            <MyTransactions 
              nation={nation}
              listings={myListings}
              buyOrders={myBuyOrders}
              onUpdate={loadMarketplaceData}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
