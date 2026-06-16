import { useState, useEffect, useCallback } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import {
  TrendingUp,
  Users,
  Calendar,
  DollarSign,
  CheckCircle,
  Clock,
  XCircle,
  MoreHorizontal,
  ArrowUpRight,
  Star,
  MapPin,
  AlertCircle,
  LayoutDashboard,
  Briefcase,
  BookOpen,
  Wrench,
  Menu,
  X,
  LogOut,
  RefreshCw,
  Search,
  Download,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit,
  Trash2,
  Plus,
  Phone,
  Mail,
  IndianRupee,
  Filter,
  Loader2,
} from "lucide-react";
import { api, DashboardStats, MonthlyBooking, PendingWorker, AdminBooking, Worker, Category, getWorkerProfileImage } from "../../../api";
import socket from "../../../socket";
import AdminAddWorkerModal from "./AdminAddWorkerModal";
import AdminBookingsPage from "./AdminBookingsPage";
import AdminServicesPage from "./AdminServicesPage";
import DataPagination from "../ui/DataPagination";

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
  onSignOut?: () => void;
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200", icon: Clock },
  verified: { label: "Verified", className: "bg-sky-50 text-sky-700 border-sky-200", icon: CheckCircle },
  confirmed: { label: "Confirmed", className: "bg-blue-50 text-blue-700 border-blue-200", icon: Clock },
  "in progress": { label: "In Progress", className: "bg-purple-50 text-purple-700 border-purple-200", icon: TrendingUp },
  active: { label: "Active", className: "bg-blue-50 text-blue-700 border-blue-200", icon: Clock },
  completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-600 border-red-200", icon: XCircle },
};

const SIDEBAR_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "workers", label: "Workers", icon: Briefcase },
  { id: "bookings", label: "Bookings", icon: BookOpen },
  { id: "tracking", label: "Tracking", icon: MapPin },
  { id: "services", label: "Services", icon: Wrench },
];

function formatCurrency(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount}`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return d.toLocaleDateString();
}

export default function AdminDashboard({ onNavigate, onSignOut }: AdminDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [sidebarView, setSidebarView] = useState("overview");
  const [activeTab, setActiveTab] = useState<"all" | "pending" | "confirmed" | "completed" | "cancelled">("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyBooking[]>([]);
  const [pendingWorkers, setPendingWorkers] = useState<PendingWorker[]>([]);
  const [recentBookings, setRecentBookings] = useState<AdminBooking[]>([]);
  const [addWorkerOpen, setAddWorkerOpen] = useState(false);

  const [trackingData, setTrackingData] = useState<any[]>([]);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [workersLoading, setWorkersLoading] = useState(false);
  const [workersError, setWorkersError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [categories, setCategories] = useState<Category[]>([]);
  const [viewWorker, setViewWorker] = useState<Worker | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editWorker, setEditWorker] = useState<Worker | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteWorkerId, setDeleteWorkerId] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [workersCurrentPage, setWorkersCurrentPage] = useState(1);
  const workersItemsPerPage = 10;

  const [editForm, setEditForm] = useState({
    name: "", phone: "", email: "", category: "", skills: "",
    experience: "", city: "", address: "", hourlyRate: "",
    description: "", status: "active", rating: "", jobsCompleted: "", image: "",
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState(false);

  const CATEGORY_OPTIONS = ["Electrician", "Plumber", "Gardener", "Carpenter", "Painter", "Labour", "Kitchen Cleaning"];

  const fetchCategories = useCallback(async () => {
    try {
      const data = await api.getCategories();
      if (data && data.length > 0) {
        setCategories(data);
      } else {
        setCategories(CATEGORY_OPTIONS.map(name => ({ _id: name.toLowerCase(), name })));
      }
    } catch {
      setCategories(CATEGORY_OPTIONS.map(name => ({ _id: name.toLowerCase(), name })));
    }
  }, []);

  const fetchTracking = useCallback(async () => {
    setTrackingLoading(true);
    setTrackingError(null);
    try {
      const data = await api.getAdminTracking();
      setTrackingData(data.tracking || []);
    } catch (err: any) {
      setTrackingError(err.message || 'Failed to fetch tracking data');
    } finally {
      setTrackingLoading(false);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, overviewData, pendingData, bookingsData] = await Promise.all([
        api.getDashboardStats(),
        api.getBookingsOverview(),
        api.getPendingVerifications(),
        api.getBookings(),
      ]);
      setStats(statsData);
      setMonthlyData(overviewData);
      setPendingWorkers(pendingData);
      setRecentBookings(bookingsData.bookings || bookingsData);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWorkers = useCallback(async () => {
    setWorkersLoading(true);
    setWorkersError(null);
    try {
      const params: { search?: string; status?: string; category?: string } = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter !== "all") params.status = statusFilter;
      if (categoryFilter !== "all") params.category = categoryFilter;
      const data = await api.getWorkers(params);
      setWorkers(data.workers);
    } catch (err: any) {
      setWorkersError(err.message || 'Failed to fetch workers');
    } finally {
      setWorkersLoading(false);
    }
  }, [searchQuery, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (sidebarView !== "workers") return;
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setWorkersCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, sidebarView]);

  useEffect(() => {
    if (sidebarView === "workers") {
      fetchWorkers();
      fetchCategories();
    }
  }, [searchQuery, statusFilter, categoryFilter, sidebarView, fetchWorkers, fetchCategories]);

  useEffect(() => {
    if (sidebarView === "workers" && workers.length > 0) {
      const totalPages = Math.ceil(workers.length / workersItemsPerPage);
      if (workersCurrentPage > totalPages) {
        setWorkersCurrentPage(1);
      }
    }
  }, [workers.length, workersCurrentPage, sidebarView, workersItemsPerPage]);

  useEffect(() => {
    if (sidebarView === "tracking") {
      fetchTracking();
    }
  }, [sidebarView, fetchTracking]);

  useEffect(() => {
    if (sidebarView !== "tracking" || trackingData.length === 0) return;

    trackingData.forEach((item: any) => {
      socket.emit("joinTrackingRoom", { bookingId: item.bookingId });
    });

    const handleLocationUpdate = (data: any) => {
      setTrackingData((prev: any[]) =>
        prev.map((item: any) =>
          item.bookingId === data.bookingId
            ? {
              ...item,
              workerCurrentLocation: data.workerCurrentLocation,
            }
            : item
        )
      );
    };

    socket.on("receiveWorkerLocation", handleLocationUpdate);

    return () => {
      socket.off("receiveWorkerLocation", handleLocationUpdate);
    };
  }, [sidebarView, trackingData.length]);

  const handleApprove = async (id: string) => {
    try {
      await api.approveWorker(id);
      setPendingWorkers((prev) => prev.filter((w) => w._id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to approve worker');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await api.rejectWorker(id);
      setPendingWorkers((prev) => prev.filter((w) => w._id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to reject worker');
    }
  };

  const handleExport = async () => {
    try {
      await api.exportReport();
    } catch (err: any) {
      setError(err.message || 'Export failed');
    }
  };

  const handleAddWorkerSuccess = () => {
    fetchData();
    fetchWorkers();
  };

  const handleView = (worker: Worker) => {
    setViewWorker(worker);
    setViewModalOpen(true);
  };

  const handleEdit = (worker: Worker) => {
    setEditWorker(worker);
    const catId = typeof worker.category === 'object' && worker.category?._id ? worker.category._id : '';
    const catName = typeof worker.category === 'object' && worker.category?.name ? worker.category.name : '';
    setEditForm({
      name: worker.name || "",
      phone: worker.phone || "",
      email: worker.email || "",
      category: catName || catId,
      skills: (worker.skills || []).join(", "),
      experience: worker.experience || "",
      city: worker.city || "",
      address: worker.address || "",
      hourlyRate: worker.hourlyRate ? String(worker.hourlyRate) : "",
      description: worker.description || "",
      status: worker.isAvailable ? "active" : "inactive",
      rating: worker.rating ? String(worker.rating) : "",
      jobsCompleted: worker.jobsCompleted ? String(worker.jobsCompleted) : "",
      image: worker.image || "",
    });
    setEditError(null);
    setEditSuccess(false);
    setEditSubmitting(false);
    setEditModalOpen(true);
  };

  const handleEditField = (field: string, value: string) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    setEditSuccess(false);

    if (!editForm.name.trim()) { setEditError("Full name is required"); return; }
    if (!editForm.phone.trim()) { setEditError("Phone number is required"); return; }
    if (!editForm.city.trim()) { setEditError("City is required"); return; }

    if (!editWorker?._id) { setEditError("Worker ID not found"); return; }

    setEditSubmitting(true);
    try {
      const skillsArr = editForm.skills
        ? editForm.skills.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      const response = await api.updateWorker(editWorker._id, {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim() || undefined,
        category: editForm.category,
        skills: skillsArr,
        experience: editForm.experience.trim() || undefined,
        city: editForm.city.trim(),
        address: editForm.address.trim() || undefined,
        hourlyRate: editForm.hourlyRate ? Number(editForm.hourlyRate) : undefined,
        description: editForm.description.trim() || undefined,
        status: editForm.status as "active" | "pending",
        rating: editForm.rating ? Number(editForm.rating) : undefined,
        jobsCompleted: editForm.jobsCompleted ? Number(editForm.jobsCompleted) : 0,
      });

      const updatedWorker = response.worker || response.data || response;
      setWorkers((prev) =>
        prev.map((w) => getWorkerId(w) === getWorkerId(editWorker) ? { ...w, ...updatedWorker } : w)
      );

      setEditSuccess(true);
      setTimeout(() => {
        setEditModalOpen(false);
        setEditWorker(null);
      }, 1200);
    } catch (err: any) {
      setEditError(err.message || "Failed to update worker");
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteWorkerId(id);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteWorkerId) return;
    try {
      await api.deleteWorker(deleteWorkerId);
      setWorkers((prev) => prev.filter((w) => w._id !== deleteWorkerId));
      setDeleteModalOpen(false);
      setDeleteWorkerId(null);
    } catch (err: any) {
      setWorkersError(err.message || "Failed to delete worker");
      setDeleteModalOpen(false);
    }
  };

  const getCategoryName = (worker: Worker): string => {
    if (typeof worker.category === 'object' && worker.category?.name) return worker.category.name;
    if (typeof worker.category === 'string') return worker.category;
    return "General";
  };

  const getInitials = (name: string) => {
    if (!name) return "";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0] ? parts[0].slice(0, 2).toUpperCase() : "";
  };

  const getWorkerId = (worker: any): string | undefined => worker?._id || worker?.id;

  const filteredBookings = activeTab === "all"
    ? recentBookings
    : recentBookings.filter((b) => b.status === activeTab);

  const maxBookings = monthlyData.length > 0
    ? Math.max(...monthlyData.map((d) => d.bookings))
    : 1;

  const statCards = stats
    ? [
      { label: "Total Bookings", value: stats.totalBookings.toLocaleString(), change: null, changeUp: true, icon: Calendar, color: "bg-amber-50 text-amber-600", onClick: () => setSidebarView("bookings") },
      { label: "Active Workers", value: stats.activeWorkers.toLocaleString(), change: null, changeUp: true, icon: Users, color: "bg-emerald-50 text-emerald-600", onClick: () => setSidebarView("workers") },
      { label: "Monthly Revenue", value: formatCurrency(stats.monthlyRevenue), change: null, changeUp: true, icon: DollarSign, color: "bg-amber-50 text-amber-600" },
      { label: "Avg. Rating", value: stats.averageRating.toFixed(1), change: null, changeUp: true, icon: Star, color: "bg-amber-50 text-amber-600" },
    ]
    : [];

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFBEB] flex items-center justify-center">
        <div className="text-center">
          <RefreshCw size={36} className="mx-auto mb-4 text-[#D97706] animate-spin" />
          <p className="text-[#374151] font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFBEB] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <AlertCircle size={48} className="mx-auto mb-4 text-red-400" />
          <p className="text-[#374151] font-medium mb-2">Failed to load dashboard</p>
          <p className="text-sm text-[#6B7280] mb-4">{error}</p>
          <Button onClick={fetchData} className="bg-[#D97706] hover:bg-[#B45309] text-white">
            <RefreshCw size={14} className="mr-1.5" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFBEB] flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } md:translate-x-0 fixed md:static inset-y-0 left-0 z-30 w-64 bg-white border-r border-[#FDE68A] shadow-sm transition-transform duration-200 flex flex-col`}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-[#FDE68A]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-[#D97706] to-[#F59E0B] rounded-lg flex items-center justify-center">
              <LayoutDashboard size={14} className="text-white" />
            </div>
            <span className="text-sm font-bold text-[#111827]">Admin Panel</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-[#6B7280] hover:text-[#111827]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 py-3 px-3 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = sidebarView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setSidebarView(item.id); setSidebarOpen(false); }}
                className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                    ? "bg-gradient-to-r from-[#FEF3C7] to-[#FDE68A] text-[#92400E] border-l-2 border-[#D97706] shadow-sm"
                    : "text-[#374151] hover:bg-[#FFFBEB] hover:text-[#111827]"
                  }`}
              >
                <Icon size={18} className={isActive ? "text-[#D97706]" : "text-[#9CA3AF]"} />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#FDE68A]">
          <button
            onClick={() => {
              if (onSignOut) onSignOut();
              else onNavigate("home");
            }}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-[#6B7280] hover:bg-red-50 hover:text-red-600 transition-all"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <div className="min-h-14 bg-white border-b border-[#FDE68A] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 sm:px-6 py-2 sm:py-0 shadow-sm">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden text-[#6B7280] hover:text-[#111827] shrink-0"
            >
              <Menu size={20} />
            </button>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden md:flex text-[#6B7280] hover:text-[#111827] shrink-0"
            >
              {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#111827] truncate">
              {sidebarView === "overview" ? "Admin Dashboard" : sidebarView.charAt(0).toUpperCase() + sidebarView.slice(1)}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-end sm:justify-start">
            <Button
              onClick={handleExport}
              variant="outline"
              size="sm"
              className="border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-[10px] sm:text-xs h-7 sm:h-8 px-2 sm:px-3 gap-1"
            >
              <Download size={12} /> Export
            </Button>
            <Button
              onClick={() => setAddWorkerOpen(true)}
              size="sm"
              className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-[10px] sm:text-xs h-7 sm:h-8 px-2 sm:px-3 gap-1"
            >
              <UserPlus size={12} /> Add Worker
            </Button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 md:p-6">
          {sidebarView === "overview" && (
            <>
              {error && (
                <div className="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                  <AlertCircle size={16} className="shrink-0" />
                  <span className="flex-1">{error}</span>
                  <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
                    <X size={16} />
                  </button>
                </div>
              )}

              {/* Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
                {statCards.map(({ label, value, change, changeUp, icon: Icon, color, onClick }) => (
                  <div key={label} className={`bg-white border border-[#FDE68A] rounded-xl p-3 sm:p-4 md:p-5 shadow-sm hover:shadow-md transition-shadow${onClick ? ' cursor-pointer hover:scale-[1.02]' : ''}`} onClick={onClick}>
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                      <div className={`w-8 h-8 sm:w-9 sm:h-9 ${color} rounded-lg flex items-center justify-center`}>
                        <Icon size={16} />
                      </div>
                    </div>
                    <div className="text-lg sm:text-xl md:text-2xl font-bold text-[#111827]">{value}</div>
                    <div className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5">{label}</div>
                  </div>
                ))}
              </div>

              {/* Charts + Pending Verifications */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-4">
                {/* Bookings Chart */}
                <div className="lg:col-span-2 bg-white border border-[#FDE68A] rounded-xl p-4 sm:p-5 shadow-sm min-w-0">
                  <div className="flex items-center justify-between mb-4 sm:mb-5 gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#111827]">Bookings Overview</div>
                      <div className="text-xs text-[#6B7280] mt-0.5">Last 6 months</div>
                    </div>
                    <Button variant="outline" size="sm" className="border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs gap-1 shrink-0">
                      Full Report <ArrowUpRight size={12} />
                    </Button>
                  </div>
                  {monthlyData.length > 0 ? (
                    <div className="flex items-end gap-2 sm:gap-3 h-24 sm:h-28">
                      {monthlyData.map(({ month, bookings }) => (
                        <div key={month} className="flex-1 flex flex-col items-center gap-1 sm:gap-1.5 min-w-0">
                          <span className="text-[10px] sm:text-xs text-[#6B7280] font-medium">{bookings}</span>
                          <div
                            className="w-full bg-gradient-to-t from-[#D97706] to-[#F59E0B] rounded-t-md transition-all duration-500 hover:from-[#B45309] hover:to-[#D97706]"
                            style={{ height: `${(bookings / maxBookings) * 100}%`, minHeight: bookings > 0 ? '4px' : '0' }}
                            title={`${month}: ${bookings} bookings`}
                          />
                          <span className="text-[10px] sm:text-xs text-[#6B7280]">{month}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-24 sm:h-28 flex items-center justify-center text-sm text-[#9CA3AF]">
                      No booking data available
                    </div>
                  )}


                </div>
                {/* Pending Verifications */}
                <div className="bg-white border border-[#FDE68A] rounded-xl p-4 sm:p-5 shadow-sm">
                  <h3 className="font-semibold text-sm text-[#111827] mb-3">Pending Verifications</h3>
                  {pendingWorkers.length > 0 ? (
                    <div className="space-y-3">
                      {pendingWorkers.map((worker) => (
                        <div key={worker._id} className="flex items-center justify-between gap-2 p-2 bg-[#FFFBEB] rounded-lg">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#111827] truncate">{worker.name}</p>
                            <p className="text-xs text-[#6B7280] truncate">{worker.email}</p>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Button onClick={() => handleApprove(worker._id)} size="sm" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-2">Approve</Button>
                            <Button onClick={() => handleReject(worker._id)} size="sm" variant="outline" className="h-7 text-xs text-red-500 border-red-200 hover:bg-red-50 px-2">Reject</Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 sm:py-8 text-[#9CA3AF]">
                      <CheckCircle size={32} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No pending verifications</p>
                    </div>
                  )}
                </div>
              </div>

      {/* Recent Bookings Table */}
      <div className="bg-white border border-[#FDE68A] rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-[#FDE68A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3">
          <div className="font-semibold text-sm text-[#111827]">Recent Bookings</div>
          <div className="flex flex-wrap gap-1">
            {(["all", "pending", "confirmed", "completed", "cancelled"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-2 sm:px-3 py-1 text-[10px] sm:text-xs rounded-md font-medium transition-all capitalize ${activeTab === tab
                    ? "bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white shadow-sm"
                    : "text-[#6B7280] hover:bg-[#FFFBEB]"
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#FDE68A] bg-[#FFFBEB]">
                <th className="text-left text-[10px] sm:text-xs text-[#6B7280] font-medium px-3 sm:px-5 py-2 sm:py-3">Booking ID</th>
                <th className="text-left text-[10px] sm:text-xs text-[#6B7280] font-medium px-2 sm:px-3 py-2 sm:py-3">Customer</th>
                <th className="text-left text-[10px] sm:text-xs text-[#6B7280] font-medium px-2 sm:px-3 py-2 sm:py-3">Worker</th>
                <th className="text-left text-[10px] sm:text-xs text-[#6B7280] font-medium px-2 sm:px-3 py-2 sm:py-3">Amount</th>
                <th className="text-left text-[10px] sm:text-xs text-[#6B7280] font-medium px-2 sm:px-3 py-2 sm:py-3">Date</th>
                <th className="text-left text-[10px] sm:text-xs text-[#6B7280] font-medium px-2 sm:px-3 py-2 sm:py-3">Status</th>
                <th className="text-left text-[10px] sm:text-xs text-[#6B7280] font-medium px-2 sm:px-3 py-2 sm:py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.length > 0 ? (
                filteredBookings.map((booking) => {
                  const statusCfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
                  const StatusIcon = statusCfg.icon;
                  return (
                    <tr key={booking._id} className="border-b border-[#FDE68A] last:border-0 hover:bg-[#FFFBEB] transition-colors">
                      <td className="px-3 sm:px-5 py-2 sm:py-3 text-[10px] sm:text-xs font-mono text-[#D97706] font-medium whitespace-nowrap">
                        #{booking._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-2 sm:px-3 py-2 sm:py-3 text-[10px] sm:text-xs text-[#111827]">{booking.user?.name || booking.customerName || 'N/A'}</td>
                      <td className="px-2 sm:px-3 py-2 sm:py-3 text-[10px] sm:text-xs text-[#111827]">{booking.worker?.name || booking.workerName || 'N/A'}</td>
                      <td className="px-2 sm:px-3 py-2 sm:py-3 text-[10px] sm:text-xs font-semibold text-[#111827] whitespace-nowrap">₹{booking.amount}</td>
                      <td className="px-2 sm:px-3 py-2 sm:py-3 text-[10px] sm:text-xs text-[#6B7280] whitespace-nowrap">{formatDate(booking.createdAt)}</td>
                      <td className="px-2 sm:px-3 py-2 sm:py-3">
                        <Badge variant="outline" className={`text-[10px] sm:text-xs flex items-center gap-0.5 sm:gap-1 w-fit ${statusCfg.className}`}>
                          <StatusIcon size={8} />
                          {statusCfg.label}
                        </Badge>
                      </td>
                      <td className="px-2 sm:px-3 py-2 sm:py-3">
                        <button className="text-[#9CA3AF] hover:text-[#111827] transition-colors">
                          <MoreHorizontal size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7}>
                    <div className="text-center py-8 sm:py-10 text-[#9CA3AF]">
                      <AlertCircle size={32} className="mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No bookings found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </>

  )
}

{
  sidebarView === "bookings" && (
    <AdminBookingsPage onExport={handleExport} />
  )
}

{
  sidebarView === "workers" && (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="bg-white border border-[#FDE68A] rounded-xl p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search by name, phone, service, location..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-3 h-9 rounded-lg border border-[#FDE68A] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#FDE68A] bg-white text-sm text-[#111827] px-3 focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.name}>{cat.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#FDE68A] bg-white text-sm text-[#111827] px-3 focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
          >
            <option value="all">All Availability</option>
            <option value="active">Available</option>
            <option value="inactive">Busy</option>
          </select>
          {(searchQuery || categoryFilter !== "all" || statusFilter !== "all") && (
            <button
              onClick={() => { setSearchInput(""); setSearchQuery(""); setCategoryFilter("all"); setStatusFilter("all"); setWorkersCurrentPage(1); }}
              className="h-9 px-3 text-xs text-[#6B7280] hover:text-[#111827] flex items-center gap-1 shrink-0"
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Loading */}
      {workersLoading && (
        <div className="flex items-center justify-center py-12 text-[#6B7280]">
          <Loader2 size={20} className="mr-2 animate-spin text-[#D97706]" />
          <span className="text-sm font-medium">Loading workers...</span>
        </div>
      )}

      {/* Error */}
      {!workersLoading && workersError && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <AlertCircle size={40} className="mb-3 text-red-400" />
          <p className="text-sm text-[#374151] font-medium mb-1">Failed to load workers</p>
          <p className="text-xs text-[#6B7280] mb-3">{workersError}</p>
          <Button onClick={fetchWorkers} size="sm" className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3">
            <RefreshCw size={12} className="mr-1" /> Retry
          </Button>
        </div>
      )}

      {/* Empty */}
      {!workersLoading && !workersError && workers.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Briefcase size={40} className="mb-3 text-[#D97706] opacity-40" />
          <p className="text-sm text-[#374151] font-medium">No workers found</p>
          <p className="text-xs text-[#6B7280] mt-1">Add your first worker by clicking the "Add Worker" button above.</p>
        </div>
      )}

      {(() => {
        const safeWorkers = Array.isArray(workers) ? workers : [];
        const workersTotalPages = Math.max(1, Math.ceil(safeWorkers.length / workersItemsPerPage));
        const workersStart = (workersCurrentPage - 1) * workersItemsPerPage;
        const paginatedWorkers = safeWorkers.slice(workersStart, workersStart + workersItemsPerPage);

        return (
          <>
            {/* Workers Count */}
            {!workersLoading && !workersError && safeWorkers.length > 0 && (
              <p className="text-xs text-[#6B7280]">
                Showing <span className="font-semibold text-[#111827]">{workersStart + 1}–{Math.min(workersStart + workersItemsPerPage, safeWorkers.length)}</span> of{" "}
                <span className="font-semibold text-[#111827]">{safeWorkers.length}</span> worker{safeWorkers.length !== 1 ? 's' : ''}
              </p>
            )}

            {/* Desktop Table */}
            {!workersLoading && !workersError && paginatedWorkers.length > 0 && (
              <div className="hidden md:block bg-white border border-[#FDE68A] rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#FDE68A] bg-[#FFFBEB]">
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Worker</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Service</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Contact</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Location</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Experience</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Rate</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Available</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Rating</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Jobs</th>
                        <th className="text-right text-xs text-[#6B7280] font-medium px-3 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedWorkers.map((worker) => {
                        const isAvail = worker.isAvailable !== undefined ? worker.isAvailable : true;
                        return (
                          <tr key={worker._id} className="border-b border-[#FDE68A] last:border-0 hover:bg-[#FFFBEB] transition-colors">
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                <img
                                  src={getWorkerProfileImage(worker)}
                                  alt={worker.name}
                                  className="w-8 h-8 rounded-full object-cover border border-orange-200 bg-orange-50 shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`;
                                  }}
                                />
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-[#111827] truncate">{worker.name}</div>
                                  {worker.email && <div className="text-[10px] text-[#6B7280] truncate">{worker.email}</div>}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-sm text-[#374151]">{getCategoryName(worker)}</td>
                            <td className="px-3 py-3">
                              <div className="text-sm text-[#374151]">{worker.phone || "N/A"}</div>
                            </td>
                            <td className="px-3 py-3 text-sm text-[#6B7280]">{worker.city || "N/A"}</td>
                            <td className="px-3 py-3 text-sm text-[#374151]">{worker.experience || "N/A"}</td>
                            <td className="px-3 py-3 text-sm font-semibold text-[#111827] whitespace-nowrap">
                              {worker.hourlyRate ? `₹${worker.hourlyRate}/hr` : "N/A"}
                            </td>
                            <td className="px-3 py-3">
                              <Badge variant="outline" className={`text-[10px] ${isAvail ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                                {isAvail ? "Available" : "Busy"}
                              </Badge>
                            </td>
                            <td className="px-3 py-3 text-sm text-[#374151]">
                              {worker.rating ? `${worker.rating} ★` : "N/A"}
                            </td>
                            <td className="px-3 py-3 text-sm text-[#374151]">{worker.jobsCompleted ?? "N/A"}</td>
                            <td className="px-3 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleView(worker)}
                                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#D97706] hover:bg-[#FEF3C7] transition-all"
                                  title="View details"
                                >
                                  <Eye size={14} />
                                </button>
                                <button
                                  onClick={() => handleEdit(worker)}
                                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#D97706] hover:bg-[#FEF3C7] transition-all"
                                  title="Edit worker"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(worker._id)}
                                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-600 hover:bg-red-50 transition-all"
                                  title="Delete worker"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Desktop Pagination */}
            {!workersLoading && !workersError && paginatedWorkers.length > 0 && (
              <div className="hidden md:block">
                <DataPagination
                  currentPage={workersCurrentPage}
                  totalPages={workersTotalPages}
                  total={safeWorkers.length}
                  itemsPerPage={workersItemsPerPage}
                  onPageChange={setWorkersCurrentPage}
                />
              </div>
            )}

            {/* Mobile Cards */}
            {!workersLoading && !workersError && paginatedWorkers.length > 0 && (
              <div className="md:hidden space-y-3">
                {paginatedWorkers.map((worker) => {
                  const isAvail = worker.isAvailable !== undefined ? worker.isAvailable : true;
                  return (
                    <div key={worker._id} className="bg-white border border-[#FDE68A] rounded-xl p-4 shadow-sm">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <img
                            src={getWorkerProfileImage(worker)}
                            alt={worker.name}
                            className="w-9 h-9 rounded-full object-cover border border-orange-200 bg-orange-50 shrink-0"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`;
                            }}
                          />
                          <div>
                            <div className="text-sm font-semibold text-[#111827]">{worker.name}</div>
                            <div className="text-xs text-[#6B7280]">{getCategoryName(worker)}</div>
                          </div>
                        </div>
                        <Badge variant="outline" className={`text-[10px] shrink-0 ${isAvail ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                          {isAvail ? "Available" : "Busy"}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-y-1.5 text-xs mb-3">
                        <div><span className="text-[#6B7280]">Phone:</span> <span className="text-[#111827]">{worker.phone || "N/A"}</span></div>
                        <div><span className="text-[#6B7280]">Rate:</span> <span className="text-[#111827] font-semibold">{worker.hourlyRate ? `₹${worker.hourlyRate}/hr` : "N/A"}</span></div>
                        <div><span className="text-[#6B7280]">Location:</span> <span className="text-[#111827]">{worker.city || "N/A"}</span></div>
                        <div><span className="text-[#6B7280]">Experience:</span> <span className="text-[#111827]">{worker.experience || "N/A"}</span></div>
                        <div><span className="text-[#6B7280]">Rating:</span> <span className="text-[#111827]">{worker.rating ? `${worker.rating} ★` : "N/A"}</span></div>
                        <div><span className="text-[#6B7280]">Jobs:</span> <span className="text-[#111827]">{worker.jobsCompleted ?? "N/A"}</span></div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleView(worker)}
                          className="flex-1 h-8 rounded-lg border border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs flex items-center justify-center gap-1 transition-all"
                        >
                          <Eye size={12} /> View
                        </button>
                        <button
                          onClick={() => handleEdit(worker)}
                          className="flex-1 h-8 rounded-lg border border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs flex items-center justify-center gap-1 transition-all"
                        >
                          <Edit size={12} /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClick(worker._id)}
                          className="flex-1 h-8 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs flex items-center justify-center gap-1 transition-all"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
          );
        })()}
      </div>
    )}

      {sidebarView === "services" && (
        <AdminServicesPage />
      )}

      {sidebarView === "tracking" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#111827]">Live Tracking</h2>
            <Button
              onClick={fetchTracking}
              size="sm"
              variant="outline"
              className="border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs h-8 px-3 gap-1"
            >
              <RefreshCw size={12} /> Refresh
            </Button>
          </div>

          {trackingLoading && (
            <div className="flex items-center justify-center py-12 text-[#6B7280]">
              <Loader2 size={20} className="mr-2 animate-spin text-[#D97706]" />
              <span className="text-sm font-medium">Loading tracking data...</span>
            </div>
          )}

          {!trackingLoading && trackingError && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle size={40} className="mb-3 text-red-400" />
              <p className="text-sm text-[#374151] font-medium mb-1">Failed to load tracking data</p>
              <p className="text-xs text-[#6B7280] mb-3">{trackingError}</p>
              <Button onClick={fetchTracking} size="sm" className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3">
                <RefreshCw size={12} className="mr-1" /> Retry
              </Button>
            </div>
          )}

          {!trackingLoading && !trackingError && trackingData.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-white border border-[#FDE68A] rounded-xl">
              <MapPin size={48} className="mb-3 text-[#D97706] opacity-40" />
              <p className="text-sm text-[#374151] font-medium">No active tracking found</p>
              <p className="text-xs text-[#6B7280] mt-1">There are no active bookings with tracking data available.</p>
            </div>
          )}

          {!trackingLoading && !trackingError && trackingData.length > 0 && (
            <div className="grid gap-4">
              {trackingData.map((item: any) => {
                const loc = item.workerCurrentLocation;
                const lastUpdated = loc?.updatedAt
                  ? new Date(loc.updatedAt).toLocaleString()
                  : "N/A";
                return (
                  <div key={item.bookingId} className="bg-white border border-[#FDE68A] rounded-xl p-4 sm:p-5 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono text-[#D97706] font-medium">
                            #{item.bookingId.slice(-6).toUpperCase()}
                          </span>
                          <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200">
                            {item.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        {loc?.latitude && loc?.longitude && (
                          <a
                            href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FEF3C7] text-[#92400E] text-xs font-medium hover:bg-[#FDE68A] transition-colors"
                          >
                            <MapPin size={12} /> Open in Google Maps
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
                        <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-medium">Worker</span>
                        <p className="text-[#111827] font-medium mt-0.5">{item.workerName}</p>
                        {item.workerPhone && (
                          <p className="text-xs text-[#6B7280] flex items-center gap-1 mt-0.5">
                            <Phone size={10} /> {item.workerPhone}
                          </p>
                        )}
                      </div>
                      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
                        <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-medium">Customer</span>
                        <p className="text-[#111827] font-medium mt-0.5">{item.customerName}</p>
                        <p className="text-xs text-[#6B7280] mt-0.5">{item.service}</p>
                      </div>
                      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
                        <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-medium">Current Location</span>
                        {loc?.latitude && loc?.longitude ? (
                          <>
                            <p className="text-[#111827] font-medium mt-0.5 text-xs font-mono">
                              {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                            </p>
                            <p className="text-[10px] text-[#6B7280] mt-0.5">
                              Last updated: {lastUpdated}
                            </p>
                          </>
                        ) : (
                          <p className="text-[#9CA3AF] mt-0.5 text-xs">Waiting for worker location...</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
      </div >

    <AdminAddWorkerModal
      open={addWorkerOpen}
      onOpenChange={setAddWorkerOpen}
      onSuccess={handleAddWorkerSuccess}
    />

    {/* View Worker Details Modal */}
    <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-[#FFFBEB] border-[#FDE68A]">
        <DialogHeader>
          <DialogTitle className="text-[#111827] flex items-center gap-2">
            <Eye size={18} className="text-[#D97706]" />
            Worker Details
          </DialogTitle>
        </DialogHeader>
        {viewWorker && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-[#FDE68A]">
              <img
                src={getWorkerProfileImage(viewWorker)}
                alt={viewWorker.name}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#FDE68A]"
              />
              <div>
                <h3 className="text-lg font-semibold text-[#111827]">{viewWorker.name}</h3>
                <p className="text-sm text-[#6B7280]">{getCategoryName(viewWorker)}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-[#6B7280] text-xs block">Email</span>
                <p className="text-[#111827] font-medium">{viewWorker.email || "N/A"}</p>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">Phone</span>
                <p className="text-[#111827] font-medium">{viewWorker.phone || "N/A"}</p>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">Category</span>
                <p className="text-[#111827] font-medium">{getCategoryName(viewWorker)}</p>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">City</span>
                <p className="text-[#111827] font-medium">{viewWorker.city || "N/A"}</p>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">Experience</span>
                <p className="text-[#111827] font-medium">{viewWorker.experience || "N/A"}</p>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">Hourly Rate</span>
                <p className="text-[#111827] font-medium">{viewWorker.hourlyRate ? `₹${viewWorker.hourlyRate}/hr` : "N/A"}</p>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">Availability</span>
                <Badge variant="outline" className={`text-[10px] mt-0.5 w-fit ${viewWorker.isAvailable ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                  {viewWorker.isAvailable ? "Available" : "Busy"}
                </Badge>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">Rating</span>
                <p className="text-[#111827] font-medium">{viewWorker.rating ? `${viewWorker.rating} \u2605` : "N/A"}</p>
              </div>
              <div>
                <span className="text-[#6B7280] text-xs block">Jobs Completed</span>
                <p className="text-[#111827] font-medium">{viewWorker.jobsCompleted ?? "N/A"}</p>
              </div>
              {viewWorker.address && (
                <div className="col-span-2">
                  <span className="text-[#6B7280] text-xs block">Address</span>
                  <p className="text-[#111827] font-medium">{viewWorker.address}</p>
                </div>
              )}
            </div>
            {viewWorker.description && (
              <div className="pt-3 border-t border-[#FDE68A]">
                <span className="text-[#6B7280] text-xs block mb-1">Description</span>
                <p className="text-sm text-[#374151]">{viewWorker.description}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-[#FDE68A]">
              <Button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white text-xs h-9 px-4"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>

    {/* Edit Worker Modal */}
    <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-[#FFFBEB] border-[#FDE68A]">
        <DialogHeader>
          <DialogTitle className="text-[#111827] flex items-center gap-2">
            <Edit size={18} className="text-[#D97706]" />
            Edit Worker
          </DialogTitle>
          <DialogDescription className="text-[#6B7280]">
            Update worker information below.
          </DialogDescription>
        </DialogHeader>

        {editError && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-sm text-red-700">
            <AlertCircle size={15} className="shrink-0" />
            <span className="flex-1">{editError}</span>
            <button onClick={() => setEditError(null)} className="text-red-400 hover:text-red-600">
              <X size={14} />
            </button>
          </div>
        )}

        {editSuccess && (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 text-sm text-emerald-700">
            <CheckCircle size={15} className="shrink-0" />
            <span>Worker updated successfully!</span>
          </div>
        )}

        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Full Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => handleEditField("name", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="John Doe"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Phone</Label>
              <Input
                value={editForm.phone}
                onChange={(e) => handleEditField("phone", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="+91 9876543210"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Email</Label>
              <Input
                value={editForm.email}
                onChange={(e) => handleEditField("email", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="john@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Category</Label>
              <Select
                value={editForm.category}
                onValueChange={(v) => handleEditField("category", v)}
                disabled={editSubmitting || editSuccess}
              >
                <SelectTrigger className="border-[#FDE68A] bg-white text-sm h-9">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-white border-[#FDE68A] z-[9999]">
                  {CATEGORY_OPTIONS.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-sm">{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">City</Label>
              <Input
                value={editForm.city}
                onChange={(e) => handleEditField("city", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="Mumbai"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Experience</Label>
              <Input
                value={editForm.experience}
                onChange={(e) => handleEditField("experience", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="5 years"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Hourly Rate (₹)</Label>
              <Input
                type="number"
                min="0"
                value={editForm.hourlyRate}
                onChange={(e) => handleEditField("hourlyRate", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="500"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Availability</Label>
              <Select
                value={editForm.status}
                onValueChange={(v) => handleEditField("status", v)}
                disabled={editSubmitting || editSuccess}
              >
                <SelectTrigger className="border-[#FDE68A] bg-white text-sm h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border-[#FDE68A]">
                  <SelectItem value="active" className="text-sm">Available</SelectItem>
                  <SelectItem value="inactive" className="text-sm">Busy</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Rating</Label>
              <Input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={editForm.rating}
                onChange={(e) => handleEditField("rating", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="4.5"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Jobs Completed</Label>
              <Input
                type="number"
                min="0"
                value={editForm.jobsCompleted}
                onChange={(e) => handleEditField("jobsCompleted", e.target.value)}
                disabled={editSubmitting || editSuccess}
                className="border-[#FDE68A] bg-white text-sm h-9"
                placeholder="150"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#111827] text-xs font-medium">Skills</Label>
            <Input
              value={editForm.skills}
              onChange={(e) => handleEditField("skills", e.target.value)}
              disabled={editSubmitting || editSuccess}
              className="border-[#FDE68A] bg-white text-sm h-9"
              placeholder="Plumbing, Wiring, Painting"
            />
            <p className="text-[10px] text-[#9CA3AF]">Comma-separated</p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#111827] text-xs font-medium">Address</Label>
            <Textarea
              value={editForm.address}
              onChange={(e) => handleEditField("address", e.target.value)}
              disabled={editSubmitting || editSuccess}
              className="border-[#FDE68A] bg-white text-sm min-h-[60px]"
              placeholder="Full address"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#111827] text-xs font-medium">Description</Label>
            <Textarea
              value={editForm.description}
              onChange={(e) => handleEditField("description", e.target.value)}
              disabled={editSubmitting || editSuccess}
              className="border-[#FDE68A] bg-white text-sm min-h-[60px]"
              placeholder="Brief description"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#FDE68A]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditModalOpen(false)}
              disabled={editSubmitting}
              className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-9 px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={editSubmitting || editSuccess}
              className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-xs h-9 px-4 min-w-[100px]"
            >
              {editSubmitting ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 size={14} className="animate-spin" />
                  Saving...
                </span>
              ) : editSuccess ? (
                "Saved!"
              ) : (
                "Update Worker"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    {/* Delete Confirmation */}
    <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
      <AlertDialogContent className="bg-[#FFFBEB] border-[#FDE68A]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[#111827] flex items-center gap-2">
            <AlertCircle size={18} className="text-red-500" />
            Delete Worker
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[#6B7280]">
            Are you sure you want to delete this worker? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={() => setDeleteModalOpen(false)}
            className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirmDelete}
            className="bg-red-600 hover:bg-red-700 text-white text-xs"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </div >
  );
}
