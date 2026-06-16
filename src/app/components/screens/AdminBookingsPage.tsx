import { useState, useEffect, useCallback } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import {
  Calendar,
  Search,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle,
  XCircle,
  MapPin,
  User,
  Phone,
  Mail,
  IndianRupee,
  FileText,
  Download,
  X,
  Eye,
  CalendarDays,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { api, AdminBooking } from "../../../api";
import DataPagination from "../ui/DataPagination";

interface AdminBookingsPageProps {
  onExport?: () => void;
}

const ALL_STATUSES = ["pending", "verified", "confirmed", "in progress", "completed", "cancelled"];

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200", icon: Clock },
  verified: { label: "Verified", className: "bg-sky-50 text-sky-700 border-sky-200", icon: CheckCircle },
  confirmed: { label: "Confirmed", className: "bg-blue-50 text-blue-700 border-blue-200", icon: Calendar },
  "in progress": { label: "In Progress", className: "bg-purple-50 text-purple-700 border-purple-200", icon: TrendingUp },
  completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-600 border-red-200", icon: XCircle },
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
}

function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function formatCurrency(amount: number): string {
  return "₹" + amount.toLocaleString("en-IN");
}

function getBookingSummary(bookings: AdminBooking[]) {
  return {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === "pending").length,
    verified: bookings.filter((b) => b.status === "verified").length,
    confirmed: bookings.filter((b) => b.status === "confirmed").length,
    inProgress: bookings.filter((b) => b.status === "in progress").length,
    completed: bookings.filter((b) => b.status === "completed").length,
    cancelled: bookings.filter((b) => b.status === "cancelled").length,
  };
}

export default function AdminBookingsPage({ onExport }: AdminBookingsPageProps) {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [bookingsCurrentPage, setBookingsCurrentPage] = useState(1);
  const bookingsItemsPerPage = 10;
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: { status?: string; search?: string; date?: string } = {};
      if (statusFilter !== "all") params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (dateFilter) params.date = dateFilter;
      const data = await api.getBookings(params);
      setBookings(data.bookings || []);
    } catch (err: any) {
      setError(err.message || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, dateFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useEffect(() => {
    const safe = Array.isArray(bookings) ? bookings : [];
    const totalPages = Math.max(1, Math.ceil(safe.length / bookingsItemsPerPage));
    if (bookingsCurrentPage > totalPages) {
      setBookingsCurrentPage(1);
    }
  }, [bookings.length, bookingsCurrentPage, bookingsItemsPerPage]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setBookingsCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleViewDetails = (booking: AdminBooking) => {
    setSelectedBooking(booking);
    setDetailModalOpen(true);
    setStatusUpdateError(null);
  };

  const handleStatusUpdate = async (bookingId: string, newStatus: string) => {
    setStatusUpdating(true);
    setStatusUpdateError(null);
    try {
      const result = await api.updateBookingStatus(bookingId, newStatus);
      if (result.booking) {
        setBookings((prev) =>
          prev.map((b) => (b._id === bookingId ? { ...b, status: newStatus } : b))
        );
        setSelectedBooking((prev) =>
          prev && prev._id === bookingId ? { ...prev, status: newStatus } : prev
        );
      }
    } catch (err: any) {
      setStatusUpdateError(err.message || "Failed to update status");
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleExportCSV = () => {
    if (onExport) {
      onExport();
      return;
    }
    if (bookings.length === 0) return;
    const headers = ["Booking ID", "Customer Name", "Customer Email", "Customer Phone", "Worker Name", "Worker Phone", "Service", "Date", "Time", "Location", "Amount", "Status", "Notes", "Created At"];
    const rows = bookings.map((b) => [
      b._id,
      b.user?.name || b.customerName || "N/A",
      b.user?.email || "N/A",
      b.user?.phone || b.customerPhone || "N/A",
      b.worker?.name || b.workerName || "N/A",
      b.worker?.phone || b.workerPhone || "N/A",
      b.service || (b.worker?.category?.name) || "N/A",
      formatDate(b.date),
      b.time || "N/A",
      b.location || "N/A",
      b.amount.toString(),
      b.status,
      b.notes || "",
      formatDateTime(b.createdAt),
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.map((c) => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bookings-export.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const summary = getBookingSummary(bookings);

  const summaryCards = [
    { label: "Total Bookings", value: summary.total.toString(), icon: CalendarDays, color: "bg-amber-50 text-amber-600" },
    { label: "Pending", value: summary.pending.toString(), icon: Clock, color: "bg-amber-50 text-amber-600" },
    { label: "Verified", value: summary.verified.toString(), icon: CheckCircle, color: "bg-sky-50 text-sky-600" },
    { label: "Confirmed", value: summary.confirmed.toString(), icon: CheckCircle, color: "bg-blue-50 text-blue-600" },
    { label: "In Progress", value: summary.inProgress.toString(), icon: TrendingUp, color: "bg-purple-50 text-purple-600" },
    { label: "Completed", value: summary.completed.toString(), icon: CheckCircle, color: "bg-emerald-50 text-emerald-600" },
    { label: "Cancelled", value: summary.cancelled.toString(), icon: XCircle, color: "bg-red-50 text-red-600" },
  ];

  return (
    <div>
      <div className="mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#111827]">Bookings</h2>
            <p className="text-sm text-[#6B7280]">Manage all bookings</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleExportCSV}
              variant="outline"
              size="sm"
              className="border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs h-9 px-3 gap-1.5"
            >
              <Download size={14} /> Export
            </Button>
            <Button
              onClick={fetchBookings}
              variant="outline"
              size="sm"
              className="border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs h-9 px-3 gap-1.5"
            >
              <RefreshCw size={14} /> Refresh
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-3 mb-4">
          {summaryCards.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white border border-[#FDE68A] rounded-xl p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <div className={`w-8 h-8 ${color} rounded-lg flex items-center justify-center`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className="text-lg sm:text-xl font-bold text-[#111827]">{value}</div>
              <div className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="relative flex-1 min-w-0 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search by customer, worker, location, service..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-3 h-9 rounded-lg border border-[#FDE68A] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setBookingsCurrentPage(1); }}
            className="h-9 rounded-lg border border-[#FDE68A] bg-white text-sm text-[#111827] px-3 focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="confirmed">Confirmed</option>
            <option value="in progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => { setDateFilter(e.target.value); setBookingsCurrentPage(1); }}
            className="h-9 rounded-lg border border-[#FDE68A] bg-white text-sm text-[#111827] px-3 focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
          />
          {(searchQuery || statusFilter !== "all" || dateFilter) && (
            <button
              onClick={() => { setSearchInput(""); setSearchQuery(""); setStatusFilter("all"); setDateFilter(""); setBookingsCurrentPage(1); }}
              className="h-9 px-3 text-xs text-[#6B7280] hover:text-[#111827] flex items-center gap-1"
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-12 text-[#6B7280]">
            <RefreshCw size={20} className="mr-2 animate-spin text-[#D97706]" />
            <span className="text-sm font-medium">Loading bookings...</span>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle size={40} className="mb-3 text-red-400" />
            <p className="text-sm text-[#374151] font-medium mb-1">Failed to load bookings</p>
            <p className="text-xs text-[#6B7280] mb-3">{error}</p>
            <Button
              onClick={fetchBookings}
              size="sm"
              className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3"
            >
              <RefreshCw size={12} className="mr-1" /> Retry
            </Button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && bookings.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <CalendarDays size={40} className="mb-3 text-[#D97706] opacity-40" />
            <p className="text-sm text-[#374151] font-medium">No bookings found</p>
            <p className="text-xs text-[#6B7280] mt-1">Bookings will appear here once customers book services.</p>
          </div>
        )}

        {(() => {
          const safeBookings = Array.isArray(bookings) ? bookings : [];
          const bookingsTotalPages = Math.max(1, Math.ceil(safeBookings.length / bookingsItemsPerPage));
          const bookingsStart = (bookingsCurrentPage - 1) * bookingsItemsPerPage;
          const paginatedBookings = safeBookings.slice(bookingsStart, bookingsStart + bookingsItemsPerPage);

          return (
<>
        {/* Desktop Table */}
        {!loading && !error && paginatedBookings.length > 0 && (
          <div className="hidden md:block bg-white border border-[#FDE68A] rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#FDE68A] bg-[#FFFBEB]">
                    <th className="text-left text-xs text-[#6B7280] font-medium px-4 py-3">Booking ID</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Customer</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Worker</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Service</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Date</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Time</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Location</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Amount</th>
                    <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Status</th>
                    <th className="text-right text-xs text-[#6B7280] font-medium px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedBookings.map((booking) => {
                    const statusCfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
                    const StatusIcon = statusCfg.icon;
                    return (
                      <tr key={booking._id} className="border-b border-[#FDE68A] last:border-0 hover:bg-[#FFFBEB] transition-colors">
                        <td className="px-4 py-3 text-xs font-mono text-[#D97706] font-medium whitespace-nowrap">
                          #{booking._id.slice(-6).toUpperCase()}
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-sm font-medium text-[#111827]">{booking.user?.name || booking.customerName || "N/A"}</div>
                          {booking.user?.email && <div className="text-[10px] text-[#6B7280]">{booking.user.email}</div>}
                        </td>
                        <td className="px-3 py-3 text-sm text-[#374151]">{booking.worker?.name || booking.workerName || "N/A"}</td>
                        <td className="px-3 py-3 text-sm text-[#374151]">
                          {booking.service || booking.workerService || booking.worker?.category?.name || "N/A"}
                        </td>
                        <td className="px-3 py-3 text-sm text-[#6B7280] whitespace-nowrap">{formatDate(booking.date)}</td>
                        <td className="px-3 py-3 text-sm text-[#6B7280] whitespace-nowrap">{booking.time || "N/A"}</td>
                        <td className="px-3 py-3 text-sm text-[#374151] max-w-[120px] truncate">{booking.location || "N/A"}</td>
                        <td className="px-3 py-3 text-sm font-semibold text-[#111827] whitespace-nowrap">{formatCurrency(booking.amount)}</td>
                        <td className="px-3 py-3">
                          <Badge variant="outline" className={`text-[10px] flex items-center gap-1 w-fit ${statusCfg.className}`}>
                            <StatusIcon size={10} />
                            {statusCfg.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            onClick={() => handleViewDetails(booking)}
                            size="sm"
                            variant="outline"
                            className="h-7 text-[10px] px-2 border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] gap-1"
                          >
                            <Eye size={12} /> View
                          </Button>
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
        {!loading && !error && paginatedBookings.length > 0 && (
          <div className="hidden md:block">
            <DataPagination
              currentPage={bookingsCurrentPage}
              totalPages={bookingsTotalPages}
              total={safeBookings.length}
              itemsPerPage={bookingsItemsPerPage}
              onPageChange={setBookingsCurrentPage}
            />
          </div>
        )}

        {/* Mobile Cards */}
        {!loading && !error && paginatedBookings.length > 0 && (
          <div className="md:hidden space-y-3">
            {paginatedBookings.map((booking) => {
              const statusCfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
              const StatusIcon = statusCfg.icon;
              return (
                <div key={booking._id} className="bg-white border border-[#FDE68A] rounded-xl p-4 shadow-sm">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="text-xs font-mono text-[#D97706] font-medium">
                        #{booking._id.slice(-6).toUpperCase()}
                      </div>
                      <div className="text-sm font-semibold text-[#111827] mt-0.5">{booking.user?.name || booking.customerName || "N/A"}</div>
                    </div>
                    <Badge variant="outline" className={`text-[10px] flex items-center gap-1 shrink-0 ${statusCfg.className}`}>
                      <StatusIcon size={10} />
                      {statusCfg.label}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-y-1.5 text-xs mb-3">
                    <div><span className="text-[#6B7280]">Worker:</span> <span className="text-[#111827]">{booking.worker?.name || booking.workerName || "N/A"}</span></div>
                    <div><span className="text-[#6B7280]">Service:</span> <span className="text-[#111827]">{booking.service || booking.workerService || booking.worker?.category?.name || "N/A"}</span></div>
                    <div><span className="text-[#6B7280]">Date:</span> <span className="text-[#111827]">{formatDate(booking.date)}</span></div>
                    <div><span className="text-[#6B7280]">Time:</span> <span className="text-[#111827]">{booking.time || "N/A"}</span></div>
                    <div><span className="text-[#6B7280]">Location:</span> <span className="text-[#111827] truncate">{booking.location || "N/A"}</span></div>
                    <div><span className="text-[#6B7280]">Amount:</span> <span className="text-[#111827] font-semibold">{formatCurrency(booking.amount)}</span></div>
                  </div>
                  <Button
                    onClick={() => handleViewDetails(booking)}
                    size="sm"
                    variant="outline"
                    className="w-full h-8 text-xs border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] gap-1"
                  >
                    <Eye size={12} /> View Details
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        {/* Mobile Pagination */}
        {!loading && !error && paginatedBookings.length > 0 && (
          <div className="md:hidden">
            <DataPagination
              currentPage={bookingsCurrentPage}
              totalPages={bookingsTotalPages}
              total={safeBookings.length}
              itemsPerPage={bookingsItemsPerPage}
              onPageChange={setBookingsCurrentPage}
            />
          </div>
        )}
</>
        );
      })()}
      </div>

      {/* Booking Detail Modal */}
      <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white border-[#FDE68A]">
          <DialogHeader>
            <DialogTitle className="text-[#111827] flex items-center gap-2">
              <CalendarDays size={18} className="text-[#D97706]" />
              Booking Details
            </DialogTitle>
            <DialogDescription className="text-[#6B7280]">
              {selectedBooking && <>Booking #{selectedBooking._id.slice(-6).toUpperCase()}</>}
            </DialogDescription>
          </DialogHeader>

          {selectedBooking && (
            <div className="space-y-4">
              {/* Status Badge + Update */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                {(() => {
                  const statusCfg = STATUS_CONFIG[selectedBooking.status] || STATUS_CONFIG.pending;
                  const StatusIcon = statusCfg.icon;
                  return (
                    <Badge variant="outline" className={`text-xs flex items-center gap-1 px-3 py-1 ${statusCfg.className}`}>
                      <StatusIcon size={12} />
                      {statusCfg.label}
                    </Badge>
                  );
                })()}
                <div className="flex items-center gap-2">
                  <select
                    value={selectedBooking.status}
                    onChange={(e) => handleStatusUpdate(selectedBooking._id, e.target.value)}
                    disabled={statusUpdating}
                    className="h-8 rounded-lg border border-[#FDE68A] bg-white text-xs text-[#111827] px-2 focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_CONFIG[s]?.label || s.charAt(0).toUpperCase() + s.slice(1)}
                      </option>
                    ))}
                  </select>
                  {statusUpdating && <Loader2 size={14} className="animate-spin text-[#D97706]" />}
                </div>
              </div>
              {statusUpdateError && (
                <p className="text-xs text-red-600 text-center">{statusUpdateError}</p>
              )}

              {/* Customer Details */}
              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 sm:p-4">
                <h4 className="text-sm font-semibold text-[#111827] mb-2 flex items-center gap-1.5">
                  <User size={14} className="text-[#D97706]" /> Customer Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 text-sm">
                  <div>
                    <span className="text-[#6B7280] text-xs">Name</span>
                    <p className="text-[#111827] font-medium">{selectedBooking.user?.name || selectedBooking.customerName || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-[#6B7280] text-xs">Email</span>
                    <p className="text-[#111827] flex items-center gap-1">
                      <Mail size={12} className="text-[#9CA3AF]" /> {selectedBooking.user?.email || "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#6B7280] text-xs">Phone</span>
                    <p className="text-[#111827] flex items-center gap-1">
                      <Phone size={12} className="text-[#9CA3AF]" /> {selectedBooking.user?.phone || selectedBooking.customerPhone || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Worker Details */}
              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 sm:p-4">
                <h4 className="text-sm font-semibold text-[#111827] mb-2 flex items-center gap-1.5">
                  <User size={14} className="text-[#D97706]" /> Worker Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 text-sm">
                  <div>
                    <span className="text-[#6B7280] text-xs">Name</span>
                    <p className="text-[#111827] font-medium">{selectedBooking.worker?.name || selectedBooking.workerName || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-[#6B7280] text-xs">Phone</span>
                    <p className="text-[#111827] flex items-center gap-1">
                      <Phone size={12} className="text-[#9CA3AF]" /> {selectedBooking.worker?.phone || selectedBooking.workerPhone || "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#6B7280] text-xs">Service</span>
                    <p className="text-[#111827]">{selectedBooking.service || selectedBooking.workerService || selectedBooking.worker?.category?.name || "N/A"}</p>
                  </div>
                  {selectedBooking.worker?.city && (
                    <div>
                      <span className="text-[#6B7280] text-xs">City</span>
                      <p className="text-[#111827]">{selectedBooking.worker.city}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Booking Info */}
              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 sm:p-4">
                <h4 className="text-sm font-semibold text-[#111827] mb-2 flex items-center gap-1.5">
                  <CalendarDays size={14} className="text-[#D97706]" /> Booking Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 text-sm">
                  <div>
                    <span className="text-[#6B7280] text-xs">Booking ID</span>
                    <p className="text-[#111827] font-mono text-xs">#{selectedBooking._id}</p>
                  </div>
                  <div>
                    <span className="text-[#6B7280] text-xs">Booking Date</span>
                    <p className="text-[#111827]">{formatDate(selectedBooking.date)}</p>
                  </div>
                  <div>
                    <span className="text-[#6B7280] text-xs">Booking Time</span>
                    <p className="text-[#111827]">{selectedBooking.time || "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-[#6B7280] text-xs">Amount</span>
                    <p className="text-[#111827] font-semibold flex items-center gap-1">
                      <IndianRupee size={12} className="text-[#D97706]" /> {selectedBooking.amount.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="col-span-1 sm:col-span-2">
                    <span className="text-[#6B7280] text-xs">Location</span>
                    <p className="text-[#111827] flex items-start gap-1">
                      <MapPin size={12} className="text-[#9CA3AF] mt-0.5 shrink-0" /> {selectedBooking.location || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {selectedBooking.notes && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 sm:p-4">
                  <h4 className="text-sm font-semibold text-[#111827] mb-2 flex items-center gap-1.5">
                    <FileText size={14} className="text-[#D97706]" /> Notes
                  </h4>
                  <p className="text-sm text-[#374151]">{selectedBooking.notes}</p>
                </div>
              )}

              {/* Created Date */}
              <div className="text-xs text-[#9CA3AF] text-center">
                Created: {formatDateTime(selectedBooking.createdAt)}
              </div>
            </div>
          )}

          <div className="mt-2">
            <Button
              onClick={() => setDetailModalOpen(false)}
              className="w-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-sm h-10"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
