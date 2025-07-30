
import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription, // Added CardDescription
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MarketListing, Nation, Resource } from "@/api/entities"; // Added Nation
import { Plus, Tag } from "lucide-react"; // Changed icons from DollarSign, Package to Tag

const resourceTypes = [
  { value: 'oil', label: 'Oil' },
  { value: 'iron', label: 'Iron' },
  { value: 'steel', label: 'Steel' },
  { value: 'aluminum', label: 'Aluminum' }, // Added Aluminum
  { value: 'coal', label: 'Coal' },
  { value: 'uranium', label: 'Uranium' },
  { value: 'food', label: 'Food' },
  { value: 'gold', label: 'Gold' },
  { value: 'bauxite', label: 'Bauxite' },
  { value: 'copper', label: 'Copper' },
  { value: 'diamonds', label: 'Diamonds' },
  { value: 'wood', label: 'Wood' }
];

export default function CreateListing({ nation, resources, onUpdate }) {
  const [listingData, setListingData] = useState({
    resource_type: '',
    quantity: '',
    price_per_unit: ''
  });
  const [isCreating, setIsCreating] = useState(false);

  const selectedResourceAmount = resources?.[listingData.resource_type] || 0;
  const totalValue = (parseFloat(listingData.quantity) || 0) * (parseFloat(listingData.price_per_unit) || 0);
  const canList = listingData.resource_type &&
                 parseFloat(listingData.quantity) > 0 &&
                 parseFloat(listingData.quantity) <= selectedResourceAmount &&
                 parseFloat(listingData.price_per_unit) > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canList) return;

    setIsCreating(true);
    try {
      const quantity = parseFloat(listingData.quantity);
      const pricePerUnit = parseFloat(listingData.price_per_unit);

      // Create the market listing
      await MarketListing.create({
        seller_nation_id: nation.id,
        resource_type: listingData.resource_type,
        quantity: quantity,
        price_per_unit: pricePerUnit,
        total_value: quantity * pricePerUnit,
        status: 'active'
      });

      // Remove resources from seller's inventory
      const updatedResources = {
        ...resources,
        [listingData.resource_type]: selectedResourceAmount - quantity
      };
      // Assuming resources.id is the ID of the nation's resource document,
      // which should be passed or derived if not directly on 'resources' object.
      // If 'resources' is the actual Resource document, then resources.id is correct.
      // If it's just the resources object, we might need a way to get the resource doc ID,
      // or update by nation ID. For now, preserving existing logic.
      await Resource.update(resources.id, updatedResources);

      // Reset form
      setListingData({
        resource_type: '',
        quantity: '',
        price_per_unit: ''
      });

      onUpdate();
    } catch (error) {
      console.error("Error creating listing:", error);
    }
    setIsCreating(false);
  };

  return (
    <Card className="bg-slate-800/80 border-slate-700 backdrop-blur-sm max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Tag className="w-6 h-6 text-green-400" /> {/* Changed from Package to Tag */}
          Create Resource Listing
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label className="text-slate-300">Resource Type</Label>
            <Select
              value={listingData.resource_type}
              onValueChange={(value) => setListingData({...listingData, resource_type: value, quantity: ''})}
            >
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue placeholder="Select resource to sell" />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                {resourceTypes.map((type) => {
                  const amount = resources?.[type.value] || 0;
                  return (
                    <SelectItem
                      key={type.value}
                      value={type.value}
                      className="text-white"
                      disabled={amount === 0}
                    >
                      {type.label} ({amount.toLocaleString()} available)
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {listingData.resource_type && (
            <>
              <div className="space-y-2">
                <Label htmlFor="quantity" className="text-slate-300">
                  Quantity (Max: {selectedResourceAmount.toLocaleString()})
                </Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  max={selectedResourceAmount}
                  value={listingData.quantity}
                  onChange={(e) => setListingData({...listingData, quantity: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="Enter quantity to sell"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="price" className="text-slate-300">Price per Unit ($)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={listingData.price_per_unit}
                  onChange={(e) => setListingData({...listingData, price_per_unit: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="Enter price per unit"
                />
              </div>

              {totalValue > 0 && (
                <div className="p-4 bg-slate-900/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Total Value:</span>
                    <div className="flex items-center gap-2">
                      <Tag className="w-5 h-5 text-green-400" /> {/* Changed from DollarSign to Tag */}
                      <span className="text-green-400 font-bold text-lg">
                        ${totalValue.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={!canList || isCreating}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50"
              >
                {isCreating ? "Creating Listing..." : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Listing
                  </>
                )}
              </Button>
            </>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
