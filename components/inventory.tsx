import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { 
  Plus, 
  Package, 
  Calendar as CalendarIcon,
  Camera,
  CreditCard,
  Receipt as ReceiptIcon,
  Edit,
  Trash2,
  X,
  Eye
} from "lucide-react";
import { cn } from "./ui/utils";
import { useFinanceStore } from "../store/useFinanceStore";
import { InventoryItem } from "../types";
import { toast } from "sonner";

// Helper function to format dates
const formatDate = (date: Date | string) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

const INVENTORY_CATEGORIES = [
  "Electronics",
  "Furniture", 
  "Clothing",
  "Jewelry",
  "Books",
  "Tools",
  "Sports Equipment",
  "Kitchen Items",
  "Art & Collectibles",
  "Automotive",
  "Other"
];

const BRANDS = [
  "Apple",
  "Samsung",
  "Sony", 
  "Nike",
  "Adidas",
  "Microsoft",
  "Dell",
  "HP",
  "Canon",
  "Nikon",
  "LG",
  "Panasonic",
  "Other"
];

export function Inventory() {
  const { 
    inventoryItems, 
    addInventoryItem, 
    updateInventoryItem, 
    deleteInventoryItem,
    accounts,
    receipts
  } = useFinanceStore();
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  
  // Form state
  const [formData, setFormData] = useState({
    name: "",
    datePurchased: new Date().toISOString().split('T')[0],
    brand: "",
    category: "",
    description: "",
    picture: "",
    pictureName: "",
    pictureType: "" as "png" | "jpg" | "jpeg" | "",
    pictureSize: 0,
    creditCardId: "",
    receiptId: ""
  });

  // Edit form state
  const [editFormData, setEditFormData] = useState({
    name: "",
    datePurchased: "",
    brand: "",
    category: "",
    description: "",
    picture: "",
    pictureName: "",
    pictureType: "" as "png" | "jpg" | "jpeg" | "",
    pictureSize: 0,
    creditCardId: "",
    receiptId: ""
  });

  // Get credit cards from accounts
  const creditCards = accounts.filter(account => account.type === 'credit_card');

  // Get unique categories from items, plus "All"
  const usedCategories = [...new Set(inventoryItems.map(item => item.category))].sort();
  const allTabs = ["All", ...usedCategories];

  // Active tab state
  const [activeTab, setActiveTab] = useState("All");

  // Filter items based on active tab
  const filteredItems = activeTab === "All" 
    ? inventoryItems 
    : inventoryItems.filter(item => item.category === activeTab);

  const resetForm = () => {
    setFormData({
      name: "",
      datePurchased: new Date().toISOString().split('T')[0],
      brand: "",
      category: "",
      description: "",
      picture: "",
      pictureName: "",
      pictureType: "",
      pictureSize: 0,
      creditCardId: "",
      receiptId: ""
    });
    setSelectedDate(new Date());
  };

  const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.7): Promise<string> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions
        const ratio = Math.min(maxWidth / img.width, maxWidth / img.height);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        
        // Draw and compress
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check if it's an image
      if (!file.type.startsWith('image/')) {
        toast.error("Please select an image file (PNG, JPG, JPEG)");
        return;
      }

      try {
        // Compress image to reduce storage size
        const compressedImage = await compressImage(file);
        
        setFormData(prev => ({
          ...prev,
          picture: compressedImage,
          pictureName: file.name,
          pictureType: file.type.includes('png') ? 'png' : file.type.includes('jpeg') ? 'jpeg' : 'jpg',
          pictureSize: file.size
        }));
      } catch (error) {
        console.error('Error compressing image:', error);
        toast.error("Error processing image. Please try another image.");
      }
    }
  };

  const validateForm = () => {
    const errors = [];
    if (!formData.name.trim()) errors.push("Item Name is required");
    if (!formData.brand) errors.push("Brand is required");
    if (!formData.category) errors.push("Category is required");
    if (!formData.picture) errors.push("Picture is required");
    if (!formData.creditCardId) errors.push("Credit Card is required");
    if (!formData.receiptId) errors.push("Receipt is required");
    
    if (errors.length > 0) {
      toast.error(errors.join(", "));
      return false;
    }
    return true;
  };

  // Check if form is valid for button state
  const isFormValid = () => {
    return formData.name.trim() && 
           formData.brand && 
           formData.category && 
           formData.picture && 
           formData.creditCardId && 
           formData.receiptId;
  };

  const handleAddItem = () => {
    if (!validateForm()) return;

    try {
      addInventoryItem({
        name: formData.name.trim(),
        datePurchased: formData.datePurchased,
        brand: formData.brand,
        category: formData.category,
        description: formData.description.trim() || undefined,
        picture: formData.picture,
        pictureName: formData.pictureName,
        pictureType: formData.pictureType as "png" | "jpg" | "jpeg",
        pictureSize: formData.pictureSize,
        creditCardId: formData.creditCardId,
        receiptId: formData.receiptId
      });

      toast.success("Item added successfully!");
      resetForm();
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error('Error adding item:', error);
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        toast.error("Storage limit exceeded. Please try with a smaller image or clear some data.");
      } else {
        toast.error("Failed to add item. Please try again.");
      }
    }
  };

  const handleDeleteItem = (id: string) => {
    if (window.confirm("Are you sure you want to delete this inventory item?")) {
      deleteInventoryItem(id);
      toast.success("Inventory item deleted successfully!");
      setIsDetailDialogOpen(false);
      setSelectedItem(null);
    }
  };

  const getCreditCardName = (creditCardId: string) => {
    const card = accounts.find(acc => acc.id === creditCardId);
    return card ? `${card.name} (${card.bank})` : "Unknown Card";
  };

  const getReceiptName = (receiptId: string) => {
    const receipt = receipts.find(r => r.id === receiptId);
    return receipt ? `#${receipt.number} - ${receipt.name}` : "Unknown Receipt";
  };

  const handleItemClick = (item: InventoryItem) => {
    setSelectedItem(item);
    setIsDetailDialogOpen(true);
  };

  // Edit item functions
  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
    setEditFormData({
      name: item.name,
      datePurchased: item.datePurchased,
      brand: item.brand,
      category: item.category,
      description: item.description || "",
      picture: item.picture || "",
      pictureName: item.pictureName || "",
      pictureType: item.pictureType || "",
      pictureSize: item.pictureSize || 0,
      creditCardId: item.creditCardId,
      receiptId: item.receiptId
    });
    setIsDetailDialogOpen(false);
    setIsEditDialogOpen(true);
  };

  const handleEditFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error("Please select an image file (PNG, JPG, JPEG)");
        return;
      }

      try {
        const compressedImage = await compressImage(file);
        
        setEditFormData(prev => ({
          ...prev,
          picture: compressedImage,
          pictureName: file.name,
          pictureType: file.type.includes('png') ? 'png' : file.type.includes('jpeg') ? 'jpeg' : 'jpg',
          pictureSize: file.size
        }));
      } catch (error) {
        console.error('Error compressing image:', error);
        toast.error("Error processing image. Please try another image.");
      }
    }
  };

  const validateEditForm = () => {
    const errors = [];
    if (!editFormData.name.trim()) errors.push("Item Name is required");
    if (!editFormData.brand) errors.push("Brand is required");
    if (!editFormData.category) errors.push("Category is required");
    if (!editFormData.picture) errors.push("Picture is required");
    if (!editFormData.creditCardId) errors.push("Credit Card is required");
    if (!editFormData.receiptId) errors.push("Receipt is required");
    
    if (errors.length > 0) {
      toast.error(errors.join(", "));
      return false;
    }
    return true;
  };

  const isEditFormValid = () => {
    return editFormData.name.trim() && 
           editFormData.brand && 
           editFormData.category && 
           editFormData.picture && 
           editFormData.creditCardId && 
           editFormData.receiptId;
  };

  const handleUpdateItem = () => {
    if (!validateEditForm() || !editingItem) return;

    try {
      updateInventoryItem(editingItem.id, {
        name: editFormData.name.trim(),
        datePurchased: editFormData.datePurchased,
        brand: editFormData.brand,
        category: editFormData.category,
        description: editFormData.description.trim() || undefined,
        picture: editFormData.picture,
        pictureName: editFormData.pictureName,
        pictureType: editFormData.pictureType as "png" | "jpg" | "jpeg",
        pictureSize: editFormData.pictureSize,
        creditCardId: editFormData.creditCardId,
        receiptId: editFormData.receiptId
      });

      toast.success("Item updated successfully!");
      setIsEditDialogOpen(false);
      setEditingItem(null);
    } catch (error) {
      console.error('Error updating item:', error);
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        toast.error("Storage limit exceeded. Please try with a smaller image or clear some data.");
      } else {
        toast.error("Failed to update item. Please try again.");
      }
    }
  };

  return (
    <div className="h-full bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900">
      <div className="h-full px-6 py-6 pt-20 md:pt-6 overflow-auto">
        {/* Header - Consistent Format */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 w-full">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-500 to-cyan-500 bg-clip-text text-transparent text-[24px] font-[Inter]">
              Inventory
            </h1>
            <p className="text-muted-foreground mt-2 text-left font-[Inter]">
              Your personal item collection
            </p>
          </div>

          <div className="flex justify-end w-full">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-white dark:bg-black text-black dark:text-white border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors px-[12px] py-[8px]">
                <Plus className="w-4 h-4" />
                Add Item
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" aria-describedby="add-item-description">
              <DialogHeader>
                <DialogTitle>Add New Item</DialogTitle>
                <DialogDescription id="add-item-description">
                  Add a new item to your inventory with all required details
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Brand */}
                <div className="space-y-2">
                  <Label>
                    Brand <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.brand}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, brand: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {BRANDS.map((brand) => (
                        <SelectItem key={brand} value={brand}>
                          {brand}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Item Name */}
                <div className="space-y-2">
                  <Label htmlFor="item-name">
                    Item Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="item-name"
                    placeholder="Enter item name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                {/* Date Purchased */}
                <div className="space-y-2">
                  <Label>
                    Date Purchased <span className="text-red-500">*</span>
                  </Label>
                  <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !selectedDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate ? formatDate(selectedDate) : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => {
                          setSelectedDate(date);
                          setFormData(prev => ({ 
                            ...prev, 
                            datePurchased: date?.toISOString().split('T')[0] || ""
                          }));
                          setIsCalendarOpen(false);
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <Label>
                    Category <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {INVENTORY_CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Description (Optional) */}
                <div className="space-y-2">
                  <Label htmlFor="description">
                    Description <span className="text-muted-foreground text-sm">(Optional)</span>
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Enter item description..."
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                  />
                </div>

                {/* Picture Upload */}
                <div className="space-y-2">
                  <Label>
                    Picture <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex flex-col gap-2">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="cursor-pointer"
                    />
                    {formData.picture && (
                      <div className="relative w-24 h-24">
                        <img
                          src={formData.picture}
                          alt="Preview"
                          className="w-full h-full object-cover rounded-md border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full p-0"
                          onClick={() => setFormData(prev => ({ 
                            ...prev, 
                            picture: "", 
                            pictureName: "", 
                            pictureType: "",
                            pictureSize: 0
                          }))}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Credit Card */}
                <div className="space-y-2">
                  <Label>
                    Credit Card <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.creditCardId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, creditCardId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select credit card" />
                    </SelectTrigger>
                    <SelectContent>
                      {creditCards.map((card) => (
                        <SelectItem key={card.id} value={card.id}>
                          {card.name} ({card.bank})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Receipt */}
                <div className="space-y-2">
                  <Label>
                    Receipt <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.receiptId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, receiptId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select receipt" />
                    </SelectTrigger>
                    <SelectContent>
                      {receipts.map((receipt) => (
                        <SelectItem key={receipt.id} value={receipt.id}>
                          #{receipt.number} - {receipt.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleAddItem}
                  disabled={!isFormValid()}
                  className={cn(
                    !isFormValid() && "opacity-50 cursor-not-allowed"
                  )}
                >
                  Add Item
                </Button>
              </DialogFooter>
            </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Category Tabs */}
        {inventoryItems.length > 0 && (
          <div className="mb-6">
            <div className="flex overflow-x-auto pb-2 scrollbar-hide">
              <div className="flex gap-2 min-w-max">
                {allTabs.map((tab) => (
                  <Button
                    key={tab}
                    variant={activeTab === tab ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "whitespace-nowrap",
                      activeTab === tab 
                        ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white" 
                        : "hover:bg-muted"
                    )}
                  >
                    {tab}
                    {tab !== "All" && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {inventoryItems.filter(item => item.category === tab).length}
                      </Badge>
                    )}
                    {tab === "All" && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {inventoryItems.length}
                      </Badge>
                    )}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Image Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-20 h-20 text-muted-foreground mx-auto mb-6" />
            <h3 className="text-xl font-medium mb-2">
              {activeTab === "All" ? "No items yet" : `No ${activeTab.toLowerCase()} items`}
            </h3>
            <p className="text-muted-foreground mb-6">
              {activeTab === "All" 
                ? "Start building your inventory by adding your first item" 
                : `Add items in the ${activeTab} category to see them here`
              }
            </p>
            <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Your First Item
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="group cursor-pointer"
                onClick={() => handleItemClick(item)}
              >
                <div className="aspect-square relative rounded-lg overflow-hidden bg-muted hover:shadow-lg transition-all duration-200">
                  {item.picture ? (
                    <img
                      src={item.picture}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted flex items-center justify-center">
                      <Camera className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                  
                  {/* Overlay with item name */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200" />
                  <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <p className="text-white text-sm font-medium truncate">
                      {item.name}
                    </p>
                    <p className="text-white/80 text-xs">
                      {formatDate(item.datePurchased)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Item Detail Dialog */}
        <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
          <DialogContent className="max-w-2xl">
            {selectedItem && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center justify-between">
                    {selectedItem.name}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditItem(selectedItem)}
                        className="bg-white dark:bg-black text-black dark:text-white border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteItem(selectedItem.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </Button>
                    </div>
                  </DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Image */}
                  <div className="space-y-4">
                    {selectedItem.picture ? (
                      <div 
                        className="aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all group relative"
                        onClick={() => handleEditItem(selectedItem)}
                      >
                        <img
                          src={selectedItem.picture}
                          alt={selectedItem.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <Edit className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ) : (
                      <div 
                        className="aspect-square rounded-lg bg-muted flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
                        onClick={() => handleEditItem(selectedItem)}
                      >
                        <Camera className="w-12 h-12 text-muted-foreground" />
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground text-center">
                      Click image to edit
                    </p>
                  </div>

                  {/* Details */}
                  <div className="space-y-4">
                    <div>
                      <Label className="text-muted-foreground text-sm">Category</Label>
                      <p className="font-medium">{selectedItem.category}</p>
                    </div>

                    <div>
                      <Label className="text-muted-foreground text-sm">Date Purchased</Label>
                      <p className="font-medium">{formatDate(selectedItem.datePurchased)}</p>
                    </div>

                    <div>
                      <Label className="text-muted-foreground text-sm">Brand</Label>
                      <p className="font-medium">{selectedItem.brand}</p>
                    </div>

                    {selectedItem.description && (
                      <div>
                        <Label className="text-muted-foreground text-sm">Description</Label>
                        <p className="font-medium">{selectedItem.description}</p>
                      </div>
                    )}

                    <div>
                      <Label className="text-muted-foreground text-sm">Credit Card</Label>
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-muted-foreground" />
                        <p className="font-medium">{getCreditCardName(selectedItem.creditCardId)}</p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-muted-foreground text-sm">Receipt</Label>
                      <div className="flex items-center gap-2">
                        <ReceiptIcon className="w-4 h-4 text-muted-foreground" />
                        <p className="font-medium">{getReceiptName(selectedItem.receiptId)}</p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-muted-foreground text-sm">Added to Inventory</Label>
                      <p className="font-medium">{formatDate(selectedItem.createdDate)}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Item Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" aria-describedby="edit-item-description">
            <DialogHeader>
              <DialogTitle>Edit Item</DialogTitle>
              <DialogDescription id="edit-item-description">
                Edit your inventory item details
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Brand */}
              <div className="space-y-2">
                <Label>
                  Brand <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={editFormData.brand}
                  onValueChange={(value) => setEditFormData(prev => ({ ...prev, brand: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select brand" />
                  </SelectTrigger>
                  <SelectContent>
                    {BRANDS.map((brand) => (
                      <SelectItem key={brand} value={brand}>
                        {brand}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Item Name */}
              <div className="space-y-2">
                <Label htmlFor="edit-item-name">
                  Item Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-item-name"
                  placeholder="Enter item name"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              {/* Date Purchased */}
              <div className="space-y-2">
                <Label>
                  Date Purchased <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={editFormData.datePurchased}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, datePurchased: e.target.value }))}
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label>
                  Category <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={editFormData.category}
                  onValueChange={(value) => setEditFormData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {INVENTORY_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Description (Optional) */}
              <div className="space-y-2">
                <Label htmlFor="edit-description">
                  Description <span className="text-muted-foreground text-sm">(Optional)</span>
                </Label>
                <Textarea
                  id="edit-description"
                  placeholder="Enter item description..."
                  value={editFormData.description}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>

              {/* Picture Upload */}
              <div className="space-y-2">
                <Label>
                  Picture <span className="text-red-500">*</span>
                </Label>
                <div className="flex flex-col gap-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleEditFileUpload}
                    className="cursor-pointer"
                  />
                  {editFormData.picture && (
                    <div className="relative w-24 h-24">
                      <img
                        src={editFormData.picture}
                        alt="Preview"
                        className="w-full h-full object-cover rounded-md border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full p-0"
                        onClick={() => setEditFormData(prev => ({ 
                          ...prev, 
                          picture: "", 
                          pictureName: "", 
                          pictureType: "",
                          pictureSize: 0
                        }))}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Credit Card */}
              <div className="space-y-2">
                <Label>
                  Credit Card <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={editFormData.creditCardId}
                  onValueChange={(value) => setEditFormData(prev => ({ ...prev, creditCardId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select credit card" />
                  </SelectTrigger>
                  <SelectContent>
                    {creditCards.map((card) => (
                      <SelectItem key={card.id} value={card.id}>
                        {card.name} ({card.bank})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Receipt */}
              <div className="space-y-2">
                <Label>
                  Receipt <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={editFormData.receiptId}
                  onValueChange={(value) => setEditFormData(prev => ({ ...prev, receiptId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select receipt" />
                  </SelectTrigger>
                  <SelectContent>
                    {receipts.map((receipt) => (
                      <SelectItem key={receipt.id} value={receipt.id}>
                        #{receipt.number} - {receipt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleUpdateItem}
                disabled={!isEditFormValid()}
                className={cn(
                  "bg-white dark:bg-black text-black dark:text-white border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black",
                  !isEditFormValid() && "opacity-50 cursor-not-allowed"
                )}
              >
                Update Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}