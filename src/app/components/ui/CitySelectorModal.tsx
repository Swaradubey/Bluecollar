import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Input } from "./input";
import { indianCapitals } from "./indianCapitals";
import { Search, MapPin, X } from "lucide-react";

const normalize = (value: string) =>
  String(value || "").toLowerCase().trim();

interface CitySelectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectCity: (city: string) => void;
  selectedCity: string;
}

export default function CitySelectorModal({
  open,
  onOpenChange,
  onSelectCity,
  selectedCity,
}: CitySelectorModalProps) {
  const [citySearch, setCitySearch] = useState("");

  const filteredCities = useMemo(
    () =>
      indianCapitals.filter((city) =>
        normalize(city).includes(normalize(citySearch))
      ),
    [citySearch]
  );

  const handleSelect = (city: string) => {
    onSelectCity(city);
    onOpenChange(false);
    setCitySearch("");
  };

  const handleClose = () => {
    onOpenChange(false);
    setCitySearch("");
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col bg-white border-[#FDE68A] p-0 overflow-hidden">
        <div className="bg-gradient-to-r from-[#FFF8DB] via-[#FFE29A] to-[#F6B73C] px-6 py-5">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-600" />
              Choose Your City
            </DialogTitle>
            <p className="text-slate-700 text-sm mt-1">
              Select your city to find local workers near you
            </p>
          </DialogHeader>
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 rounded-full p-1 text-slate-600 hover:text-slate-900 hover:bg-white/30 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pt-4 pb-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search your city..."
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              className="pl-9 h-10 text-sm bg-muted/30 border-[#FDE68A] focus-visible:border-[#D97706]"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-2">
          {filteredCities.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <MapPin size={32} className="mx-auto mb-2 opacity-30" />
              <p className="font-medium">No cities found</p>
              <p className="text-xs mt-1">Try a different search term</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {filteredCities.map((city) => {
                const isSelected =
                  normalize(city) === normalize(selectedCity);
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleSelect(city)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium border transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? "bg-amber-100 border-amber-400 text-amber-900 shadow-sm"
                        : "bg-white border-[#FDE68A] text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:shadow-sm"
                    }`}
                  >
                    <MapPin
                      size={14}
                      className={
                        isSelected ? "text-amber-600" : "text-slate-400"
                      }
                    />
                    <span className="truncate">{city}</span>
                    {isSelected && (
                      <span className="ml-auto text-[10px] font-bold text-amber-600 bg-amber-200/50 px-1.5 py-0.5 rounded-full">
                        Selected
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
