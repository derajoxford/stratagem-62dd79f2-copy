
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BuyOrder, Nation } from "@/api/entities";
import { Plus, DollarSign, ShoppingCart } from "lucide-react";

const resourceTypes = [
  { value: 'oil', label: 'Oil' },
  { value: 'iron', label: 'Iron' },
  { value: 'steel', label: 'Steel' },
  { value: 'aluminum', label: 'Aluminum' },
  { value: 'coal', label: 'Coal' },
  { value: 'uranium', label: 'Uranium' },
  { value: 'food', label: 'Food' },
  { value: 'gold', label: 'Gold' },
  { value: 'bauxite', 'label': 'Bauxite' },
  { value: 'copper', label: 'Copper' },
  { value: 'diamonds', label: 'Diamonds' },
  { value: 'wood', label: 'Wood' },
  { value: 'ammo', label: 'Ammo' }
];

export default function CreateBuyOrder({ myNation, onUpdate }) {
  const [orderData, setOrderData] = useState({
    resource_type: '',
    quantity: '',
    max_price_per_unit: ''
  });
  const [isCreating, setIsCreating] = useState(false);

  // Guard clause to prevent rendering if nation data is not available
  if (!myNation) {
    return (
        <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <ShoppingCart className="w-6 h-6 text-blue-400" />
                    Create Buy Order
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-slate-400">Loading nation data...</p>
            </CardContent>
        </Card>
    );
  }

  const totalBudget = (parseFloat(orderData.quantity) || 0) * (parseFloat(orderData.max_price_per_unit) || 0);
  const canCreateOrder = orderData.resource_type && 
                        parseFloat(orderData.quantity) > 0 && 
                        parseFloat(orderData.max_price_per_unit) > 0 &&
                        totalBudget <= myNation.treasury;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canCreateOrder) return;

    setIsCreating(true);
    try {
      const quantity = parseFloat(orderData.quantity);
      const maxPricePerUnit = parseFloat(orderData.max_price_per_unit);
      const budget = quantity * maxPricePerUnit;

      // Create the buy order
      await BuyOrder.create({
        buyer_nation_id: myNation.id,
        resource_type: orderData.resource_type,
        quantity: quantity,
        max_price_per_unit: maxPricePerUnit,
        total_budget: budget,
        status: 'active'
      });

      // Reserve funds from buyer's treasury
      await Nation.update(myNation.id, {
        treasury: myNation.treasury - budget
      });

      // Reset form
      setOrderData({
        resource_type: '',
        quantity: '',
        max_price_per_unit: ''
      });

      onUpdate();
    } catch (error) {
      console.error("Error creating buy order:", error);
    } finally {
        setIsCreating(false);
    }
  };

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <ShoppingCart className="w-6 h-6 text-blue-400" />
          Create Buy Order
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label className="text-slate-300">Resource Type</Label>
            <Select 
              value={orderData.resource_type} 
              onValueChange={(value) => setOrderData({...orderData, resource_type: value})}
            >
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue placeholder="Select resource to buy" />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                {resourceTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value} className="text-white">
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity" className="text-slate-300">Quantity Needed</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={orderData.quantity}
              onChange={(e) => setOrderData({...orderData, quantity: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white"
              placeholder="Enter quantity needed"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="maxPrice" className="text-slate-300">Maximum Price per Unit ($)</Label>
            <Input
              id="maxPrice"
              type="number"
              min="0.01"
              step="0.01"
              value={orderData.max_price_per_unit}
              onChange={(e) => setOrderData({...orderData, max_price_per_unit: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white"
              placeholder="Enter max price per unit"
            />
          </div>

          {totalBudget > 0 && (
            <div className="space-y-3">
              <div className="p-4 bg-slate-900/50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400">Total Budget Required:</span>
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-amber-400" />
                    <span className={`font-bold text-lg ${totalBudget <= myNation.treasury ? 'text-green-400' : 'text-red-400'}`}>
                      ${totalBudget.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Available Treasury:</span>
                  <span className="text-white">${myNation.treasury.toLocaleString()}</span>
                </div>
              </div>

              {totalBudget > myNation.treasury && (
                <p className="text-red-400 text-sm">
                  Insufficient funds. You need ${(totalBudget - myNation.treasury).toLocaleString()} more.
                </p>
              )}
            </div>
          )}

          <Button
            type="submit"
            disabled={!canCreateOrder || isCreating}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
          >
            {isCreating ? "Creating Order..." : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Create Buy Order
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
