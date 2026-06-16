import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Skeleton } from "../ui/skeleton";
import { api, getWorkerProfileImage, type Service } from "../../../api";
import { WorkersCarousel } from "../ui/WorkersCarousel";
import CitySelectorModal from "../ui/CitySelectorModal";
import {
  Search,
  Star,
  MapPin,
  Clock,
  ChevronRight,
  Wrench,
  Leaf,
  Hammer,
  Zap,
  Droplets,
  Truck,
  Shield,
  CheckCircle,
  Users,
} from "lucide-react";

interface HomePageProps {
  onNavigate: (page: string) => void;
}

const AVATAR_COLORS = [
  "bg-indigo-500",
  "bg-teal-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-blue-500",
  "bg-slate-500",
  "bg-purple-500",
];

const getInitials = (name = "") => {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

const STATS = [
  { label: "Verified Workers", value: "2,400+" },
  { label: "Successful Bookings", value: "18,000+" },
  { label: "Cities Covered", value: "42" },
  { label: "Customer Rating", value: "4.8*" },
];

export default function HomePage({ onNavigate }: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [topWorkers, setTopWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [browseServices, setBrowseServices] = useState<Service[]>([]);
  const [browseWorkers, setBrowseWorkers] = useState<any[]>([]);
  const [browseLoading, setBrowseLoading] = useState(true);
  const [browseError, setBrowseError] = useState("");
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchTopWorkers = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await api.getTopRatedWorkers();
        if (!cancelled) {
          console.log("[TopRatedWorkers] Loaded", res.workers?.length, "workers");
          setTopWorkers(res.workers || []);
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error("[TopRatedWorkers] Error:", err.message);
          setError(err.message || "Failed to load top rated workers");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchTopWorkers();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchBrowseData = async () => {
      try {
        setBrowseLoading(true);
        setBrowseError("");
        const [servicesRes, workersRes] = await Promise.all([
          api.getPublicServices(),
          api.getPublicWorkers()
        ]);
        if (!cancelled) {
          const servicesList = servicesRes?.services || [];
          const workersList = workersRes?.data || (Array.isArray(workersRes) ? workersRes : []);
          setBrowseServices(servicesList);
          setBrowseWorkers(workersList);
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error("Browse by Service fetch error:", err);
          setBrowseError("Unable to load services right now.");
        }
      } finally {
        if (!cancelled) setBrowseLoading(false);
      }
    };
    fetchBrowseData();
    return () => { cancelled = true; };
  }, []);

  const getServiceMeta = (name: string) => {
    const lower = (name || "").toLowerCase();
    if (lower.includes("repair") || lower.includes("maintenance"))
      return { icon: Wrench, color: "bg-orange-100 text-orange-600" };
    if (lower.includes("garden") || lower.includes("lawn"))
      return { icon: Leaf, color: "bg-green-100 text-green-600" };
    if (lower.includes("construction") || lower.includes("carpent"))
      return { icon: Hammer, color: "bg-yellow-100 text-yellow-600" };
    if (lower.includes("electric"))
      return { icon: Zap, color: "bg-blue-100 text-blue-600" };
    if (lower.includes("plumb") || lower.includes("pipe"))
      return { icon: Droplets, color: "bg-cyan-100 text-cyan-600" };
    if (lower.includes("moving") || lower.includes("labour") || lower.includes("labor") || lower.includes("truck"))
      return { icon: Truck, color: "bg-purple-100 text-purple-600" };
    return { icon: Wrench, color: "bg-gray-100 text-gray-600" };
  };

  const getActiveWorkerCount = (serviceName: string) => {
    const safeServiceName = (serviceName || "").toLowerCase();
    return browseWorkers.filter((worker) => {
      const categoryName = typeof worker.category === "object" && worker.category?.name
        ? worker.category.name
        : worker.category || "";
      return (categoryName || "").toLowerCase() === safeServiceName;
    }).length;
  };

  const activeServices = browseServices.filter(s => s.status !== "inactive");

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFDF5] via-[#FFF8E1] to-[#FFEFC2]">
      {/* Hero Section */}

      <section className="relative bg-gradient-to-br from-[#FFF8DB] via-[#FFE29A] to-[#F6B73C] text-slate-950 overflow-hidden">
        {/* Enhanced background glow effects */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-amber-500 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-yellow-700 rounded-full blur-[100px]" />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-orange-500 rounded-full blur-[100px]" />
        </div>

        {/* Subtle dot pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)", backgroundSize: "32px 32px" }}
        />

        <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-20 lg:py-28">
          <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left Column: Content */}
            <div className="space-y-6 md:space-y-8">
              <Badge className="bg-blue-600/20 text-black border-blue-500/30 text-xs px-3 py-1.5 rounded-full">
                India's #1 Worker Booking Platform
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-slate-950 drop-shadow-sm">
                Find Local Workers
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-orange-700 to-yellow-800"> Near You </span>
                Instantly
              </h1>

              <p className="text-lg sm:text-xl text-slate-800 leading-relaxed max-w-xl font-medium">
                Connect with verified blue-collar professionals for plumbing, electrical, gardening,
                construction and more. Real-time tracking, transparent pricing.
              </p>

              {/* Premium Search Bar */}
              <div className="flex flex-col sm:flex-row gap-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-1.5 shadow-2xl shadow-blue-900/30">
                <div className="flex items-center gap-3 flex-1 px-4 py-2.5">
                  <Search className="text-slate-400 shrink-0" size={20} />
                  <input
                    id="hero-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search for electrician, plumber, gardener..."
                    className="flex-1 text-white text-base outline-none bg-transparent placeholder:text-slate-400 focus-visible:ring-0"
                    aria-label="Search for workers by skill or category"
                  />
                </div>
                <Button
                  id="hero-search-btn"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-8 py-6 text-base font-semibold shadow-lg shadow-blue-600/30 w-full sm:w-auto transition-all duration-200 hover:shadow-blue-600/50 hover:scale-[1.02]"
                  onClick={() => onNavigate("workers")}
                >
                  Search
                </Button>
              </div>

              {/* Popular Services as Clickable Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-black text-sm">Popular:</span>
                {["Electrician", "Plumber", "Carpenter", "Painter", "Gardener"].map((service) => (
                  <button
                    key={service}
                    onClick={() => onNavigate("workers")}
                    className="text-xs px-3.5 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 text-black hover:text-black border border-white/10 hover:border-white/30 transition-all duration-200 cursor-pointer"
                  >
                    {service}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column: Premium Stats Card */}
            <div className="hidden md:block relative">
              <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 lg:p-8 shadow-2xl shadow-black/20">
                {/* Decorative orbs */}
                <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-500/30 rounded-full blur-2xl" />
                <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-purple-500/30 rounded-full blur-2xl" />

                <div className="relative space-y-6">
                  {/* Main stat feature */}
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                      <Users size={24} className="text-black" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-black">{STATS[0].value}</div>
                      <div className="text-black text-sm font-medium">{STATS[0].label}</div>
                    </div>
                  </div>

                  {/* Mini stats grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/5 rounded-2xl p-4 hover:bg-white/10 transition-colors">
                      <div className="text-xl font-bold text-black">{STATS[1].value}</div>
                      <div className="text-black text-xs mt-0.5 font-medium">{STATS[1].label}</div>
                    </div>
                    <div className="bg-white/5 rounded-2xl p-4 hover:bg-white/10 transition-colors">
                      <div className="text-xl font-bold text-black">{STATS[3].value}</div>
                      <div className="text-black text-xs mt-0.5 font-medium">{STATS[3].label}</div>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-white/10" />

                  {/* Mini testimonial */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-lg">
                      AS
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-black">"Best platform ever!"</div>
                      <div className="flex items-center gap-1 text-xs text-black mt-0.5">
                        <Star size={12} className="text-amber-400 fill-amber-400 shrink-0" />
                        <span>5.0 <span className="hidden sm:inline">(230+ reviews)</span></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Local Workers Carousel Section */}
      <WorkersCarousel
        onCategoryClick={() => setIsCityModalOpen(true)}
        onHeadingClick={() => setIsCityModalOpen(true)}
      />

      {/* Trust Indicators */}
      <section className="relative bg-gradient-to-r from-amber-600 via-yellow-600 to-orange-600 text-slate-950">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[
              { icon: Shield, label: "Verified Workers", desc: "Background checked" },
              { icon: Clock, label: "Fast Booking", desc: "In under 2 minutes" },
              { icon: CheckCircle, label: "Transparent Pricing", desc: "No hidden charges" },
              { icon: MapPin, label: "Real-time Tracking", desc: "Live map updates" },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-center gap-3 justify-center md:justify-start">
                <div className="w-9 h-9 rounded-xl bg-white/35 flex items-center justify-center shrink-0 shadow-sm">
                  <Icon size={18} className="text-black" />
                </div>
                <div>
                  <div className="text-sm font-bold text-black-950">{label}</div>
                  <div className="text-xs text-black-900/80 font-medium">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Categories */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-semibold text-foreground">Browse by Service</h2>
            <p className="text-muted-foreground text-sm mt-1">Find the right professional for every job</p>
          </div>
          <Button
            id="view-all-categories-btn"
            variant="outline"
            size="sm"
            onClick={() => onNavigate("workers")}
            className="flex items-center gap-1"
          >
            View All <ChevronRight size={14} />
          </Button>
        </div>

        {browseLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <div key={s} className="flex flex-col items-center gap-3 p-5 rounded-xl border border-border bg-card">
                <Skeleton className="w-14 h-14 rounded-xl" />
                <div className="text-center">
                  <Skeleton className="h-4 w-24 mb-1" />
                  <Skeleton className="h-3 w-16 mx-auto" />
                </div>
              </div>
            ))}
          </div>
        ) : browseError ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground text-sm">{browseError}</p>
          </div>
        ) : activeServices.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground text-sm">No services available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {activeServices.filter(s => s && s.name).map((service) => {
              const serviceName = service.name;
              const count = getActiveWorkerCount(serviceName);
              const { icon: Icon, color } = getServiceMeta(serviceName);
              return (
                <button
                  key={service._id}
                  id={`category-${(serviceName || "").replace(/\s+/g, "-").toLowerCase()}`}
                  onClick={() => onNavigate("workers")}
                  className="group flex flex-col items-center gap-3 p-5 rounded-xl border border-border bg-card hover:shadow-md hover:border-blue-200 transition-all duration-200 cursor-pointer"
                >
                  <div className={`p-3 rounded-xl ${color} group-hover:scale-110 transition-transform`}>
                    <Icon size={22} />
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-medium text-foreground leading-tight">{serviceName}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{count} workers</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Workers */}
      <section className="bg-gradient-to-b from-[#FFF8E1] via-[#FFF3C4] to-[#FFE9A8] py-14">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Top Rated Workers</h2>
              <p className="text-muted-foreground text-sm mt-1">Handpicked professionals with excellent reviews</p>
            </div>
            <Button
              id="view-all-workers-btn"
              variant="outline"
              size="sm"
              onClick={() => onNavigate("workers")}
              className="flex items-center gap-1"
            >
              See All <ChevronRight size={14} />
            </Button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((s) => (
                <div key={s} className="bg-card border border-border rounded-xl p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-12 h-12 rounded-full" />
                      <div>
                        <Skeleton className="h-4 w-24 mb-1" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-28 mb-2" />
                  <Skeleton className="h-3 w-32 mb-1" />
                  <Skeleton className="h-3 w-24 mb-4" />
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-7 w-20 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground text-sm">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          ) : topWorkers.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground text-sm">No workers found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {topWorkers.map((worker, index) => {
                const categoryName =
                  typeof worker.category === "object" && worker.category?.name
                    ? worker.category.name
                    : worker.category || "";
                const location = worker.address || worker.city || "";
                const initials = worker.avatar || getInitials(worker.name);
                const avatarColor = worker.avatarColor || AVATAR_COLORS[index % AVATAR_COLORS.length];
                const isAvailable = worker.isAvailable ?? true;
                const expDisplay = worker.experience ? `${worker.experience}`.includes("yr") ? worker.experience : `${worker.experience} yrs` : "";

                return (
                  <div
                    key={worker._id}
                    className="bg-white border border-yellow-100 rounded-xl p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                    onClick={() => onNavigate("workers")}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getWorkerProfileImage(worker)}
                          alt={worker.name}
                          className="w-12 h-12 rounded-full object-cover border border-blue-200 bg-blue-50 shrink-0"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`;
                          }}
                        />
                        <div>
                          <div className="font-semibold text-sm text-foreground">{worker.name}</div>
                          <div className="text-xs text-muted-foreground">{categoryName}</div>
                        </div>
                      </div>
                      <Badge
                        className={`text-xs shrink-0 ${isAvailable
                          ? "bg-green-100 text-green-700 border-green-200"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        variant="outline"
                      >
                        {isAvailable ? "Available" : "Busy"}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 mb-2">
                      <Star size={12} className="text-amber-400 fill-amber-400" />
                      <span className="text-sm font-semibold">{worker.rating}</span>
                      <span className="text-xs text-muted-foreground">({worker.reviews} reviews)</span>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                      <MapPin size={11} />
                      <span>{location}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
                      <Clock size={11} />
                      <span>{expDisplay} experience</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-sm">
                        <span className="font-bold text-foreground">₹{worker.hourlyRate}</span>
                        <span className="text-muted-foreground text-xs">/hr</span>
                      </div>
                      <Button
                        id={`book-worker-${worker._id}`}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 h-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigate("workers");
                        }}
                      >
                        Book Now
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-semibold">How It Works</h2>
          <p className="text-muted-foreground text-sm mt-2">Book a professional in 3 simple steps</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              step: "01",
              title: "Search & Select",
              desc: "Browse verified workers by service type, location, and ratings. Compare profiles and pricing.",
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              step: "02",
              title: "Book Instantly",
              desc: "Choose your preferred time slot and confirm your booking in seconds. Get instant confirmation.",
              color: "text-purple-600",
              bg: "bg-purple-50",
            },
            {
              step: "03",
              title: "Track & Pay",
              desc: "Track your worker in real-time on the map. Pay securely after the job is done.",
              color: "text-green-600",
              bg: "bg-green-50",
            },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div
                className={`w-14 h-14 ${item.bg} ${item.color} rounded-2xl flex items-center justify-center font-bold text-xl mx-auto mb-4`}
              >
                {item.step}
              </div>
              <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust Badges */}
      <section className="bg-slate-900 text-white py-14">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-semibold">Why Choose WorkerBook?</h2>
            <p className="text-slate-400 text-sm mt-2">Built with trust, reliability, and your safety in mind</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: "Verified & Background Checked", desc: "Every worker undergoes thorough verification and background checks before joining our platform." },
              { icon: CheckCircle, title: "Satisfaction Guaranteed", desc: "Not happy with the work? We'll arrange a free redo or full refund. No questions asked." },
              { icon: Star, title: "Rated by Real Customers", desc: "Transparent reviews from real customers. Our rating system ensures you always get the best." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4">
                <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="text-blue-400" size={20} />
                </div>
                <div>
                  <div className="font-semibold text-sm mb-1">{title}</div>
                  <div className="text-slate-400 text-xs leading-relaxed">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="bg-gradient-to-r from-[#FFF8DB] via-[#FFE9A8] to-[#FFD36A] text-black py-12">

        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-2xl font-bold mb-3">Ready to find a skilled worker?</h2>
          <p className="text-black text-sm mb-6">Join thousands of happy customers across India</p>
          <div className="flex gap-3 justify-center">
            <Button
              id="cta-find-workers-btn"
              className="border border-white bg-blue-700 text-white hover:bg-blue-800"
              onClick={() => onNavigate("workers")}
            >
              Find Workers
            </Button>
            <Button
              id="cta-register-btn"
              variant="outline"
              className="border border-white bg-blue-700 text-white hover:bg-blue-800"
              onClick={() => onNavigate("register")}
            >
              Register as Worker
            </Button>
          </div>
        </div>
      </section>

      {/* City Selector Modal */}
      <CitySelectorModal
        open={isCityModalOpen}
        onOpenChange={setIsCityModalOpen}
        onSelectCity={(city) => {
          setSelectedCity(city);
          localStorage.setItem("selectedCity", city);
          onNavigate("workers");
        }}
        selectedCity={selectedCity}
      />
    </div>
  );
}
