import { 
  ShoppingCart, 
  Fuel, 
  Coffee, 
  Utensils, 
  Car, 
  Home, 
  Zap, 
  Wifi, 
  Phone, 
  Gamepad2,
  Shirt,
  BookOpen,
  Heart,
  Plane,
  Building,
  CreditCard,
  DollarSign,
  Gift,
  Music,
  Camera
} from "lucide-react";

// Store/company mapping to icons
const storeIconMap: { [key: string]: any } = {
  // Grocery stores
  "whole foods": ShoppingCart,
  "walmart": ShoppingCart,
  "target": ShoppingCart,
  "kroger": ShoppingCart,
  "safeway": ShoppingCart,
  "trader joe": ShoppingCart,
  "costco": ShoppingCart,
  "grocery": ShoppingCart,
  "market": ShoppingCart,
  "supermarket": ShoppingCart,

  // Gas stations
  "shell": Fuel,
  "exxon": Fuel,
  "chevron": Fuel,
  "bp": Fuel,
  "mobil": Fuel,
  "gas": Fuel,
  "fuel": Fuel,
  "station": Fuel,

  // Coffee shops
  "starbucks": Coffee,
  "dunkin": Coffee,
  "coffee": Coffee,
  "cafe": Coffee,
  "espresso": Coffee,

  // Restaurants
  "mcdonald": Utensils,
  "burger": Utensils,
  "pizza": Utensils,
  "restaurant": Utensils,
  "diner": Utensils,
  "bistro": Utensils,
  "grill": Utensils,
  "kitchen": Utensils,
  "bar": Utensils,
  "pub": Utensils,

  // Transportation
  "uber": Car,
  "lyft": Car,
  "taxi": Car,
  "parking": Car,
  "metro": Car,
  "bus": Car,
  "train": Car,

  // Utilities
  "electric": Zap,
  "power": Zap,
  "utility": Zap,
  "internet": Wifi,
  "broadband": Wifi,
  "phone": Phone,
  "mobile": Phone,
  "wireless": Phone,

  // Entertainment
  "netflix": Gamepad2,
  "spotify": Music,
  "apple music": Music,
  "gaming": Gamepad2,
  "steam": Gamepad2,
  "xbox": Gamepad2,
  "playstation": Gamepad2,
  "movie": Camera,
  "cinema": Camera,
  "theater": Camera,

  // Clothing
  "nike": Shirt,
  "adidas": Shirt,
  "clothing": Shirt,
  "fashion": Shirt,
  "apparel": Shirt,
  "shoes": Shirt,

  // Health & Medical
  "pharmacy": Heart,
  "cvs": Heart,
  "walgreens": Heart,
  "hospital": Heart,
  "medical": Heart,
  "doctor": Heart,
  "dentist": Heart,

  // Travel
  "airline": Plane,
  "hotel": Building,
  "airbnb": Home,
  "booking": Building,
  "travel": Plane,

  // Financial
  "bank": Building,
  "atm": CreditCard,
  "credit": CreditCard,
  "loan": DollarSign,
  "investment": DollarSign,

  // Education
  "school": BookOpen,
  "university": BookOpen,
  "college": BookOpen,
  "education": BookOpen,
  "library": BookOpen,

  // Gifts & Shopping
  "amazon": Gift,
  "ebay": Gift,
  "gift": Gift,
  "shopping": Gift,
};

export function getStoreIcon(description: string, location?: string): any {
  const searchText = `${description} ${location || ""}`.toLowerCase();
  
  // Check for matches in the store icon map
  for (const [key, Icon] of Object.entries(storeIconMap)) {
    if (searchText.includes(key)) {
      return Icon;
    }
  }
  
  // Default fallback based on common patterns
  if (searchText.includes("pay") || searchText.includes("bill")) {
    return CreditCard;
  }
  if (searchText.includes("deposit") || searchText.includes("salary") || searchText.includes("income")) {
    return DollarSign;
  }
  if (searchText.includes("transfer")) {
    return CreditCard;
  }
  
  // Final fallback
  return ShoppingCart;
}

export function StoreIcon({ description, location, className = "w-4 h-4" }: { 
  description: string; 
  location?: string; 
  className?: string; 
}) {
  const IconComponent = getStoreIcon(description, location);
  return <IconComponent className={className} />;
}