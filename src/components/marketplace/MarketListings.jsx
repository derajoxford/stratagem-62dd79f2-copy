import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MarketListing, Nation, Resource } from "@/api/entities";
import { ShoppingCart, DollarSign, Package, User } from "lucide-react";

export default function MarketListings({ listings, myNation, allNations, onUpdate }) {
  const [buyQuantities, setBuyQuantities] = useState({});
  const [isProcessing, setIsProcessing] = useState({});

  const handleQuantityChange = (listingId, quantity) => {
    setBuyQuantities(prev => ({
      ...prev,
      [listingId]: Math.max(1, Math.min(quantity, getMaxPurchasableQuantity(listingId)))
    }));
  };

  const getMaxPurchasableQuantity = (listingId) => {
    const listing = listings.find(l => l.id === listingId);
    if (!listing || !myNation) return 0;
    
    const maxAffordable = Math.floor(myNation.treasury / listing.price_per_unit);
    return Math.min(maxAffordable, listing.quantity);
  };

  const getBuyQuantity = (listingId) => {
    return buyQuantities[listingId] || 1;
  };

  const getCostForQuantity = (listing, quantity) => {
    return quantity * listing.price_per_unit;
  };

  const handleBuy = async (listing) => {
    if (!myNation || listing.seller_nation_id === myNation.id) return;

    const quantityToBuy = getBuyQuantity(listing.id);
    const totalCost = getCostForQuantity(listing, quantityToBuy);

    if (myNation.treasury < totalCost) {
      alert("Insufficient funds for this purchase.");
      return;
    }

    setIsProcessing(prev => ({ ...prev, [listing.id]: true }));

    try {
      // Get current seller and buyer data
      const [sellerData, buyerResourcesData] = await Promise.all([
        Nation.get(listing.seller_nation_id),
        Resource.filter({ nation_id: myNation.id })
      ]);

      const seller = sellerData;
      const buyerResources = buyerResourcesData[0];

      if (!seller || !buyerResources) {
        throw new Error("Could not find seller or buyer resources");
      }

      // Update buyer's treasury and resources
      const updatedBuyerTreasury = myNation.treasury - totalCost;
      const currentResourceAmount = buyerResources[listing.resource_type] || 0;
      const updatedBuyerResourceAmount = currentResourceAmount + quantityToBuy;

      await Promise.all([
        // Update buyer's nation treasury
        Nation.update(myNation.id, { treasury: updatedBuyerTreasury }),
        
        // Update buyer's resources
        Resource.update(buyerResources.id, {
          ...buyerResources,
          [listing.resource_type]: updatedBuyerResourceAmount
        }),
        
        // Update seller's treasury
        Nation.update(seller.id, { treasury: seller.treasury + totalCost })
      ]);

      // Update or remove the listing based on remaining quantity
      const remainingQuantity = listing.quantity - quantityToBuy;
      
      if (remainingQuantity <= 0) {
        // Mark listing as sold if no quantity remains
        await MarketListing.update(listing.id, { 
          status: 'sold',
          quantity: 0
        });
      } else {
        // Update listing with remaining quantity
        await MarketListing.update(listing.id, {
          quantity: remainingQuantity,
          total_value: remainingQuantity * listing.price_per_unit
        });
      }

      // Reset buy quantity for this listing
      setBuyQuantities(prev => {
        const newQuantities = { ...prev };
        delete newQuantities[listing.id];
        return newQuantities;
      });

      onUpdate();
    } catch (error) {
      console.error("Error buying from listing:", error);
      alert("Failed to complete purchase. Please try again.");
    } finally {
      setIsProcessing(prev => ({ ...prev, [listing.id]: false }));
    }
  };

  const getNationName = (nationId) => {
    const nation = allNations.find(n => n.id === nationId);
    return nation?.name || 'Unknown Nation';
  };

  if (!listings.length) {
    return (
      <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
        <CardContent className="p-8 text-center">
          <Package className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-400">No active listings available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
        <ShoppingCart className="w-6 h-6 text-green-400" />
        Active Market Listings
      </h3>
      
      <div className="grid gap-4">
        {listings.map((listing) => {
          const maxPurchasable = getMaxPurchasableQuantity(listing.id);
          const selectedQuantity = getBuyQuantity(listing.id);
          const totalCost = getCostForQuantity(listing, selectedQuantity);
          const isOwnListing = listing.seller_nation_id === myNation?.id;
          const canBuy = !isOwnListing && maxPurchasable > 0 && myNation?.treasury >= totalCost;

          return (
            <Card key={listing.id} className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="text-xl font-bold text-white capitalize">
                        {listing.resource_type}
                      </h4>
                      <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                        {listing.quantity.toLocaleString()} available
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-slate-300 mb-3">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-green-400" />
                        <span>${listing.price_per_unit.toLocaleString()} per unit</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-blue-400" />
                        <span>{getNationName(listing.seller_nation_id)}</span>
                      </div>
                    </div>

                    {!isOwnListing && maxPurchasable > 0 && (
                      <div className="flex items-center gap-3 mb-3">
                        <label className="text-slate-400 text-sm whitespace-nowrap">
                          Quantity to buy:
                        </label>
                        <Input
                          type="number"
                          min="1"
                          max={maxPurchasable}
                          value={selectedQuantity}
                          onChange={(e) => handleQuantityChange(listing.id, parseInt(e.target.value))}
                          className="w-32 bg-slate-700 border-slate-600 text-white"
                        />
                        <span className="text-slate-400 text-sm">
                          (max: {maxPurchasable.toLocaleString()})
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="text-right">
                    {!isOwnListing && maxPurchasable > 0 && (
                      <>
                        <div className="text-slate-400 text-sm mb-2">
                          Total Cost: <span className="text-white font-bold">${totalCost.toLocaleString()}</span>
                        </div>
                        <Button
                          onClick={() => handleBuy(listing)}
                          disabled={!canBuy || isProcessing[listing.id]}
                          className={`${canBuy ? 'bg-green-600 hover:bg-green-700' : 'bg-slate-600'} min-w-24`}
                        >
                          {isProcessing[listing.id] ? "Buying..." : "Buy"}
                        </Button>
                      </>
                    )}
                    
                    {isOwnListing && (
                      <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                        Your Listing
                      </Badge>
                    )}
                    
                    {!isOwnListing && maxPurchasable === 0 && (
                      <Badge variant="secondary" className="bg-slate-600/50 text-slate-400">
                        Cannot Afford
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}