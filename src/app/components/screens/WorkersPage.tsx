import { useState, useEffect, useRef } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Search,
  Star,
  MapPin,
  Clock,
  Filter,
  CheckCircle,
  Phone,
  AlertCircle,
  Loader2,
  Calendar,
  User,
  FileText,
  Check,
  X,
  ChevronDown,
} from "lucide-react";
import { api, Worker, Service, getWorkerProfileImage } from "../../../api";
import CitySelectorModal from "../ui/CitySelectorModal";
import DataPagination from "../ui/DataPagination";

interface WorkersPageProps {
  onNavigate: (page: string) => void;
}

const DEFAULT_CATEGORIES = ["All", "Electrician", "Plumber", "Gardener", "Carpenter", "Painter", "Labour"];
const SORT_OPTIONS = ["Top Rated", "Lowest Price", "Highest Price", "Most Reviews", "Nearest"];
const AVAILABILITY = ["Any", "Available Now", "Available Today"];

export default function WorkersPage({ onNavigate }: WorkersPageProps) {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSort, setSelectedSort] = useState("Top Rated");
  const [selectedAvailability, setSelectedAvailability] = useState("Any");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const hasInitialFetch = useRef(false);
  const [bookedWorker, setBookedWorker] = useState<string | number | null>(null);
  const [workersPage, setWorkersPage] = useState(1);
  const workersItemsPerPage = 6;

  // City Selection State
  const [selectedCity, setSelectedCity] = useState(() => localStorage.getItem("selectedCity") || "");
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);

  const normalize = (value: string) => String(value || "").toLowerCase().trim();

  const getWorkerCity = (worker: Worker) =>
    (worker as any).city ||
    (worker as any).location ||
    (worker as any).addressCity ||
    (worker as any).serviceCity ||
    (worker as any).workCity ||
    "";

  // Booking Modal State
  const [selectedWorkerForBooking, setSelectedWorkerForBooking] = useState<Worker | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Form Fields
  const [formCustomerName, setFormCustomerName] = useState("");
  const [formCustomerPhone, setFormCustomerPhone] = useState("");
  const [formCustomerAddress, setFormCustomerAddress] = useState("");
  const [formBookingDate, setFormBookingDate] = useState("");
  const [formBookingTime, setFormBookingTime] = useState("");
  const [formNotes, setFormNotes] = useState("");

  // Validation
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(searchQuery); setWorkersPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const fetchWorkers = async () => {
      try {
        if (!hasInitialFetch.current) setLoading(true);
        setError(null);
        const params: Record<string, string> = {};
        if (selectedCategory !== "All") params.category = selectedCategory;
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (selectedAvailability !== "Any") params.availability = selectedAvailability;
        const res = await api.getPublicWorkers(Object.keys(params).length > 0 ? params : undefined);
        setWorkers(res?.data || []);
      } catch (err: any) {
        console.error("Error fetching workers:", err);
        setError(err.message || "Failed to load workers");
      } finally {
        if (!hasInitialFetch.current) {
          hasInitialFetch.current = true;
          setLoading(false);
        }
      }
    };
    const fetchServices = async () => {
      try {
        const data = await api.getPublicServices();
        const list = data && data.services ? data.services : (Array.isArray(data) ? data : null);
        if (list && list.length > 0) {
          setCategories(["All", ...list.map((s: Service) => s.name).filter(Boolean) as string[]]);
        }
      } catch {
        // keep default categories
      }
    };
    setWorkersPage(1);
    fetchWorkers();
    fetchServices();
  }, [selectedCategory, selectedAvailability, debouncedSearch]);


  const getInitials = (name: string) => {
    if (!name) return "";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0] ? parts[0].slice(0, 2).toUpperCase() : "";
  };

  const getAvatarColor = (name: string) => {
    const colors = [
      "bg-indigo-500",
      "bg-teal-500",
      "bg-emerald-500",
      "bg-amber-500",
      "bg-rose-500",
      "bg-blue-500",
      "bg-slate-500",
      "bg-purple-500"
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  const safeWorkers = Array.isArray(workers) ? workers : [];

  const workersFilteredByCity = selectedCity
    ? safeWorkers.filter(
        (worker) => normalize(getWorkerCity(worker)) === normalize(selectedCity)
      )
    : safeWorkers;

  const sorted = [...workersFilteredByCity].sort((a, b) => {
    if (selectedSort === "Top Rated") {
      return (b.rating || 0) - (a.rating || 0);
    }
    if (selectedSort === "Lowest Price") {
      return (a.hourlyRate || 0) - (b.hourlyRate || 0);
    }
    if (selectedSort === "Highest Price") {
      return (b.hourlyRate || 0) - (a.hourlyRate || 0);
    }
    if (selectedSort === "Most Reviews") {
      return (b.reviews || 0) - (a.reviews || 0);
    }
    if (selectedSort === "Nearest") {
      const getDist = (w: any) => {
        if (!w.distance) return 999;
        const val = parseFloat(w.distance);
        return isNaN(val) ? 999 : val;
      };
      return getDist(a) - getDist(b);
    }
    return 0;
  });

  useEffect(() => {
    const tp = Math.max(1, Math.ceil(sorted.length / workersItemsPerPage));

    if (workersPage > tp) {
      setWorkersPage(1);
    }
  }, [sorted.length, workersPage, workersItemsPerPage]);

  const handleBookClick = (worker: Worker, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedWorkerForBooking(worker);
    setIsBookingModalOpen(true);
    setBookingSuccess(false);
    setBookingError(null);
    setValidationErrors({});

    // Reset date/time/notes/address
    setFormBookingDate("");
    setFormBookingTime("");
    setFormNotes("");
    setFormCustomerAddress("");

    // Prepopulate user details if they exist in localStorage
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setFormCustomerName(user.name || "");
        setFormCustomerPhone(user.phone || "");
      } catch {
        setFormCustomerName("");
        setFormCustomerPhone("");
      }
    } else {
      setFormCustomerName("");
      setFormCustomerPhone("");
    }
  };

  const handleCall = (phone: string | undefined, workerName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!phone) {
      alert("Phone number not available");
      return;
    }
    const cleanPhone = String(phone).replace(/\s+/g, "");
    window.location.href = `tel:${cleanPhone}`;
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookingSubmitting) return; // Prevent duplicate entries on double clicks

    const errors: Record<string, string> = {};
    if (!formCustomerName.trim()) errors.name = "Customer name is required";
    if (!formCustomerPhone.trim()) errors.phone = "Customer phone number is required";
    if (!formCustomerAddress.trim()) errors.address = "Service address/location is required";
    if (!formBookingDate) errors.date = "Service date is required";
    if (!formBookingTime) errors.time = "Service time is required";

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    setBookingSubmitting(true);
    setBookingError(null);

    try {
      const selectedWorker = selectedWorkerForBooking;
      if (!selectedWorker) throw new Error("No worker selected");

      const workerId = selectedWorker._id || selectedWorker.id;
      const workerName = selectedWorker.name;
      const categoryName = typeof selectedWorker.category === 'string' ? selectedWorker.category : selectedWorker.category?.name || "General";
      const workerPhone = selectedWorker.phone || "";
      const workerRate = selectedWorker.hourlyRate || 0;

      const payload = {
        workerId,
        workerName,
        workerService: categoryName,
        workerPhone,
        workerRate,
        customerName: formCustomerName.trim(),
        customerPhone: formCustomerPhone.trim(),
        customerAddress: formCustomerAddress.trim(),
        bookingDate: formBookingDate,
        bookingTime: formBookingTime,
        notes: formNotes.trim(),
        status: "Pending",
        createdAt: new Date().toISOString()
      };

      await api.createBooking(payload);

      setBookingSuccess(true);

      // Update local booked state for card micro-interaction
      setBookedWorker(workerId);
      setTimeout(() => setBookedWorker(null), 3000);

      // Close modal after successful confirmation
      setTimeout(() => {
        setIsBookingModalOpen(false);
        setSelectedWorkerForBooking(null);
      }, 1500);

    } catch (err: any) {
      console.error("Booking creation failed:", err);
      setBookingError(err.message || "Failed to create booking. Please try again.");
    } finally {
      setBookingSubmitting(false);
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-muted/20 flex flex-col items-center justify-center py-20">
        <Loader2 className="animate-spin text-blue-600 mb-4" size={40} />
        <p className="text-muted-foreground text-sm font-medium">Loading workers...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-muted/20 flex flex-col items-center justify-center py-20 px-4 text-center">
        <AlertCircle size={40} className="text-red-500 mb-3" />
        <p className="text-foreground font-semibold text-lg">Failed to load workers</p>
        <p className="text-muted-foreground text-sm mt-1 max-w-md">{error}</p>
        <Button onClick={() => window.location.reload()} className="mt-4 bg-blue-600 hover:bg-blue-700 text-white">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20">
      {/* Page Header */}
      <div className="bg-white border-b border-border px-6 py-5">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-xl font-semibold text-foreground mb-4">Find Workers Near You</h1>
          <div className="flex gap-3 items-center">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="workers-search"
                placeholder="Search by name or service..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-sm bg-muted/50 border-border"
              />
            </div>
            <Button id="filter-btn" variant="outline" size="sm" className="flex items-center gap-1.5 shrink-0">
              <Filter size={14} />
              Filters
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Filters Row */}
        <div className="flex flex-wrap gap-3 mb-6">
          {/* Category Filter */}
          <div className="flex gap-2 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                id={`cat-filter-${(cat || "").toLowerCase()}`}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedCategory === cat
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-foreground border-border hover:border-blue-300"
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex gap-2 ml-auto">
            {/* Availability */}
            <select
              id="availability-filter"
              value={selectedAvailability}
              onChange={(e) => setSelectedAvailability(e.target.value)}
              className="text-xs border border-border rounded-lg px-3 py-1.5 bg-white text-foreground cursor-pointer outline-none"
            >
              {AVAILABILITY.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            {/* Sort */}
            <select
              id="sort-filter"
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value)}
              className="text-xs border border-border rounded-lg px-3 py-1.5 bg-white text-foreground cursor-pointer outline-none"
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {/* Clear */}
            <button
              id="clear-filters"
              onClick={() => {
                setSelectedCategory("All");
                setSearchQuery("");
                setDebouncedSearch("");
                setSelectedAvailability("Any");
                setSelectedSort("Top Rated");
                setWorkersPage(1);
              }}
              className="text-xs border border-border rounded-lg px-3 py-1.5 bg-white text-muted-foreground hover:bg-muted transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {/* City Selector Banner */}
        <div className="mb-5 p-3 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-sm">
            <MapPin size={16} className="text-amber-600 shrink-0" />
            {selectedCity ? (
              <span className="text-slate-800 font-medium">
                Showing workers in:{" "}
                <span className="font-bold text-amber-700">{selectedCity}</span>
              </span>
            ) : (
              <span className="text-slate-600">
                No city selected — showing all workers
              </span>
            )}
          </div>
          <Button
            id="change-city-btn"
            variant="outline"
            size="sm"
            onClick={() => setIsCityModalOpen(true)}
            className="border-amber-300 text-amber-700 hover:bg-amber-100 text-xs h-8 flex items-center gap-1"
          >
            <MapPin size={12} />
            {selectedCity ? "Change City" : "Select City"}
          </Button>
        </div>

        {(() => {
          const safeSorted = Array.isArray(sorted) ? sorted : [];
          const wpTotal = Math.max(1, Math.ceil(safeSorted.length / workersItemsPerPage));
          const wpStart = (workersPage - 1) * workersItemsPerPage;
          const paginatedSorted = safeSorted.slice(wpStart, wpStart + workersItemsPerPage);

          return (
            <>
              {/* Results Count */}
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">
                  Showing <span className="font-semibold text-foreground">{safeSorted.length > 0 ? `${wpStart + 1}–${Math.min(wpStart + workersItemsPerPage, safeSorted.length)}` : '0'}</span> of{" "}
                  <span className="font-semibold text-foreground">{safeSorted.length}</span> workers
                  {selectedCategory !== "All" && ` in ${selectedCategory}`}
                </p>
              </div>

              {/* Worker Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {paginatedSorted.map((worker) => {
                  const workerId = worker._id || worker.id || "";
                  const isWorkerAvailable = worker.isAvailable !== undefined ? worker.isAvailable : true;
                  const categoryName = typeof worker.category === 'string' ? worker.category : worker.category?.name || "General";
                  const initials = worker.avatar || getInitials(worker.name);
                  const avatarColor = worker.avatarColor || getAvatarColor(worker.name);
                  const rating = worker.rating !== undefined ? worker.rating : 5.0;
                  const reviews = worker.reviews !== undefined ? worker.reviews : 0;
                  const jobs = worker.jobsCompleted !== undefined ? worker.jobsCompleted : (worker.jobs !== undefined ? worker.jobs : 0);
                  const location = worker.address || worker.location || "Mumbai";
                  const distance = worker.distance || "Near you";
                  const experience = worker.experience || "1+ yrs";
                  const hourlyRate = worker.hourlyRate || 250;
                  const isVerified = worker.verificationStatus === 'approved' || worker.verified;

                  return (
                    <div
                      key={workerId}
                      className="bg-white border border-border rounded-xl p-5 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
                    >
                      {/* Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <img
                              src={getWorkerProfileImage(worker)}
                              alt={worker.name}
                              className="w-11 h-11 rounded-full object-cover border border-blue-200 bg-blue-50"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`;
                              }}
                            />
                            {isVerified && (
                              <CheckCircle
                                size={14}
                                className="absolute -bottom-0.5 -right-0.5 text-blue-500 fill-white"
                              />
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-foreground leading-tight">{worker.name}</div>
                            <div className="text-xs text-muted-foreground">{categoryName}</div>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-xs shrink-0 ${isWorkerAvailable
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}
                        >
                          {isWorkerAvailable ? "● Available" : "○ Busy"}
                        </Badge>
                      </div>

                      {/* Rating */}
                      <div className="flex items-center gap-1 mb-2">
                        <Star size={12} className="text-amber-400 fill-amber-400" />
                        <span className="text-sm font-semibold">{rating}</span>
                        <span className="text-xs text-muted-foreground">({reviews})</span>
                        <span className="text-xs text-muted-foreground ml-1">· {jobs} jobs</span>
                      </div>

                      {/* Info */}
                      <div className="space-y-1 mb-4">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin size={11} className="shrink-0" />
                          <span>{location}</span>
                          <span className="text-blue-600 font-medium">({distance})</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock size={11} className="shrink-0" />
                          <span>{experience} experience</span>
                        </div>
                      </div>

                      {/* Price + Actions */}
                      <div className="border-t border-border pt-3 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-foreground">₹{hourlyRate}</span>
                          <span className="text-muted-foreground text-xs">/hr</span>
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            id={`call-worker-${workerId}`}
                            variant="outline"
                            size="sm"
                            className={`h-7 w-7 p-0 ${!worker.phone ? "opacity-50" : ""}`}
                            title={worker.phone ? `Call ${worker.name}` : "Phone number not available"}
                            onClick={(e) => handleCall(worker.phone, worker.name, e)}
                          >
                            <Phone size={12} />
                          </Button>
                          <Button
                            id={`book-worker-${workerId}`}
                            size="sm"
                            className={`h-7 px-3 text-xs transition-all ${bookedWorker === workerId
                              ? "bg-green-600 hover:bg-green-600"
                              : "bg-blue-600 hover:bg-blue-700"
                              } text-white`}
                            onClick={(e) => handleBookClick(worker, e)}
                            disabled={!isWorkerAvailable}
                          >
                            {bookedWorker === workerId ? (
                              <span className="flex items-center gap-1">
                                <CheckCircle size={10} /> Booked!
                              </span>
                            ) : (
                              "Book"
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {sorted.length === 0 && (
                <div className="text-center py-16 text-muted-foreground">
                  <MapPin size={40} className="mx-auto mb-3 opacity-30" />
                  {selectedCity ? (
                    <>
                      <p className="font-medium">No workers available in this city yet.</p>
                      <p className="text-sm mt-1">
                        Try selecting a different city or check back later.
                      </p>
                      <Button
                        id="change-city-empty-btn"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsCityModalOpen(true)}
                        className="mt-4 border-amber-300 text-amber-700 hover:bg-amber-50 text-xs"
                      >
                        <MapPin size={12} className="mr-1" />
                        Change City
                      </Button>
                    </>
                  ) : (
                    <>
                      <Search size={40} className="mx-auto mb-3 opacity-30" />
                      <p className="font-medium">No workers found</p>
                      <p className="text-sm mt-1">Try changing the filters or search query</p>
                    </>
                  )}
                </div>
              )}

              {paginatedSorted.length > 0 && (
                <DataPagination
                  currentPage={workersPage}
                  totalPages={wpTotal}
                  total={safeSorted.length}
                  itemsPerPage={workersItemsPerPage}
                  onPageChange={setWorkersPage}
                />
              )}
            </>
          );
        })()}
      </div>

      {/* Booking Dialog Modal */}
      <Dialog open={isBookingModalOpen} onOpenChange={setIsBookingModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[95vh] overflow-y-auto bg-white border border-blue-100 rounded-2xl shadow-xl p-0">
          {/* Modal Header banner */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-5 text-white relative">
            <DialogHeader className="text-left">
              <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-200" />
                Book Service Professional
              </DialogTitle>
              <DialogDescription className="text-blue-100 text-xs">
                Fill details below to send a service request to the professional.
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={handleBookingSubmit} className="p-6 space-y-4">
            {/* Selected Worker Info Card */}
            {selectedWorkerForBooking && (
              <div className="flex items-center gap-3 p-3 bg-muted/40 border border-border rounded-xl">
                <img
                  src={getWorkerProfileImage(selectedWorkerForBooking)}
                  alt={selectedWorkerForBooking.name}
                  className="w-12 h-12 rounded-full object-cover border border-blue-100 bg-blue-50"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`;
                  }}
                />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-foreground truncate">
                    {selectedWorkerForBooking.name}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {typeof selectedWorkerForBooking.category === 'string'
                      ? selectedWorkerForBooking.category
                      : selectedWorkerForBooking.category?.name || "Professional"}
                  </div>
                  <div className="flex gap-2 items-center mt-1">
                    <span className="text-xs font-bold text-blue-600">₹{selectedWorkerForBooking.hourlyRate || 250}/hr</span>
                    <span className="text-[10px] text-muted-foreground">•</span>
                    <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                      <MapPin className="w-2.5 h-2.5" />
                      {selectedWorkerForBooking.address || selectedWorkerForBooking.city || "Mumbai"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Error / Success messages */}
            {bookingError && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span className="flex-1 font-medium">{bookingError}</span>
              </div>
            )}

            {bookingSuccess && (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-700 font-medium">
                <CheckCircle size={15} className="shrink-0" />
                <span>Booking created successfully!</span>
              </div>
            )}

            {/* Fields */}
            <div className="space-y-3.5">
              {/* Customer Name */}
              <div className="space-y-1.5">
                <Label htmlFor="cust-name" className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <User className="w-3 h-3 text-blue-600" /> Customer Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cust-name"
                  placeholder="Enter your full name"
                  value={formCustomerName}
                  onChange={(e) => setFormCustomerName(e.target.value)}
                  className={`h-9 border-border bg-white text-sm focus-visible:ring-1 focus-visible:ring-blue-600 ${validationErrors.name ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  disabled={bookingSubmitting || bookingSuccess}
                />
                {validationErrors.name && (
                  <p className="text-[10px] text-red-500 font-medium flex items-center gap-0.5 mt-0.5">
                    <AlertCircle className="w-2.5 h-2.5" /> {validationErrors.name}
                  </p>
                )}
              </div>

              {/* Customer Phone */}
              <div className="space-y-1.5">
                <Label htmlFor="cust-phone" className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <Phone className="w-3 h-3 text-blue-600" /> Customer Phone Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cust-phone"
                  placeholder="Enter your phone number"
                  value={formCustomerPhone}
                  onChange={(e) => setFormCustomerPhone(e.target.value)}
                  className={`h-9 border-border bg-white text-sm focus-visible:ring-1 focus-visible:ring-blue-600 ${validationErrors.phone ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  disabled={bookingSubmitting || bookingSuccess}
                />
                {validationErrors.phone && (
                  <p className="text-[10px] text-red-500 font-medium flex items-center gap-0.5 mt-0.5">
                    <AlertCircle className="w-2.5 h-2.5" /> {validationErrors.phone}
                  </p>
                )}
              </div>

              {/* Customer Location/Address */}
              <div className="space-y-1.5">
                <Label htmlFor="cust-address" className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-blue-600" /> Service Address / Location <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cust-address"
                  placeholder="Enter service location or full address"
                  value={formCustomerAddress}
                  onChange={(e) => setFormCustomerAddress(e.target.value)}
                  className={`h-9 border-border bg-white text-sm focus-visible:ring-1 focus-visible:ring-blue-600 ${validationErrors.address ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  disabled={bookingSubmitting || bookingSuccess}
                />
                {validationErrors.address && (
                  <p className="text-[10px] text-red-500 font-medium flex items-center gap-0.5 mt-0.5">
                    <AlertCircle className="w-2.5 h-2.5" /> {validationErrors.address}
                  </p>
                )}
              </div>

              {/* Date + Time Row */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="book-date" className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-blue-600" /> Service Date <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="book-date"
                    type="date"
                    value={formBookingDate}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setFormBookingDate(e.target.value)}
                    className={`h-9 border-border bg-white text-sm focus-visible:ring-1 focus-visible:ring-blue-600 ${validationErrors.date ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    disabled={bookingSubmitting || bookingSuccess}
                  />
                  {validationErrors.date && (
                    <p className="text-[10px] text-red-500 font-medium flex items-center gap-0.5 mt-0.5">
                      <AlertCircle className="w-2.5 h-2.5" /> {validationErrors.date}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="book-time" className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-600" /> Service Time <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="book-time"
                    type="time"
                    value={formBookingTime}
                    onChange={(e) => setFormBookingTime(e.target.value)}
                    className={`h-9 border-border bg-white text-sm focus-visible:ring-1 focus-visible:ring-blue-600 ${validationErrors.time ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    disabled={bookingSubmitting || bookingSuccess}
                  />
                  {validationErrors.time && (
                    <p className="text-[10px] text-red-500 font-medium flex items-center gap-0.5 mt-0.5">
                      <AlertCircle className="w-2.5 h-2.5" /> {validationErrors.time}
                    </p>
                  )}
                </div>
              </div>

              {/* Notes (Optional) */}
              <div className="space-y-1.5">
                <Label htmlFor="book-notes" className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <FileText className="w-3 h-3 text-blue-600" /> Notes / Problem Description <span className="text-muted-foreground/60 text-[10px] font-normal">(optional)</span>
                </Label>
                <Textarea
                  id="book-notes"
                  placeholder="Describe your issue or specify any instructions..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="min-h-[70px] border-border bg-white text-sm focus-visible:ring-1 focus-visible:ring-blue-600"
                  disabled={bookingSubmitting || bookingSuccess}
                />
              </div>
            </div>

            {/* Actions Footer */}
            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsBookingModalOpen(false)}
                disabled={bookingSubmitting}
                className="h-9 px-4 text-xs font-medium border-border text-muted-foreground hover:bg-muted"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={bookingSubmitting || bookingSuccess}
                className="h-9 px-5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white min-w-[120px]"
              >
                {bookingSubmitting ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 size={13} className="animate-spin" />
                    Booking...
                  </span>
                ) : bookingSuccess ? (
                  "Booked!"
                ) : (
                  "Confirm Booking"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* City Selector Modal */}
      <CitySelectorModal
        open={isCityModalOpen}
        onOpenChange={setIsCityModalOpen}
        onSelectCity={(city) => {
          setSelectedCity(city);
          localStorage.setItem("selectedCity", city);
          setWorkersPage(1);
        }}
        selectedCity={selectedCity}
      />
    </div>
  );
}

