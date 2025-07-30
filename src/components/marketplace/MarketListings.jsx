
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MarketListing, Nation, Resource } from "@/api/entities";
import { 
  Package, 
  DollarSign, 
  User, 
  ShoppingCart,
  Fuel, 
  Gem, 
  Zap, 
  Mountain,
  Wheat,
  Coins,
  Pickaxe,
  Drill,
  Trees,
  Hammer,
  Layers
} from "lucide-react";

const resourceIcons = {
  oil: Fuel,
  iron: Mountain,
  steel: Hammer,
  aluminum: Layers,
  coal: Pickaxe,
  uranium: Zap,
  food: Wheat,
  gold: Coins,
  bauxite: Mountain,
  copper: Drill,
  diamonds: Gem,
  wood: Trees
};

export default function MarketListings({ listings, nation, resources, onUpdate }) {
  const [isBuying, setIsBuying] = React.useState({});
  const [nations, setNations] = React.useState({});

  React.useEffect(() => {
    loadNationNames();
  }, [listings]);

  const loadNationNames = async () => {
    const nationIds = [...new Set(listings.map(l => l.seller_nation_id))];
    const nationsData = await Nation.list();
    const nationMap = {};
    nationsData.forEach(n => {
      nationMap[n.id] = n.name;
    });
    setNations(nationMap);
  };

  const handlePurchase = async (listing) => {
    // Prevent purchasing own listing (although the button is hidden, this is a safeguard)
    if (listing.seller_nation_id === nation.id) {
      console.warn("Attempted to purchase own listing.");
      return;
    }

    if (nation.treasury < listing.total_value) return;

    setIsBuying({ ...isBuying, [listing.id]: true });

    try {
      // Fetch seller's nation first to ensure it exists
      const sellerNation = await Nation.get(listing.seller_nation_id);

      if (!sellerNation) {
        // The seller nation no longer exists. Cancel the listing to clean it up.
        console.error("Seller nation not found for listing. Cancelling listing.");
        await MarketListing.update(listing.id, { status: 'cancelled' });
        onUpdate(); // Refresh the UI to remove the stale listing
        setIsBuying({ ...isBuying, [listing.id]: false });
        return; // Stop the purchase process
      }

      // Update buyer's resources and treasury
      const updatedResources = {
        ...resources,
        [listing.resource_type]: (resources?.[listing.resource_type] || 0) + listing.quantity
      };
      
      await Promise.all([
        Resource.update(resources.id, updatedResources),
        Nation.update(nation.id, { treasury: nation.treasury - listing.total_value }),
        Nation.update(listing.seller_nation_id, { 
          treasury: sellerNation.treasury + listing.total_value 
        }),
        MarketListing.update(listing.id, { status: 'sold' })
      ]);

      onUpdate();
    } catch (error) {
      console.error("Error purchasing resource:", error);
    }

    setIsBuying({ ...isBuying, [listing.id]: false });
  };

  // NOW SHOW ALL LISTINGS - no more filtering out own listings
  const filteredListings = listings;

  if (listings.length === 0) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardContent className="text-center py-12">
          <Package className="w-16 h-16 text-slate-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Marketplace Listings</h3>
          <p className="text-slate-400">
            No market listings found. Be the first to create a listing!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredListings.map((listing) => {
          const ResourceIcon = resourceIcons[listing.resource_type];
          const canAfford = nation.treasury >= listing.total_value;
          const sellerName = nations[listing.seller_nation_id] || 'Unknown Nation';
          const isMyListing = listing.seller_nation_id === nation.id;

          return (
            <Card key={listing.id} className={`bg-slate-800/80 border-slate-700 backdrop-blur-sm ${isMyListing ? 'ring-2 ring-amber-500/50' : ''}`}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ResourceIcon className="w-6 h-6 text-amber-400" />
                    <CardTitle className="text-white capitalize">
                      {listing.resource_type}
                    </CardTitle>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="border-green-500/30 text-green-400">
                      For Sale
                    </Badge>
                    {isMyListing && (
                      <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                        My Listing
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Quantity:</span>
                    <div className="text-white font-medium">
                      {listing.quantity.toLocaleString()} units
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Per Unit:</span>
                    <div className="text-amber-400 font-medium">
                      ${listing.price_per_unit.toLocaleString()}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-slate-500" />
                  <span className="text-slate-400">Seller:</span>
                  <span className={`font-medium ${isMyListing ? 'text-amber-400' : 'text-white'}`}>
                    {isMyListing ? 'You' : sellerName}
                  </span>
                </div>

                <div className="p-3 bg-slate-900/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-sm">Total Cost:</span>
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-green-400" />
                      <span className={`font-bold ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
                        ${listing.total_value.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {!isMyListing && (
                  <Button
                    onClick={() => handlePurchase(listing)}
                    disabled={!canAfford || isBuying[listing.id]}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    {isBuying[listing.id] ? "Purchasing..." : (
                      <>
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        {canAfford ? "Purchase" : "Insufficient Funds"}
                      </>
                    )}
                  </Button>
                )}

                {isMyListing && (
                  <div className="text-center text-slate-400 text-sm py-2">
                    This is your listing
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
