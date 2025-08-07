
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BuyOrder, Nation, Resource, MarketListing } from "@/api/entities";
import {
  ShoppingCart,
  DollarSign,
  User,
  Package,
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
  Layers // Added Layers icon for Aluminum
} from "lucide-react";

const resourceIcons = {
  oil: Fuel,
  iron: Mountain,
  steel: Hammer,
  aluminum: Layers, // Added aluminum resource with Layers icon
  coal: Pickaxe,
  uranium: Zap,
  food: Wheat,
  gold: Coins,
  bauxite: Mountain,
  copper: Drill,
  diamonds: Gem,
  wood: Trees
};

export default function BuyOrders({ buyOrders, myNation, allNations, onUpdate, resources, isBlockaded }) {
  const [isLoading, setIsLoading] = React.useState(false); // Renamed from isFulfilling and made boolean
  const [nations, setNations] = React.useState({});

  React.useEffect(() => {
    loadNationNames();
  }, [buyOrders]);

  const loadNationNames = async () => {
    const nationIds = [...new Set(buyOrders.map(o => o.buyer_nation_id))];
    const nationsData = await Nation.list(); // Still fetch all nations for names
    const nationMap = {};
    nationsData.forEach(n => {
      nationMap[n.id] = n.name;
    });
    setNations(nationMap);
  };

  const handleSell = async (order) => { // Renamed from handleFulfillOrder
    const availableResource = resources?.[order.resource_type] || 0;
    if (availableResource < order.quantity) return;

    setIsLoading(true); // Set loading true

    try {
      // Fetch buyer's nation and resources first to ensure they exist
      const buyerNation = await Nation.get(order.buyer_nation_id);
      const buyerResourceData = await Resource.filter({ nation_id: order.buyer_nation_id });

      if (!buyerNation || buyerResourceData.length === 0) {
        // The buyer nation or their resources no longer exist. Cancel the order.
        console.error("Buyer nation or resources not found. Cancelling buy order.");
        await BuyOrder.update(order.id, { status: 'cancelled' });
        onUpdate();
        setIsLoading(false); // Set loading false on error/cancel
        return;
      }

      // Update seller's resources and treasury
      const updatedSellerResources = {
        ...resources,
        [order.resource_type]: availableResource - order.quantity
      };

      // Get buyer's current resources
      const buyerResources = buyerResourceData[0];
      const updatedBuyerResources = {
        ...buyerResources,
        [order.resource_type]: (buyerResources?.[order.resource_type] || 0) + order.quantity
      };

      await Promise.all([
        Resource.update(resources.id, updatedSellerResources),
        Resource.update(buyerResources.id, updatedBuyerResources),
        Nation.update(myNation.id, { treasury: myNation.treasury + order.total_budget }), // Use myNation
        Nation.update(order.buyer_nation_id, {
          treasury: buyerNation.treasury - order.total_budget
        }),
        BuyOrder.update(order.id, { status: 'filled' })
      ]);

      onUpdate();
    } catch (error) {
      console.error("Error fulfilling buy order:", error);
    }

    setIsLoading(false); // Set loading false
  };

  const filteredOrders = buyOrders.filter(o => o.buyer_nation_id !== myNation.id); // Use myNation

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white">Active Buy Orders</CardTitle>
      </CardHeader>
      <CardContent>
        {filteredOrders.length > 0 ? (
          <div className="space-y-2">
            {filteredOrders.map((order) => {
              const ResourceIcon = resourceIcons[order.resource_type];
              const availableResource = resources?.[order.resource_type] || 0;
              const canFulfill = availableResource >= order.quantity;
              const buyerName = nations[order.buyer_nation_id] || 'Unknown Nation';

              return (
                <div key={order.id} className="grid grid-cols-2 md:grid-cols-6 items-center p-4 border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors last:border-b-0">
                  {/* Resource Type & Icon */}
                  <div className="flex items-center gap-2 col-span-2 md:col-span-1">
                    {ResourceIcon && <ResourceIcon className="w-5 h-5 text-blue-400" />}
                    <span className="text-white capitalize font-medium">{order.resource_type}</span>
                  </div>

                  {/* Quantity & Max Per Unit */}
                  <div className="col-span-2 md:col-span-1 text-sm">
                    <div className="text-slate-400">Qty: <span className="text-white font-medium">{order.quantity.toLocaleString()}</span></div>
                    <div className="text-slate-400">Max Per Unit: <span className="text-green-400 font-medium">${order.max_price_per_unit.toLocaleString()}</span></div>
                  </div>

                  {/* Buyer */}
                  <div className="flex items-center gap-2 text-sm col-span-2 md:col-span-1">
                    <User className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-400">Buyer:</span>
                    <span className="text-white font-medium">{buyerName}</span>
                  </div>

                  {/* Your stock & Total Payment */}
                  <div className="col-span-2 md:col-span-1 text-sm">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-slate-500" />
                      <span className="text-slate-400">You have:</span>
                      <span className={`font-medium ${canFulfill ? 'text-green-400' : 'text-red-400'}`}>
                        {availableResource.toLocaleString()} units
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <DollarSign className="w-4 h-4 text-green-400" />
                      <span className="text-slate-400">Total Payment:</span>
                      <span className="text-green-400 font-bold">${order.total_budget.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="col-span-2 md:col-span-1 flex justify-start md:justify-center mt-2 md:mt-0">
                    <Badge variant="outline" className="border-blue-500/30 text-blue-400">
                      Wanted
                    </Badge>
                  </div>

                  {/* Button */}
                  <div className="col-span-2 md:col-span-1 mt-4 md:mt-0 flex justify-end">
                    <Button
                      onClick={() => handleSell(order)}
                      disabled={isLoading || !canFulfill || isBlockaded}
                      className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                    >
                      {isLoading ? "Selling..." : (
                        canFulfill ? (
                          <>
                            <Package className="w-4 h-4 mr-2" />
                            Sell
                          </>
                        ) : "Insufficient Resources"
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <ShoppingCart className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No Buy Orders</h3>
            <p className="text-slate-400">
              No nations are currently looking to purchase resources.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
