import { useState, useEffect, useRef, useCallback } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  LogOut,
  Menu,
  X,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  Navigation,
  Wrench,
  Layers,
  Search,
  UserPlus,
  Loader2,
  AlertCircle,
  RefreshCw,
  Briefcase,
  Star,
  MapPin,
  Phone,
  IndianRupee,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Plus,
  Trash2,
  Edit,
} from "lucide-react";
import { api, Worker, Category, AdminBooking, Service, getWorkerProfileImage } from "../../../api";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import socket from "../../../socket";
import CustomerAddWorkerModal from "./CustomerAddWorkerModal";
import DataPagination from "../ui/DataPagination";

interface UserData {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
}

interface UserDashboardProps {
  userData: UserData | null;
  onNavigate: (page: string) => void;
  onSignOut?: () => void;
}

const SIDEBAR_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "booking", label: "Booking", icon: CalendarDays },
  { id: "workers", label: "Workers", icon: Wrench },
  { id: "services", label: "Services", icon: Layers },
];

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock,
  },
  verified: {
    label: "Verified",
    className: "bg-sky-50 text-sky-700 border-sky-200",
    icon: CheckCircle,
  },
  confirmed: {
    label: "Confirmed",
    className: "bg-blue-50 text-blue-700 border-blue-200",
    icon: Clock,
  },
  "in progress": {
    label: "In Progress",
    className: "bg-purple-50 text-purple-700 border-purple-200",
    icon: TrendingUp,
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-red-50 text-red-600 border-red-200",
    icon: XCircle,
  },
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function UserDashboard({
  userData,
  onNavigate,
  onSignOut,
}: UserDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [sidebarView, setSidebarView] = useState("overview");
  const [preSelectedWorker, setPreSelectedWorker] = useState<Worker | null>(null);
  const [preSelectedService, setPreSelectedService] = useState<string | null>(null);

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [workersLoading, setWorkersLoading] = useState(false);
  const [workersError, setWorkersError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categories, setCategories] = useState<Category[]>([]);
  const [workersCurrentPage, setWorkersCurrentPage] = useState(1);
  const workersItemsPerPage = 6;
  const [addWorkerOpen, setAddWorkerOpen] = useState(false);
  const [workersTotal, setWorkersTotal] = useState(0);

  // Booking form state
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [formWorkerId, setFormWorkerId] = useState("");
  const [formWorkerName, setFormWorkerName] = useState("");
  const [formServiceName, setFormServiceName] = useState("");

  // My Bookings state
  const [myBookings, setMyBookings] = useState<AdminBooking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);

  // Worker/Service dropdown lists
  const [workersList, setWorkersList] = useState<Worker[]>([]);
  const [servicesList, setServicesList] = useState<Service[]>([]);

  const roleLabel = userData?.role === "worker" ? "Worker" : "Customer";

  const navigateToBooking = (worker?: Worker, service?: string) => {
    setPreSelectedWorker(worker || null);
    setPreSelectedService(service || null);
    setSidebarView("booking");
    setSidebarOpen(false);
  };

  const CATEGORY_OPTIONS = ["Electrician", "Plumber", "Gardener", "Carpenter", "Painter", "Labour", "Kitchen Cleaning"];

  const fetchCategories = useCallback(async () => {
    try {
      const data = await api.getPublicCategories();
      if (data && data.length > 0) {
        setCategories(data);
      } else {
        setCategories(CATEGORY_OPTIONS.map(name => ({ _id: name.toLowerCase(), name })));
      }
    } catch {
      setCategories(CATEGORY_OPTIONS.map(name => ({ _id: name.toLowerCase(), name })));
    }
  }, []);

  const fetchWorkers = useCallback(async () => {
    setWorkersLoading(true);
    setWorkersError(null);
    try {
      const params: { search?: string; category?: string; availability?: string } = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (categoryFilter !== "all") params.category = categoryFilter;
      if (statusFilter !== "all") params.availability = statusFilter === "available" ? "available" : "busy";
      const data = await api.getPublicWorkers(params);
      const workersArray = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
      setWorkers(workersArray);
      setWorkersTotal(data?.total ?? workersArray.length);
    } catch (err: any) {
      setWorkersError(err.message || "Failed to fetch workers");
      setWorkers([]);
    } finally {
      setWorkersLoading(false);
    }
  }, [searchQuery, categoryFilter, statusFilter]);

  const getCategoryName = (worker: Worker): string => {
    if (typeof worker.category === "object" && worker.category?.name) return worker.category.name;
    if (typeof worker.category === "string") return worker.category;
    return "General";
  };

  const getInitials = (name: string) => {
    if (!name) return "";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0] ? parts[0].slice(0, 2).toUpperCase() : "";
  };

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
  }, [searchQuery, categoryFilter, statusFilter, sidebarView, fetchWorkers, fetchCategories]);

  useEffect(() => {
    if (sidebarView === "workers" && workers.length > 0) {
      const totalPages = Math.max(1, Math.ceil(workers.length / workersItemsPerPage));
      if (workersCurrentPage > totalPages) {
        setWorkersCurrentPage(1);
      }
    }
  }, [workers.length, workersCurrentPage, sidebarView, workersItemsPerPage]);

  // Customer Services state
  const [customerServices, setCustomerServices] = useState<Service[]>([]);
  const [customerServicesLoading, setCustomerServicesLoading] = useState(false);
  const [customerServicesError, setCustomerServicesError] = useState<string | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<any | null>(null);
  const [serviceFormData, setServiceFormData] = useState({
    name: "",
    description: "",
    categoryType: "",
    city: "",
    budget: "",
    preferredDate: "",
    preferredTime: "",
    notes: "",
  });
  const [serviceFormSubmitting, setServiceFormSubmitting] = useState(false);
  const [serviceFormError, setServiceFormError] = useState<string | null>(null);
  const [serviceFormSuccess, setServiceFormSuccess] = useState<string | null>(null);

  const [viewCustomerService, setViewCustomerService] = useState<any | null>(null);
  const [viewCustomerServiceOpen, setViewCustomerServiceOpen] = useState(false);

  const fetchMyServices = useCallback(async () => {
    setCustomerServicesLoading(true);
    setCustomerServicesError(null);
    try {
      const data = await api.getMyServices();
      if (data && data.services) {
        setCustomerServices(data.services);
      } else {
        setCustomerServices([]);
      }
    } catch (err: any) {
      setCustomerServicesError(err.message || "Failed to load services");
    } finally {
      setCustomerServicesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sidebarView === "services") {
      fetchMyServices();
    }
  }, [sidebarView, fetchMyServices]);

  const openAddServiceModal = () => {
    setSelectedService(null);
    setServiceFormData({
      name: "",
      description: "",
      categoryType: "",
      city: "",
      budget: "",
      preferredDate: "",
      preferredTime: "",
      notes: "",
    });
    setServiceFormError(null);
    setServiceFormSuccess(null);
    setServiceFormSubmitting(false);
    setIsServiceModalOpen(true);
  };

  const openEditServiceModal = (service: any) => {
    setSelectedService(service);
    setServiceFormData({
      name: service.name,
      description: service.description || "",
      categoryType: service.categoryType || "",
      city: service.city || "",
      budget: service.budget !== undefined && service.budget !== null ? String(service.budget) : "",
      preferredDate: service.preferredDate || "",
      preferredTime: service.preferredTime || "",
      notes: service.notes || "",
    });
    setServiceFormError(null);
    setServiceFormSuccess(null);
    setServiceFormSubmitting(false);
    setIsServiceModalOpen(true);
  };

  const handleServiceFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServiceFormError(null);
    setServiceFormSuccess(null);

    if (!serviceFormData.name.trim()) {
      setServiceFormError("Service name is required");
      return;
    }
    if (!serviceFormData.description.trim()) {
      setServiceFormError("Description is required");
      return;
    }
    if (!serviceFormData.city.trim()) {
      setServiceFormError("City/Location is required");
      return;
    }

    setServiceFormSubmitting(true);
    try {
      const payload = {
        name: serviceFormData.name.trim(),
        description: serviceFormData.description.trim(),
        categoryType: serviceFormData.categoryType.trim(),
        city: serviceFormData.city.trim(),
        budget: serviceFormData.budget.trim() ? Number(serviceFormData.budget.trim()) : undefined,
        preferredDate: serviceFormData.preferredDate,
        preferredTime: serviceFormData.preferredTime,
        notes: serviceFormData.notes.trim(),
      };

      if (selectedService) {
        await api.updateCustomerService(selectedService._id, payload);
        setServiceFormSuccess("Service request updated successfully.");
      } else {
        await api.createCustomerService(payload);
        setServiceFormSuccess("Service request submitted. Waiting for admin approval.");
      }

      setTimeout(() => {
        setIsServiceModalOpen(false);
        fetchMyServices();
      }, 1500);
    } catch (err: any) {
      setServiceFormError(err.message || "Failed to save service request");
    } finally {
      setServiceFormSubmitting(false);
    }
  };

  const handleCancelService = async (id: string) => {
    if (!window.confirm("Are you sure you want to cancel this service request?")) return;
    try {
      await api.deleteCustomerService(id);
      fetchMyServices();
    } catch (err: any) {
      alert(err.message || "Failed to cancel service request");
    }
  };

  const CUSTOMER_SERVICE_STATUS: Record<string, { label: string; className: string; icon: any }> = {
    pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200", icon: Clock },
    approved: { label: "Approved", className: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle },
    rejected: { label: "Rejected", className: "bg-rose-50 text-rose-700 border-rose-200", icon: XCircle },
  };

  const getServiceStatusConfig = (status: string) => {
    const norm = (status || 'pending').toLowerCase();
    if (norm === 'active') return CUSTOMER_SERVICE_STATUS.approved;
    if (norm === 'inactive') return CUSTOMER_SERVICE_STATUS.rejected;
    return CUSTOMER_SERVICE_STATUS[norm] || CUSTOMER_SERVICE_STATUS.pending;
  };

  // Validation and booking handlers
  const validateForm = useCallback(() => {
    const errors: Record<string, string> = {};
    if (!customerName.trim()) errors.customerName = "Customer name is required";
    if (!customerPhone.trim()) errors.customerPhone = "Phone number is required";
    if (!customerAddress.trim()) errors.customerAddress = "Service address is required";
    if (!preSelectedWorker && !formWorkerId) errors.worker = "Please select a worker";
    if (!preSelectedService && !formServiceName) errors.service = "Please select a service";
    if (!bookingDate) errors.bookingDate = "Booking date is required";
    if (!bookingTime) errors.bookingTime = "Booking time is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [customerName, customerPhone, customerAddress, preSelectedWorker, formWorkerId, preSelectedService, formServiceName, bookingDate, bookingTime]);

  const fetchMyBookings = useCallback(async () => {
    setBookingsLoading(true);
    setBookingsError(null);
    try {
      const data = await api.getUserBookings({ limit: 50 });
      setMyBookings(data.bookings || []);
    } catch (err: any) {
      setBookingsError(err.message || "Failed to fetch bookings");
      setMyBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  const fetchWorkersList = useCallback(async () => {
    try {
      const data = await api.getPublicWorkers({ limit: 100 });
      const workersArray = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
      setWorkersList(workersArray);
    } catch {
      setWorkersList([]);
    }
  }, []);

  const fetchServicesList = useCallback(async () => {
    try {
      const data = await api.getActiveServices({ limit: 100 });
      setServicesList(data.services || []);
    } catch {
      setServicesList([]);
    }
  }, []);

  const handleBookingSubmit = useCallback(async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const bookingData = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        workerName: preSelectedWorker?.name || formWorkerName,
        workerId: preSelectedWorker?._id || formWorkerId || undefined,
        workerService: preSelectedService || formServiceName,
        bookingDate,
        bookingTime,
        notes: notes.trim(),
        paymentMode,
        status: "Pending",
        createdAt: new Date().toISOString(),
      };

      await api.createBooking(bookingData);
      setSubmitSuccess(true);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");
      setBookingDate("");
      setBookingTime("");
      setNotes("");
      setPaymentMode("Cash");
      setFormWorkerId("");
      setFormWorkerName("");
      setFormServiceName("");
      fetchMyBookings();
    } catch (err: any) {
      setSubmitError(err.message || "Failed to create booking. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }, [customerName, customerPhone, customerAddress, preSelectedWorker, formWorkerName, formWorkerId, preSelectedService, formServiceName, bookingDate, bookingTime, notes, paymentMode, validateForm, fetchMyBookings]);

  useEffect(() => {
    if (sidebarView === "booking") {
      fetchMyBookings();
    }
  }, [sidebarView, fetchMyBookings]);

  useEffect(() => {
    if (bookingModalOpen) {
      if (!preSelectedWorker) fetchWorkersList();
      if (!preSelectedService) fetchServicesList();
    }
  }, [bookingModalOpen, preSelectedWorker, preSelectedService, fetchWorkersList, fetchServicesList]);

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
            <span className="text-sm font-bold text-[#111827]">
              Customer Panel Dashboard
            </span>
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
                onClick={() => {
                  setSidebarView(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                    ? "bg-gradient-to-r from-[#FEF3C7] to-[#FDE68A] text-[#92400E] border-l-2 border-[#D97706] shadow-sm"
                    : "text-[#374151] hover:bg-[#FFFBEB] hover:text-[#111827]"
                  }`}
              >
                <Icon
                  size={18}
                  className={isActive ? "text-[#D97706]" : "text-[#9CA3AF]"}
                />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#FDE68A]">
          <button
            onClick={() => {
              if (onSignOut) {
                onSignOut();
              } else {
                onNavigate("home");
              }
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
        <div className="min-h-14 bg-white border-b border-[#FDE68A] flex items-center justify-between px-4 sm:px-6 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden text-[#6B7280] hover:text-[#111827]"
            >
              <Menu size={20} />
            </button>

            <h1 className="text-base sm:text-lg font-semibold text-[#111827]">
              {sidebarView === "overview"
                ? `${roleLabel} Dashboard`
                : sidebarView.charAt(0).toUpperCase() + sidebarView.slice(1)}
            </h1>
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6">
          {sidebarView === "overview" && (
            <div className="bg-white border border-[#FDE68A] rounded-xl p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-[#111827] mb-1">
                Welcome, {userData?.name || "Customer"}
              </h2>
              <p className="text-sm text-[#6B7280]">
                This is your customer dashboard. You can book workers, view
                services, and manage your bookings from the sidebar.
              </p>
            </div>
          )}

          {sidebarView === "booking" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827]">Booking</h2>
                  <p className="text-sm text-[#6B7280]">Manage your service bookings</p>
                </div>
                <Button
                  onClick={() => {
                    if (!preSelectedWorker) fetchWorkersList();
                    if (!preSelectedService) fetchServicesList();
                    setCustomerName(userData?.name || "");
                    setCustomerPhone(userData?.phone || "");
                    setFormWorkerId(preSelectedWorker?._id || "");
                    setFormWorkerName(preSelectedWorker?.name || "");
                    setFormServiceName(preSelectedService || "");
                    setSubmitError(null);
                    setSubmitSuccess(false);
                    setFormErrors({});
                    setBookingModalOpen(true);
                  }}
                  className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm"
                >
                  <Plus size={16} /> Create New Booking
                </Button>
              </div>

              {/* Booking Modal */}
              <Dialog open={bookingModalOpen} onOpenChange={(open) => {
                if (!isSubmitting) {
                  setBookingModalOpen(open);
                  if (!open) {
                    setSubmitError(null);
                    setSubmitSuccess(false);
                  }
                }
              }}>
                <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Booking</DialogTitle>
                    <DialogDescription>
                      Fill in the details below to book a service worker.
                    </DialogDescription>
                  </DialogHeader>

                  {submitSuccess ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <CheckCircle size={48} className="text-emerald-500 mb-3" />
                      <p className="text-lg font-semibold text-[#111827]">Booking Created Successfully!</p>
                      <p className="text-sm text-[#6B7280] mt-1">Your booking has been registered.</p>
                      <Button
                        onClick={() => {
                          setBookingModalOpen(false);
                          setSubmitSuccess(false);
                        }}
                        className="mt-4 bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white"
                      >
                        Close
                      </Button>
                    </div>
                  ) : (
                    <div className="grid gap-4 py-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="customerName">Customer Name <span className="text-red-500">*</span></Label>
                          <Input
                            id="customerName"
                            value={customerName}
                            onChange={(e) => { setCustomerName(e.target.value); setFormErrors(prev => ({ ...prev, customerName: "" })); }}
                            placeholder="Enter your name"
                            className={formErrors.customerName ? "border-red-400" : ""}
                          />
                          {formErrors.customerName && <p className="text-xs text-red-500">{formErrors.customerName}</p>}
                        </div>

                        <div className="grid gap-2">
                          <Label htmlFor="customerPhone">Phone Number <span className="text-red-500">*</span></Label>
                          <Input
                            id="customerPhone"
                            value={customerPhone}
                            onChange={(e) => { setCustomerPhone(e.target.value); setFormErrors(prev => ({ ...prev, customerPhone: "" })); }}
                            placeholder="Enter phone number"
                            className={formErrors.customerPhone ? "border-red-400" : ""}
                          />
                          {formErrors.customerPhone && <p className="text-xs text-red-500">{formErrors.customerPhone}</p>}
                        </div>
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="customerAddress">Service Address <span className="text-red-500">*</span></Label>
                        <Input
                          id="customerAddress"
                          value={customerAddress}
                          onChange={(e) => { setCustomerAddress(e.target.value); setFormErrors(prev => ({ ...prev, customerAddress: "" })); }}
                          placeholder="Enter service address"
                          className={formErrors.customerAddress ? "border-red-400" : ""}
                        />
                        {formErrors.customerAddress && <p className="text-xs text-red-500">{formErrors.customerAddress}</p>}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label>Worker <span className="text-red-500">*</span></Label>
                          {preSelectedWorker ? (
                            <div className="flex items-center gap-2 h-9 px-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-sm text-[#111827]">
                              <Wrench size={14} className="text-[#D97706] shrink-0" />
                              <span className="font-medium truncate">{preSelectedWorker.name}</span>
                            </div>
                          ) : (
                            <Select value={formWorkerId} onValueChange={(value) => {
                              const worker = workersList.find(w => w._id === value);
                              setFormWorkerId(value);
                              setFormWorkerName(worker?.name || "");
                              setFormErrors(prev => ({ ...prev, worker: "" }));
                            }}>
                              <SelectTrigger className={formErrors.worker ? "border-red-400" : ""}>
                                <SelectValue placeholder="Select a worker" />
                              </SelectTrigger>
                              <SelectContent>
                                {workersList.length === 0 ? (
                                  <SelectItem value="-" disabled>No workers available</SelectItem>
                                ) : (
                                  workersList.map(w => (
                                    <SelectItem key={w._id} value={w._id}>
                                      {w.name} - {typeof w.category === "object" ? w.category?.name : w.category || "General"}
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          )}
                          {formErrors.worker && <p className="text-xs text-red-500">{formErrors.worker}</p>}
                        </div>

                        <div className="grid gap-2">
                          <Label>Service <span className="text-red-500">*</span></Label>
                          {preSelectedService ? (
                            <div className="flex items-center gap-2 h-9 px-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-sm text-[#111827]">
                              <Briefcase size={14} className="text-[#D97706] shrink-0" />
                              <span className="font-medium truncate">{preSelectedService}</span>
                            </div>
                          ) : (
                            <Select value={formServiceName} onValueChange={(value) => {
                              setFormServiceName(value);
                              setFormErrors(prev => ({ ...prev, service: "" }));
                            }}>
                              <SelectTrigger className={formErrors.service ? "border-red-400" : ""}>
                                <SelectValue placeholder="Select a service" />
                              </SelectTrigger>
                              <SelectContent>
                                {servicesList.length === 0 ? (
                                  <SelectItem value="-" disabled>No services available</SelectItem>
                                ) : (
                                  servicesList.map(s => (
                                    <SelectItem key={s._id} value={s.name}>{s.name}</SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          )}
                          {formErrors.service && <p className="text-xs text-red-500">{formErrors.service}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="bookingDate">Booking Date <span className="text-red-500">*</span></Label>
                          <Input
                            id="bookingDate"
                            type="date"
                            value={bookingDate}
                            onChange={(e) => { setBookingDate(e.target.value); setFormErrors(prev => ({ ...prev, bookingDate: "" })); }}
                            className={formErrors.bookingDate ? "border-red-400" : ""}
                          />
                          {formErrors.bookingDate && <p className="text-xs text-red-500">{formErrors.bookingDate}</p>}
                        </div>

                        <div className="grid gap-2">
                          <Label htmlFor="bookingTime">Booking Time <span className="text-red-500">*</span></Label>
                          <Input
                            id="bookingTime"
                            type="time"
                            value={bookingTime}
                            onChange={(e) => { setBookingTime(e.target.value); setFormErrors(prev => ({ ...prev, bookingTime: "" })); }}
                            className={formErrors.bookingTime ? "border-red-400" : ""}
                          />
                          {formErrors.bookingTime && <p className="text-xs text-red-500">{formErrors.bookingTime}</p>}
                        </div>
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="notes">Problem Description / Notes</Label>
                        <Textarea
                          id="notes"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Describe the problem or add notes..."
                          rows={3}
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label>Payment Mode</Label>
                        <Select value={paymentMode} onValueChange={setPaymentMode}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select payment mode" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Cash">Cash</SelectItem>
                            <SelectItem value="Online">Online</SelectItem>
                            <SelectItem value="Pay after service">Pay after service</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {submitError && (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                          <AlertCircle size={16} />
                          {submitError}
                        </div>
                      )}

                      <Button
                        onClick={handleBookingSubmit}
                        disabled={isSubmitting}
                        className="w-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            Creating booking...
                          </>
                        ) : (
                          "Confirm Booking"
                        )}
                      </Button>
                    </div>
                  )}
                </DialogContent>
              </Dialog>

              {/* My Bookings */}
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-[#111827]">My Bookings</h3>

                {bookingsLoading && (
                  <div className="flex items-center justify-center py-8 text-[#6B7280]">
                    <Loader2 size={20} className="mr-2 animate-spin text-[#D97706]" />
                    <span className="text-sm font-medium">Loading bookings...</span>
                  </div>
                )}

                {!bookingsLoading && bookingsError && (
                  <div className="flex flex-col items-center justify-center py-8 text-center bg-white border border-[#FDE68A] rounded-xl">
                    <AlertCircle size={40} className="mb-3 text-red-400" />
                    <p className="text-sm text-[#374151] font-medium mb-1">Failed to load bookings</p>
                    <p className="text-xs text-[#6B7280] mb-3">{bookingsError}</p>
                    <Button onClick={fetchMyBookings} size="sm" className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3">
                      <RefreshCw size={12} className="mr-1" /> Retry
                    </Button>
                  </div>
                )}

                {!bookingsLoading && !bookingsError && myBookings.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-center bg-white border border-[#FDE68A] rounded-xl">
                    <CalendarDays size={40} className="mb-3 text-[#D97706] opacity-40" />
                    <p className="text-sm text-[#374151] font-medium">No bookings yet</p>
                    <p className="text-xs text-[#6B7280] mt-1">Create your first booking by clicking the button above.</p>
                  </div>
                )}

                {!bookingsLoading && !bookingsError && myBookings.length > 0 && (
                  <div className="grid gap-3">
                    {myBookings.map((booking) => {
                      const statusKey = (booking.status || "pending").toLowerCase();
                      const statusConfig = STATUS_CONFIG[statusKey] || STATUS_CONFIG.pending;
                      const StatusIcon = statusConfig.icon;

                      return (
                        <Card key={booking._id} className="border-[#FDE68A] shadow-sm">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                  <span className="text-sm font-semibold text-[#111827]">{booking.workerName || "Worker"}</span>
                                  <Badge variant="outline" className="text-[10px] bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]">
                                    {booking.workerService || booking.service || "Service"}
                                  </Badge>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 text-xs text-[#6B7280]">
                                  <div className="flex items-center gap-1">
                                    <CalendarDays size={12} />
                                    <span>{booking.bookingDate ? formatDate(booking.bookingDate) : formatDate(booking.date)}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Clock size={12} />
                                    <span>{booking.bookingTime || booking.time || "N/A"}</span>
                                  </div>
                                  {(booking.customerAddress || booking.location) && (
                                    <div className="flex items-center gap-1 sm:col-span-2">
                                      <MapPin size={12} />
                                      <span className="truncate">{booking.customerAddress || booking.location}</span>
                                    </div>
                                  )}
                                </div>
                                {booking.notes && (
                                  <p className="text-xs text-[#6B7280] mt-2 italic line-clamp-2">{booking.notes}</p>
                                )}
                              </div>
                              <Badge variant="outline" className={`shrink-0 ${statusConfig.className}`}>
                                <StatusIcon size={12} />
                                {statusConfig.label}
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {sidebarView === "workers" && (
            <div className="space-y-4">
              {/* Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827]">Workers</h2>
                  <p className="text-sm text-[#6B7280]">Browse and book available workers</p>
                </div>
                <Button
                  onClick={() => setAddWorkerOpen(true)}
                  size="sm"
                  className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-xs h-8 px-3 gap-1"
                >
                  <UserPlus size={14} /> Add Worker
                </Button>
              </div>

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
                    <option value="available">Available</option>
                    <option value="busy">Busy</option>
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
                <div className="flex flex-col items-center justify-center py-12 text-center bg-white border border-[#FDE68A] rounded-xl">
                  <Briefcase size={40} className="mb-3 text-[#D97706] opacity-40" />
                  <p className="text-sm text-[#374151] font-medium">
                    {searchQuery || categoryFilter !== "all" || statusFilter !== "all"
                      ? "No workers match your search"
                      : "No workers found"}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1">
                    {searchQuery || categoryFilter !== "all" || statusFilter !== "all"
                      ? "Try adjusting your search or filters."
                      : "Add a worker by clicking the 'Add Worker' button above."}
                  </p>
                </div>
              )}

              {/* Workers Grid */}
              {(() => {
                const safeWorkers = Array.isArray(workers) ? workers : [];
                const workersTotalPages = Math.max(1, Math.ceil(safeWorkers.length / workersItemsPerPage));
                const workersStart = (workersCurrentPage - 1) * workersItemsPerPage;
                const paginatedWorkers = safeWorkers.slice(workersStart, workersStart + workersItemsPerPage);

                return (
                  <>
                    {!workersLoading && !workersError && safeWorkers.length > 0 && (
                      <p className="text-xs text-[#6B7280]">
                        Showing <span className="font-semibold text-[#111827]">{workersStart + 1}–{Math.min(workersStart + workersItemsPerPage, safeWorkers.length)}</span> of{" "}
                        <span className="font-semibold text-[#111827]">{safeWorkers.length}</span> worker{safeWorkers.length !== 1 ? 's' : ''}
                      </p>
                    )}

                    {!workersLoading && !workersError && paginatedWorkers.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {paginatedWorkers.map((worker) => {
                          const isAvail = worker.isAvailable !== undefined ? worker.isAvailable : true;
                          const categoryName = getCategoryName(worker);

                          return (
                            <div key={worker._id} className="bg-white border border-[#FDE68A] rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col">
                              <div className="flex items-start gap-3 mb-3">
                                <img
                                  src={getWorkerProfileImage(worker)}
                                  alt={worker?.name || "Worker"}
                                  className="w-12 h-12 rounded-full object-cover border-2 border-orange-200 bg-orange-50 shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70) + 1}`;
                                  }}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-semibold text-[#111827] truncate">{worker?.name || "Worker"}</div>
                                  <div className="text-xs text-[#D97706] font-medium truncate">{categoryName}</div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    {worker?.rating ? (
                                      <span className="text-xs text-[#B45309] font-medium">{worker.rating} ★</span>
                                    ) : (
                                      <span className="text-xs text-[#9CA3AF]">No ratings</span>
                                    )}
                                    <span className="text-xs text-[#6B7280]">{worker?.jobsCompleted ?? 0} jobs</span>
                                  </div>
                                </div>
                                <Badge variant="outline" className={`text-[10px] shrink-0 ${isAvail ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                                  {isAvail ? "Available" : "Busy"}
                                </Badge>
                              </div>

                              <div className="grid grid-cols-2 gap-y-1.5 text-xs mb-3 flex-1">
                                <div className="flex items-center gap-1 text-[#6B7280]">
                                  <Phone size={10} />
                                  <span>{worker?.phone || "N/A"}</span>
                                </div>
                                <div className="flex items-center gap-1 text-[#6B7280]">
                                  <IndianRupee size={10} />
                                  <span>{worker?.hourlyRate ? `₹${worker.hourlyRate}/hr` : "N/A"}</span>
                                </div>
                                <div className="flex items-center gap-1 text-[#6B7280]">
                                  <MapPin size={10} />
                                  <span>{worker?.city || "N/A"}</span>
                                </div>
                                <div className="flex items-center gap-1 text-[#6B7280]">
                                  <Briefcase size={10} />
                                  <span>{worker?.experience || "N/A"}</span>
                                </div>
                              </div>

                              <button
                                onClick={() => navigateToBooking(worker, categoryName)}
                                className="w-full h-8 rounded-lg bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white text-xs font-medium flex items-center justify-center gap-1 transition-all shadow-sm"
                              >
                                <CalendarDays size={12} /> Book Worker
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {!workersLoading && !workersError && paginatedWorkers.length > 0 && (
                      <DataPagination
                        currentPage={workersCurrentPage}
                        totalPages={Math.max(1, Math.ceil(safeWorkers.length / workersItemsPerPage))}
                        total={safeWorkers.length}
                        itemsPerPage={workersItemsPerPage}
                        onPageChange={setWorkersCurrentPage}
                      />
                    )}
                  </>
                );
              })()}

              <CustomerAddWorkerModal
                open={addWorkerOpen}
                onOpenChange={setAddWorkerOpen}
                onSuccess={() => {
                  fetchWorkers();
                  fetchCategories();
                }}
              />
            </div>
          )}

          {sidebarView === "services" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827]">Services</h2>
                  <p className="text-sm text-[#6B7280]">Request and manage your custom services</p>
                </div>
                <Button
                  onClick={openAddServiceModal}
                  className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm gap-1.5"
                >
                  <Plus size={16} /> Add Service
                </Button>
              </div>

              {/* Service Modal */}
              <Dialog open={isServiceModalOpen} onOpenChange={(open) => {
                if (!serviceFormSubmitting) {
                  setIsServiceModalOpen(open);
                  if (!open) {
                    setServiceFormError(null);
                    setServiceFormSuccess(null);
                  }
                }
              }}>
                <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto bg-white border-[#FDE68A]">
                  <DialogHeader>
                    <DialogTitle className="text-[#111827] flex items-center gap-2">
                      <div className="w-6 h-6 bg-gradient-to-br from-[#D97706] to-[#F59E0B] rounded flex items-center justify-center">
                        {selectedService ? <Edit size={12} className="text-white" /> : <Plus size={12} className="text-white" />}
                      </div>
                      {selectedService ? "Edit Service Request" : "Add Service Request"}
                    </DialogTitle>
                    <DialogDescription className="text-[#6B7280]">
                      {selectedService ? "Update details for your service request." : "Fill in the service request details below."}
                    </DialogDescription>
                  </DialogHeader>

                  <form onSubmit={handleServiceFormSubmit} className="space-y-4 py-2">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Service Name <span className="text-red-500">*</span></Label>
                      <Input
                        id="name"
                        value={serviceFormData.name}
                        onChange={(e) => setServiceFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g. Need kitchen plumbing help"
                        disabled={serviceFormSubmitting}
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="description">Description <span className="text-red-500">*</span></Label>
                      <Textarea
                        id="description"
                        value={serviceFormData.description}
                        onChange={(e) => setServiceFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe what help you need..."
                        rows={3}
                        disabled={serviceFormSubmitting}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="categoryType">Category Type</Label>
                        <Select
                          value={serviceFormData.categoryType}
                          onValueChange={(value) => setServiceFormData(prev => ({ ...prev, categoryType: value }))}
                          disabled={serviceFormSubmitting}
                        >
                          <SelectTrigger id="categoryType">
                            <SelectValue placeholder="Select Category" />
                          </SelectTrigger>
                          <SelectContent>
                            {CATEGORY_OPTIONS.map((cat) => (
                              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="city">City / Location <span className="text-red-500">*</span></Label>
                        <Input
                          id="city"
                          value={serviceFormData.city}
                          onChange={(e) => setServiceFormData(prev => ({ ...prev, city: e.target.value }))}
                          placeholder="e.g. Mumbai"
                          disabled={serviceFormSubmitting}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="budget">Expected Price / Budget (₹)</Label>
                        <Input
                          id="budget"
                          type="number"
                          value={serviceFormData.budget}
                          onChange={(e) => setServiceFormData(prev => ({ ...prev, budget: e.target.value }))}
                          placeholder="e.g. 1500"
                          disabled={serviceFormSubmitting}
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="preferredDate">Preferred Date (Optional)</Label>
                        <Input
                          id="preferredDate"
                          type="date"
                          value={serviceFormData.preferredDate}
                          onChange={(e) => setServiceFormData(prev => ({ ...prev, preferredDate: e.target.value }))}
                          disabled={serviceFormSubmitting}
                        />
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="preferredTime">Preferred Time (Optional)</Label>
                      <Input
                        id="preferredTime"
                        type="time"
                        value={serviceFormData.preferredTime}
                        onChange={(e) => setServiceFormData(prev => ({ ...prev, preferredTime: e.target.value }))}
                        disabled={serviceFormSubmitting}
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="notes">Additional Notes (Optional)</Label>
                      <Textarea
                        id="notes"
                        value={serviceFormData.notes}
                        onChange={(e) => setServiceFormData(prev => ({ ...prev, notes: e.target.value }))}
                        placeholder="Any other instructions for the service worker..."
                        rows={2}
                        disabled={serviceFormSubmitting}
                      />
                    </div>

                    {serviceFormError && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{serviceFormError}</span>
                      </div>
                    )}

                    {serviceFormSuccess && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                        <CheckCircle size={16} className="shrink-0" />
                        <span>{serviceFormSuccess}</span>
                      </div>
                    )}

                    <DialogFooter className="gap-2 sm:gap-0">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsServiceModalOpen(false)}
                        disabled={serviceFormSubmitting}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={serviceFormSubmitting}
                        className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm"
                      >
                        {serviceFormSubmitting ? (
                          <>
                            <Loader2 size={16} className="animate-spin mr-1.5" />
                            Submitting...
                          </>
                        ) : selectedService ? (
                          "Update Request"
                        ) : (
                          "Submit Request"
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>

              {/* View Details Modal */}
              <Dialog open={viewCustomerServiceOpen} onOpenChange={setViewCustomerServiceOpen}>
                <DialogContent className="sm:max-w-[500px] bg-white border-[#FDE68A]">
                  <DialogHeader>
                    <DialogTitle className="text-[#111827] flex items-center gap-2">
                      <Eye size={18} className="text-[#D97706]" />
                      Service Request Details
                    </DialogTitle>
                  </DialogHeader>
                  {viewCustomerService && (
                    <div className="space-y-4 text-sm">
                      <div className="flex justify-between items-center pb-3 border-b border-[#FDE68A]">
                        <div>
                          <h3 className="font-semibold text-base text-[#111827]">{viewCustomerService.name}</h3>
                          <p className="text-xs text-[#6B7280]">Category: {viewCustomerService.categoryType || "General"}</p>
                        </div>
                        {(() => {
                          const conf = getServiceStatusConfig(viewCustomerService.status);
                          const Icon = conf.icon;
                          return (
                            <Badge variant="outline" className={`${conf.className} gap-1`}>
                              <Icon size={12} />
                              {conf.label}
                            </Badge>
                          );
                        })()}
                      </div>

                      <div className="bg-[#FFFBEB] p-3 rounded-lg border border-[#FDE68A] space-y-1.5">
                        <div className="text-xs text-[#92400E] font-bold uppercase tracking-wider">Description</div>
                        <p className="text-[#374151] whitespace-pre-wrap">{viewCustomerService.description}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <span className="text-xs text-[#6B7280] block font-medium">City / Location</span>
                          <span className="font-semibold text-[#111827]">{viewCustomerService.city}</span>
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <span className="text-xs text-[#6B7280] block font-medium">Budget</span>
                          <span className="font-semibold text-[#111827]">{viewCustomerService.budget ? `₹${viewCustomerService.budget}` : "N/A"}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <span className="text-xs text-[#6B7280] block font-medium">Preferred Date</span>
                          <span className="font-semibold text-[#111827]">{viewCustomerService.preferredDate ? formatDate(viewCustomerService.preferredDate) : "Any Date"}</span>
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <span className="text-xs text-[#6B7280] block font-medium">Preferred Time</span>
                          <span className="font-semibold text-[#111827]">{viewCustomerService.preferredTime || "Any Time"}</span>
                        </div>
                      </div>

                      {viewCustomerService.notes && (
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          <span className="text-xs text-[#6B7280] block font-medium">Additional Notes</span>
                          <p className="text-xs text-[#374151] mt-0.5">{viewCustomerService.notes}</p>
                        </div>
                      )}
                    </div>
                  )}
                  <Button
                    onClick={() => setViewCustomerServiceOpen(false)}
                    className="w-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white"
                  >
                    Close
                  </Button>
                </DialogContent>
              </Dialog>

              {/* Service Requests List */}
              <div className="space-y-4">
                {customerServicesLoading && (
                  <div className="flex items-center justify-center py-8 text-[#6B7280]">
                    <Loader2 size={20} className="mr-2 animate-spin text-[#D97706]" />
                    <span className="text-sm font-medium">Loading service requests...</span>
                  </div>
                )}

                {!customerServicesLoading && customerServicesError && (
                  <div className="flex flex-col items-center justify-center py-8 text-center bg-white border border-[#FDE68A] rounded-xl">
                    <AlertCircle size={40} className="mb-3 text-red-400" />
                    <p className="text-sm text-[#374151] font-medium mb-1">Failed to load services</p>
                    <p className="text-xs text-[#6B7280] mb-3">{customerServicesError}</p>
                    <Button onClick={fetchMyServices} size="sm" className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3">
                      <RefreshCw size={12} className="mr-1" /> Retry
                    </Button>
                  </div>
                )}

                {!customerServicesLoading && !customerServicesError && customerServices.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-center bg-white border border-[#FDE68A] rounded-xl">
                    <Layers size={40} className="mb-3 text-[#D97706] opacity-40" />
                    <p className="text-sm text-[#374151] font-medium">No services added yet. Add your first service request.</p>
                  </div>
                )}

                {!customerServicesLoading && !customerServicesError && customerServices.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {customerServices.map((service) => {
                      const statusConfig = getServiceStatusConfig(service.status);
                      const StatusIcon = statusConfig.icon;
                      const isPending = (service.status || 'pending').toLowerCase() === 'pending';

                      return (
                        <Card key={service._id} className="border-[#FDE68A] shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                          <CardContent className="p-4 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-start gap-2 mb-2">
                                <h4 className="font-semibold text-sm text-[#111827] line-clamp-1">{service.name}</h4>
                                <Badge variant="outline" className={`${statusConfig.className} shrink-0 text-[10px] gap-1 px-1.5 py-0.5`}>
                                  <StatusIcon size={10} />
                                  {statusConfig.label}
                                </Badge>
                              </div>
                              <p className="text-xs text-[#6B7280] line-clamp-2 mb-3 h-8">{service.description}</p>
                              
                              <div className="grid grid-cols-2 gap-y-1.5 text-[11px] text-[#6B7280] border-t border-slate-100 pt-2.5 mb-3">
                                <div>
                                  <span className="block text-[10px] font-medium text-slate-400">Budget</span>
                                  <span className="font-medium text-slate-700">{service.budget ? `₹${service.budget}` : "N/A"}</span>
                                </div>
                                <div>
                                  <span className="block text-[10px] font-medium text-slate-400">Location</span>
                                  <span className="font-medium text-slate-700 truncate block">{service.city || "N/A"}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2 border-t border-slate-100 pt-2.5 mt-auto">
                              <button
                                onClick={() => {
                                  setViewCustomerService(service);
                                  setViewCustomerServiceOpen(true);
                                }}
                                className="flex-1 h-8 rounded-lg border border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs flex items-center justify-center gap-1 transition-all"
                              >
                                <Eye size={12} /> View
                              </button>
                              
                              <button
                                onClick={() => openEditServiceModal(service)}
                                disabled={!isPending}
                                className={`flex-1 h-8 rounded-lg border text-xs flex items-center justify-center gap-1 transition-all ${
                                  isPending 
                                    ? "border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7]" 
                                    : "border-slate-100 text-slate-300 cursor-not-allowed bg-slate-50"
                                }`}
                                title={isPending ? "Edit service request" : "Only pending service requests can be edited"}
                              >
                                <Edit size={12} /> Edit
                              </button>
                              
                              <button
                                onClick={() => handleCancelService(service._id)}
                                disabled={!isPending}
                                className={`flex-1 h-8 rounded-lg border text-xs flex items-center justify-center gap-1 transition-all ${
                                  isPending 
                                    ? "border-red-200 text-red-600 hover:bg-red-50" 
                                    : "border-slate-100 text-slate-300 cursor-not-allowed bg-slate-50"
                                }`}
                                title={isPending ? "Cancel service request" : "Only pending service requests can be cancelled"}
                              >
                                <Trash2 size={12} /> Cancel
                              </button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function WorkerTrackingButton({ bookingId }: { bookingId: string }) {
  const [isTrackingActive, setIsTrackingActive] = useState(false);
  const [workerId, setWorkerId] = useState(
    () => localStorage.getItem("workerProfileId") || ""
  );
  const [showIdInput, setShowIdInput] = useState(
    !localStorage.getItem("workerProfileId")
  );
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isTrackingActive || !bookingId || !workerId) return;

    socket.emit("joinBookingRoom", { bookingId });

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        socket.emit("workerLocationUpdate", {
          bookingId,
          workerId,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        console.error("Location error:", error);

        if (error.code === error.PERMISSION_DENIED) {
          setIsTrackingActive(false);
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      }
    );

    watchIdRef.current = watchId;

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isTrackingActive, bookingId, workerId]);

  const handleToggleTracking = () => {
    if (!workerId) {
      setShowIdInput(true);
      return;
    }

    setIsTrackingActive((prev) => !prev);
  };

  const handleSaveWorkerId = () => {
    if (workerId.trim()) {
      localStorage.setItem("workerProfileId", workerId.trim());
      setShowIdInput(false);
    }
  };

  if (showIdInput) {
    return (
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={workerId}
          onChange={(e) => setWorkerId(e.target.value)}
          placeholder="Your Worker ID"
          className="w-24 h-7 text-[10px] border border-[#FDE68A] rounded-lg px-2 outline-none focus:border-[#D97706] bg-white"
        />

        <button
          onClick={handleSaveWorkerId}
          className="text-[10px] font-medium text-white bg-[#D97706] hover:bg-[#B45309] px-2 py-1 rounded-lg transition-colors h-7"
        >
          Save
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleToggleTracking}
      className={`flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${isTrackingActive
          ? "bg-green-100 text-green-700 hover:bg-green-200"
          : "bg-[#FFFBEB] text-[#D97706] hover:bg-[#FEF3C7]"
        }`}
    >
      <Navigation
        size={12}
        className={isTrackingActive ? "animate-pulse" : ""}
      />
      {isTrackingActive ? "Tracking Live" : "Start Tracking"}
    </button>
  );
}