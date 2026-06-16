import { useState, useEffect, useRef } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { ArrowLeft, MapPin, Navigation, Clock, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api } from "../../../api";
import socket from "../../../socket";

interface TrackingPageProps {
  bookingId: string;
  onNavigate: (page: string) => void;
}

interface TrackingData {
  success: boolean;
  tracking: {
    bookingId: string;
    status: string;
    worker: {
      _id?: string;
      name?: string;
      phone?: string;
      category?: { name: string };
      image?: string;
      avatar?: string;
    } | null;
    workerCurrentLocation: {
      latitude: number;
      longitude: number;
      updatedAt: string;
    } | null;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    service: string;
    bookingDate: string;
    bookingTime: string;
  };
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200" },
  verified: { label: "Verified", className: "bg-sky-50 text-sky-700 border-sky-200" },
  confirmed: { label: "Confirmed", className: "bg-blue-50 text-blue-700 border-blue-200" },
  "in progress": { label: "In Progress", className: "bg-purple-50 text-purple-700 border-purple-200" },
  completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-600 border-red-200" },
};

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "N/A";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
}

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const workerIcon = L.divIcon({
  className: "custom-worker-marker",
  html: `<div style="background:#D97706;color:white;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);font-size:16px;">🔧</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const locationIcon = L.divIcon({
  className: "custom-location-marker",
  html: `<div style="background:#3B82F6;color:white;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);font-size:16px;">📍</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

export default function BookingTrackingPage({ bookingId, onNavigate }: TrackingPageProps) {
  const [tracking, setTracking] = useState<TrackingData["tracking"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workerLocation, setWorkerLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [locationPermissionDenied, setLocationPermissionDenied] = useState(false);
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const workerMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!bookingId) return;

    const fetchTracking = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.getTrackingDetails(bookingId);
        setTracking(data.tracking);
        if (data.tracking.workerCurrentLocation) {
          setWorkerLocation({
            lat: data.tracking.workerCurrentLocation.latitude,
            lng: data.tracking.workerCurrentLocation.longitude,
          });
          setLastUpdated(data.tracking.workerCurrentLocation.updatedAt);
        }
      } catch (err: any) {
        setError(err.message || "Failed to load tracking details");
      } finally {
        setLoading(false);
      }
    };

    fetchTracking();
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId || !tracking) return;

    socket.emit("joinBookingRoom", { bookingId });

    socket.on("receiveWorkerLocation", (locationData: { workerId: string; latitude: number; longitude: number; updatedAt: string }) => {
      setWorkerLocation({ lat: locationData.latitude, lng: locationData.longitude });
      setLastUpdated(locationData.updatedAt);
    });

    return () => {
      socket.off("receiveWorkerLocation");
    };
  }, [bookingId, tracking]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    if (!tracking && !workerLocation) return;

    const defaultLat = workerLocation?.lat || 20.5937;
    const defaultLng = workerLocation?.lng || 78.9629;

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: false,
    }).setView([defaultLat, defaultLng], workerLocation ? 15 : 5);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    if (tracking?.customerAddress) {
      const geocoderUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(tracking.customerAddress)}`;
      fetch(geocoderUrl)
        .then((res) => res.json())
        .then((data) => {
          if (data && data.length > 0) {
            const { lat, lon } = data[0];
            const marker = L.marker([parseFloat(lat), parseFloat(lon)], { icon: locationIcon }).addTo(map);
            marker.bindPopup(`<b>Service Location</b><br/>${tracking.customerAddress}`);
            userMarkerRef.current = marker;
            if (workerLocation) {
              const bounds = L.latLngBounds(
                [parseFloat(lat), parseFloat(lon)],
                [workerLocation.lat, workerLocation.lng]
              );
              map.fitBounds(bounds, { padding: [50, 50] });
            }
          }
        })
        .catch(() => {});
    }

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [tracking, workerLocation]);

  useEffect(() => {
    if (!mapRef.current || !workerLocation) return;

    if (workerMarkerRef.current) {
      workerMarkerRef.current.setLatLng([workerLocation.lat, workerLocation.lng]);
    } else {
      const marker = L.marker([workerLocation.lat, workerLocation.lng], { icon: workerIcon }).addTo(mapRef.current);
      marker.bindPopup(`<b>Worker Location</b><br/>Lat: ${workerLocation.lat.toFixed(4)}, Lng: ${workerLocation.lng.toFixed(4)}`);
      workerMarkerRef.current = marker;

      if (!userMarkerRef.current) {
        mapRef.current.setView([workerLocation.lat, workerLocation.lng], 15);
      }
    }

    if (userMarkerRef.current) {
      const bounds = L.latLngBounds(
        userMarkerRef.current.getLatLng(),
        [workerLocation.lat, workerLocation.lng]
      );
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [workerLocation]);

  const handleRetry = () => {
    if (!bookingId) return;
    setLoading(true);
    setError(null);
    api.getTrackingDetails(bookingId)
      .then((data) => {
        setTracking(data.tracking);
        if (data.tracking.workerCurrentLocation) {
          setWorkerLocation({
            lat: data.tracking.workerCurrentLocation.latitude,
            lng: data.tracking.workerCurrentLocation.longitude,
          });
          setLastUpdated(data.tracking.workerCurrentLocation.updatedAt);
        }
      })
      .catch((err: any) => setError(err.message || "Failed to load tracking details"))
      .finally(() => setLoading(false));
  };

  const statusCfg = tracking ? (STATUS_CONFIG[tracking.status] || STATUS_CONFIG.pending) : null;

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFBEB] flex items-center justify-center">
        <div className="text-center">
          <Loader2 size={32} className="mx-auto mb-3 animate-spin text-[#D97706]" />
          <p className="text-sm text-[#6B7280] font-medium">Loading tracking details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFBEB] flex items-center justify-center">
        <div className="bg-white rounded-3xl shadow-2xl shadow-[#D4A017]/10 border border-[rgba(212,160,23,0.25)] p-8 max-w-md mx-4 text-center">
          <AlertCircle size={40} className="mx-auto mb-3 text-red-400" />
          <p className="text-sm font-medium text-[#374151] mb-1">Failed to load tracking</p>
          <p className="text-xs text-[#6B7280] mb-4">{error}</p>
          <div className="flex gap-2 justify-center">
            <Button onClick={handleRetry} size="sm" className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3">
              <RefreshCw size={12} className="mr-1" /> Retry
            </Button>
            <Button onClick={() => onNavigate("user-dashboard")} size="sm" variant="outline" className="text-xs h-8 px-3">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!tracking) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFBEB] flex items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-[#6B7280]">No tracking data found.</p>
          <Button onClick={() => onNavigate("user-dashboard")} size="sm" className="mt-3 bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const trackableStatuses = ["confirmed", "in progress"];
  const isTrackable = trackableStatuses.includes(tracking.status);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFBEB]">
      <div className="max-w-4xl mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <button
          onClick={() => onNavigate("user-dashboard")}
          className="flex items-center gap-1.5 text-sm text-[#6B7280] hover:text-[#111827] mb-4 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="bg-white rounded-3xl shadow-2xl shadow-[#D4A017]/10 border border-[rgba(212,160,23,0.25)] overflow-hidden">
          <div className="px-5 sm:px-7 pt-5 sm:pt-7 pb-4">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h1 className="text-lg font-bold text-[#1F2937]">Live Tracking</h1>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  #{tracking.bookingId.slice(-6).toUpperCase()} — {tracking.service || "Service"}
                </p>
              </div>
              {statusCfg && (
                <Badge variant="outline" className={`text-[10px] px-2.5 py-1 ${statusCfg.className}`}>
                  {statusCfg.label}
                </Badge>
              )}
            </div>

            {tracking.worker && (
              <div className="flex items-center gap-3 mb-4 bg-[#FFFCF5] rounded-xl border border-[rgba(212,160,23,0.2)] p-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {(tracking.worker.name || "W").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1F2937] truncate">{tracking.worker.name || "Worker"}</p>
                  <p className="text-xs text-[#6B7280]">
                    {tracking.worker.category?.name || tracking.service || "Professional"}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs mb-4">
              <div>
                <span className="text-[#6B7280]">Customer:</span>
                <span className="text-[#1F2937] ml-1">{tracking.customerName}</span>
              </div>
              <div>
                <span className="text-[#6B7280]">Date:</span>
                <span className="text-[#1F2937] ml-1">{formatDate(tracking.bookingDate)}</span>
              </div>
              <div>
                <span className="text-[#6B7280]">Time:</span>
                <span className="text-[#1F2937] ml-1">{tracking.bookingTime || "N/A"}</span>
              </div>
              <div>
                <span className="text-[#6B7280]">Address:</span>
                <span className="text-[#1F2937] ml-1 truncate">{tracking.customerAddress || "N/A"}</span>
              </div>
            </div>
          </div>

          <div className="relative border-t border-[#FDE68A]">
            <div ref={mapContainerRef} className="w-full h-[350px] sm:h-[450px]" />

            {!isTrackable && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                <div className="bg-white rounded-2xl shadow-lg border border-[#FDE68A] px-5 py-4 text-center max-w-xs mx-4">
                  <MapPin size={28} className="mx-auto mb-2 text-[#D97706]" />
                  <p className="text-sm font-medium text-[#374151]">
                    {tracking.status === "completed"
                      ? "This booking has been completed."
                      : tracking.status === "cancelled"
                      ? "This booking was cancelled."
                      : "Tracking is not available yet."}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1">
                    {tracking.status === "pending" || tracking.status === "verified"
                      ? "Tracking will be available once the booking is confirmed and the worker starts the job."
                      : ""}
                  </p>
                </div>
              </div>
            )}

            {locationPermissionDenied && (
              <div className="absolute top-3 left-3 right-3 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                Location permission is required for live tracking.
              </div>
            )}
          </div>

          <div className="px-5 sm:px-7 py-4 border-t border-[#FDE68A]">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                <Navigation size={14} className={workerLocation ? "text-green-500" : "text-[#D97706]"} />
                {workerLocation ? (
                  <span>
                    Worker location updated
                    {lastUpdated && (
                      <span className="ml-1">
                        <Clock size={10} className="inline mr-0.5" />
                        {formatTime(lastUpdated)}
                      </span>
                    )}
                  </span>
                ) : (
                  <span>Waiting for worker location...</span>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleRetry}
                  size="sm"
                  variant="outline"
                  className="text-xs h-7 px-2.5 border-[#FDE68A] text-[#6B7280] hover:text-[#111827]"
                >
                  <RefreshCw size={12} className="mr-1" />
                  Refresh
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
