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
  Wrench,
  Search,
  RefreshCw,
  AlertCircle,
  Plus,
  Eye,
  Edit,
  Trash2,
  X,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";
import { api, Service } from "../../../api";
import DataPagination from "../ui/DataPagination";

const STATUS_STYLES: Record<string, { label: string; className: string; icon: any }> = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200", icon: Clock },
  approved: { label: "Approved", className: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle },
  rejected: { label: "Rejected", className: "bg-rose-50 text-rose-700 border-rose-200", icon: XCircle },
  active: { label: "Approved", className: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle },
  inactive: { label: "Rejected", className: "bg-rose-50 text-rose-700 border-rose-200", icon: XCircle },
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [form, setForm] = useState({ name: "", description: "", imageUrl: "", status: "active" });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState(false);

  const [viewService, setViewService] = useState<Service | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);

  const [deleteServiceId, setDeleteServiceId] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const [servicesCurrentPage, setServicesCurrentPage] = useState(1);
  const servicesItemsPerPage = 10;

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getServices();
      if (data && data.services) {
        setServices(data.services);
      } else if (Array.isArray(data)) {
        setServices(data as any);
      } else {
        setServices([]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load services");
    } finally {
      setLoading(false);
    }
  }, []);



  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const servicesArray = Array.isArray(services) ? services : [];

  const filtered = servicesArray.filter((s) => {
    if (!searchQuery.trim()) return true;

    const q = searchQuery.toLowerCase();
    const name = s?.name || "";
    const description = s?.description || "";

    return (
      name.toLowerCase().includes(q) ||
      description.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const totalPages = Math.max(
      1, Math.ceil(filtered.length / servicesItemsPerPage)
    );

    if (servicesCurrentPage > totalPages) {
      setServicesCurrentPage(1);
    }
  }, [filtered.length, servicesCurrentPage]);

  const openAddModal = () => {
    setEditingService(null);
    setForm({ name: "", description: "", imageUrl: "", status: "active" });
    setFormError(null);
    setFormSuccess(false);
    setFormSubmitting(false);
    setFormModalOpen(true);
  };

  const openEditModal = (service: Service) => {
    setEditingService(service);
    setForm({
      name: service.name,
      description: service.description || "",
      imageUrl: service.imageUrl || "",
      status: service.status,
    });
    setFormError(null);
    setFormSuccess(false);
    setFormSubmitting(false);
    setFormModalOpen(true);
  };

  const openViewModal = (service: Service) => {
    setViewService(service);
    setViewModalOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    setDeleteServiceId(id);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteServiceId) return;
    try {
      await api.deleteService(deleteServiceId);
      setDeleteModalOpen(false);
      setDeleteServiceId(null);
      fetchServices();
    } catch (err: any) {
      setError(err.message || "Failed to delete service");
      setDeleteModalOpen(false);
    }
  };

  const handleApproveService = async (id: string) => {
    try {
      await api.adminApproveService(id);
      fetchServices();
    } catch (err: any) {
      setError(err.message || "Failed to approve service");
    }
  };

  const handleRejectService = async (id: string) => {
    try {
      await api.adminRejectService(id);
      fetchServices();
    } catch (err: any) {
      setError(err.message || "Failed to reject service");
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(false);

    if (!form.name.trim()) {
      setFormError("Service name is required");
      return;
    }

    setFormSubmitting(true);
    try {
      if (editingService) {
        await api.updateService(editingService._id, {
          name: form.name.trim(),
          description: form.description.trim(),
          imageUrl: form.imageUrl.trim(),
          status: form.status as "active" | "inactive",
        });
      } else {
        await api.createService({
          name: form.name.trim(),
          description: form.description.trim(),
          imageUrl: form.imageUrl.trim(),
          status: form.status as "active" | "inactive",
        });
      }

      setFormSuccess(true);
      setTimeout(() => {
        setFormModalOpen(false);
        setEditingService(null);
        fetchServices();
      }, 1200);
    } catch (err: any) {
      setFormError(err.message || "Failed to save service");
    } finally {
      setFormSubmitting(false);
    }
  };


  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#111827]">Services</h2>
          <p className="text-sm text-[#6B7280]">Manage all worker services</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={fetchServices}
            variant="outline"
            size="sm"
            className="border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs h-9 px-3 gap-1.5"
          >
            <RefreshCw size={14} /> Refresh
          </Button>
          <Button
            onClick={openAddModal}
            size="sm"
            className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-xs h-9 px-3 gap-1.5"
          >
            <Plus size={14} /> Add Service
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            placeholder="Search services..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setServicesCurrentPage(1); }}
            className="w-full pl-9 pr-3 h-9 rounded-lg border border-[#FDE68A] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#D97706] focus:ring-1 focus:ring-[#FDE68A]"
          />
        </div>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="h-9 px-3 text-xs text-[#6B7280] hover:text-[#111827] flex items-center gap-1"
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12 text-[#6B7280]">
          <Loader2 size={20} className="mr-2 animate-spin text-[#D97706]" />
          <span className="text-sm font-medium">Loading services...</span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <AlertCircle size={40} className="mb-3 text-red-400" />
          <p className="text-sm text-[#374151] font-medium mb-1">Failed to load services</p>
          <p className="text-xs text-[#6B7280] mb-3">{error}</p>
          <Button
            onClick={fetchServices}
            size="sm"
            className="bg-[#D97706] hover:bg-[#B45309] text-white text-xs h-8 px-3"
          >
            <RefreshCw size={12} className="mr-1" /> Retry
          </Button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && filtered.length === 0 && services.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Wrench size={40} className="mb-3 text-[#D97706] opacity-40" />
          <p className="text-sm text-[#374151] font-medium">No services found</p>
          <p className="text-xs text-[#6B7280] mt-1">Add your first service by clicking the "Add Service" button above.</p>
        </div>
      )}

      {/* No search results */}
      {!loading && !error && filtered.length === 0 && services.length > 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Search size={40} className="mb-3 text-[#D97706] opacity-40" />
          <p className="text-sm text-[#374151] font-medium">No services match "{searchQuery}"</p>
          <p className="text-xs text-[#6B7280] mt-1">Try a different search term.</p>
        </div>
      )}

      {(() => {
        const safeFiltered = Array.isArray(filtered) ? filtered : [];
        const servicesTotalPages = Math.max(1, Math.ceil(safeFiltered.length / servicesItemsPerPage));
        const servicesStart = (servicesCurrentPage - 1) * servicesItemsPerPage;
        const paginatedServices = safeFiltered.slice(servicesStart, servicesStart + servicesItemsPerPage);

        return (
          <>
            {/* Count */}
            {!loading && !error && safeFiltered.length > 0 && (
              <p className="text-xs text-[#6B7280] mb-3">
                Showing <span className="font-semibold text-[#111827]">{servicesStart + 1}–{Math.min(servicesStart + servicesItemsPerPage, safeFiltered.length)}</span> of{" "}
                <span className="font-semibold text-[#111827]">{safeFiltered.length}</span> service{safeFiltered.length !== 1 ? 's' : ''}
              </p>
            )}

            {/* Desktop Table */}
            {!loading && !error && paginatedServices.length > 0 && (
              <div className="hidden md:block bg-white border border-[#FDE68A] rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#FDE68A] bg-[#FFFBEB]">
                        <th className="text-left text-xs text-[#6B7280] font-medium px-4 py-3">Service</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Description</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Created By</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Status</th>
                        <th className="text-left text-xs text-[#6B7280] font-medium px-3 py-3">Created</th>
                        <th className="text-right text-xs text-[#6B7280] font-medium px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedServices.map((service) => {
                        const statusCfg = STATUS_STYLES[service.status] || STATUS_STYLES.active;
                        const StatusIcon = statusCfg.icon;
                        return (
                          <tr key={service._id} className="border-b border-[#FDE68A] last:border-0 hover:bg-[#FFFBEB] transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {service.imageUrl ? (
                                  <img
                                    src={service.imageUrl}
                                    alt={service.name}
                                    className="w-10 h-10 rounded-lg object-cover border border-[#FDE68A] shrink-0"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                      (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                                    }}
                                  />
                                ) : null}
                                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center text-white text-xs font-bold shrink-0 ${service.imageUrl ? 'hidden' : ''}`}>

                                  {(service?.name || "NA").slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-[#111827]">{service.name}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-sm text-[#6B7280] max-w-[200px] truncate">
                              {service.description || "—"}
                            </td>
                            <td className="px-3 py-3 text-sm text-[#374151]">
                              {service.createdByRole === 'customer' ? (
                                <div className="flex flex-col">
                                  <span className="font-medium text-[#111827]">
                                    {service.createdBy?.name || "Customer"}
                                  </span>
                                  {service.createdBy?.email && (
                                    <span className="text-xs text-[#6B7280] truncate max-w-[150px]">
                                      {service.createdBy.email}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-500 border-slate-200">
                                  Admin
                                </Badge>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <Badge variant="outline" className={`text-[10px] flex items-center gap-1 w-fit ${statusCfg.className}`}>
                                <StatusIcon size={10} />
                                {statusCfg.label}
                              </Badge>
                            </td>
                            <td className="px-3 py-3 text-sm text-[#6B7280] whitespace-nowrap">
                              {formatDate(service.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                {service.status === 'pending' && (
                                  <>
                                    <button
                                      onClick={() => handleApproveService(service._id)}
                                      className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-all"
                                      title="Approve service"
                                    >
                                      <CheckCircle size={14} />
                                    </button>
                                    <button
                                      onClick={() => handleRejectService(service._id)}
                                      className="p-1.5 rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-all"
                                      title="Reject service"
                                    >
                                      <XCircle size={14} />
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => openViewModal(service)}
                                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#D97706] hover:bg-[#FEF3C7] transition-all"
                                  title="View details"
                                >
                                  <Eye size={14} />
                                </button>
                                <button
                                  onClick={() => openEditModal(service)}
                                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#D97706] hover:bg-[#FEF3C7] transition-all"
                                  title="Edit service"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(service._id)}
                                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-600 hover:bg-red-50 transition-all"
                                  title="Delete service"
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
            {!loading && !error && paginatedServices.length > 0 && (
              <div className="hidden md:block">
                <DataPagination
                  currentPage={servicesCurrentPage}
                  totalPages={servicesTotalPages}
                  total={safeFiltered.length}
                  itemsPerPage={servicesItemsPerPage}
                  onPageChange={setServicesCurrentPage}
                />
              </div>
            )}
            {/* Mobile Cards */}
            {!loading && !error && paginatedServices.length > 0 && (
              <div className="md:hidden space-y-3">
                {paginatedServices.map((service) => {
                  const statusCfg = STATUS_STYLES[service.status] || STATUS_STYLES.active;
                  const StatusIcon = statusCfg.icon;
                  const isPending = service.status === 'pending';
                  return (
                    <div key={service._id} className="bg-white border border-[#FDE68A] rounded-xl p-4 shadow-sm">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3 min-w-0">
                          {service.imageUrl ? (
                            <img
                              src={service.imageUrl}
                              alt={service.name}
                              className="w-10 h-10 rounded-lg object-cover border border-[#FDE68A] shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                              }}
                            />
                          ) : null}
                          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center text-white text-xs font-bold shrink-0 ${service.imageUrl ? 'hidden' : ''}`}>
                            {(service?.name || "NA").slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#111827] truncate">{service.name}</div>
                            {service.description && (
                              <div className="text-xs text-[#6B7280] truncate">{service.description}</div>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className={`text-[10px] flex items-center gap-1 shrink-0 ${statusCfg.className}`}>
                          <StatusIcon size={10} />
                          {statusCfg.label}
                        </Badge>
                      </div>

                      <div className="text-xs text-[#6B7280] mb-2">
                        <span className="font-semibold">Created By: </span>
                        {service.createdByRole === 'customer' 
                          ? `${service.createdBy?.name || "Customer"} (${service.createdBy?.email || "N/A"})` 
                          : "Admin"
                        }
                      </div>

                      <div className="text-xs text-[#9CA3AF] mb-3">Created: {formatDate(service.createdAt)}</div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => openViewModal(service)}
                          className="flex-1 min-w-[70px] h-8 rounded-lg border border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs flex items-center justify-center gap-1 transition-all"
                        >
                          <Eye size={12} /> View
                        </button>
                        <button
                          onClick={() => openEditModal(service)}
                          className="flex-1 min-w-[70px] h-8 rounded-lg border border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] text-xs flex items-center justify-center gap-1 transition-all"
                        >
                          <Edit size={12} /> Edit
                        </button>

                        {isPending && (
                          <>
                            <button
                              onClick={() => handleApproveService(service._id)}
                              className="flex-1 min-w-[70px] h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex items-center justify-center gap-1 transition-all"
                            >
                              <CheckCircle size={12} /> Approve
                            </button>
                            <button
                              onClick={() => handleRejectService(service._id)}
                              className="flex-1 min-w-[70px] h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs flex items-center justify-center gap-1 transition-all"
                            >
                              <XCircle size={12} /> Reject
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => handleDeleteClick(service._id)}
                          className="flex-1 min-w-[70px] h-8 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs flex items-center justify-center gap-1 transition-all"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Mobile Pagination */}
            {!loading && !error && paginatedServices.length > 0 && (
              <div className="md:hidden">
                <DataPagination
                  currentPage={servicesCurrentPage}
                  totalPages={servicesTotalPages}
                  total={safeFiltered.length}
                  itemsPerPage={servicesItemsPerPage}
                  onPageChange={setServicesCurrentPage}
                />
              </div>
            )}
          </>
        );
      })()}

      {/* Add / Edit Service Modal */}
      <Dialog open={formModalOpen} onOpenChange={(open) => { if (!open) { setFormModalOpen(false); setEditingService(null); } }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-[#FFFBEB] border-[#FDE68A]">
          <DialogHeader>
            <DialogTitle className="text-[#111827] flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-[#D97706] to-[#F59E0B] rounded flex items-center justify-center">
                {editingService ? <Edit size={12} className="text-white" /> : <Plus size={12} className="text-white" />}
              </div>
              {editingService ? "Edit Service" : "Add Service"}
            </DialogTitle>
            <DialogDescription className="text-[#6B7280]">
              {editingService ? "Update service details below." : "Fill in the service details below."}
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-sm text-red-700">
              <AlertCircle size={15} className="shrink-0" />
              <span className="flex-1">{formError}</span>
              <button onClick={() => setFormError(null)} className="text-red-400 hover:text-red-600">
                <X size={14} />
              </button>
            </div>
          )}

          {formSuccess && (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 text-sm text-emerald-700">
              <CheckCircle size={15} className="shrink-0" />
              <span>{editingService ? "Service updated successfully!" : "Service added successfully!"}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">
                Service Name <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Electrician, Plumber"
                disabled={formSubmitting || formSuccess}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Brief description of the service"
                disabled={formSubmitting || formSuccess}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm min-h-[60px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Image URL</Label>
              <Input
                value={form.imageUrl}
                onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                placeholder="https://example.com/service-image.jpg"
                disabled={formSubmitting || formSuccess}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
              {form.imageUrl && (
                <div className="mt-2 relative inline-block">
                  <img
                    src={form.imageUrl}
                    alt="Preview"
                    className="w-20 h-20 rounded-lg object-cover border border-[#FDE68A]"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="%23FEF3C7"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%239CA3AF" font-size="10">No Preview</text></svg>';
                    }}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}
                disabled={formSubmitting || formSuccess}
              >
                <SelectTrigger className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border-[#FDE68A]">
                  <SelectItem value="pending" className="text-sm">Pending</SelectItem>
                  <SelectItem value="approved" className="text-sm">Approved</SelectItem>
                  <SelectItem value="rejected" className="text-sm">Rejected</SelectItem>
                  <SelectItem value="active" className="text-sm">Active</SelectItem>
                  <SelectItem value="inactive" className="text-sm">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#FDE68A]">
              <Button
                type="button"
                variant="outline"
                onClick={() => { setFormModalOpen(false); setEditingService(null); }}
                disabled={formSubmitting}
                className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-9 px-4"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={formSubmitting || formSuccess}
                className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-xs h-9 px-4 min-w-[100px]"
              >
                {formSubmitting ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 size={14} className="animate-spin" />
                    Saving...
                  </span>
                ) : formSuccess ? (
                  "Saved!"
                ) : editingService ? (
                  "Update Service"
                ) : (
                  "Add Service"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Service Modal */}
      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white border-[#FDE68A]">
          <DialogHeader>
            <DialogTitle className="text-[#111827] flex items-center gap-2">
              <Eye size={18} className="text-[#D97706]" />
              Service Details
            </DialogTitle>
            <DialogDescription className="text-[#6B7280]">
              {viewService?.name}
            </DialogDescription>
          </DialogHeader>
          {viewService && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 pb-3 border-b border-[#FDE68A]">
                {viewService.imageUrl ? (
                  <img
                    src={viewService.imageUrl}
                    alt={viewService.name}
                    className="w-16 h-16 rounded-xl object-cover border border-[#FDE68A] shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                    }}
                  />
                ) : null}
                <div className={`w-16 h-16 rounded-xl bg-gradient-to-br from-[#D97706] to-[#F59E0B] flex items-center justify-center text-white font-bold text-sm shrink-0 ${viewService.imageUrl ? 'hidden' : ''}`}>
                  {viewService.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-base font-semibold text-[#111827]">{viewService.name}</div>
                  <div className="mt-1">
                    {(() => {
                      const sc = STATUS_STYLES[viewService.status] || STATUS_STYLES.active;
                      const SI = sc.icon;
                      return (
                        <Badge variant="outline" className={`text-xs flex items-center gap-1 w-fit ${sc.className}`}>
                          <SI size={10} />
                          {sc.label}
                        </Badge>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {viewService.description && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
                  <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-medium">Description</span>
                  <p className="text-sm text-[#374151] mt-1">{viewService.description}</p>
                </div>
              )}

              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
                <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-medium">Image URL</span>
                <p className="text-sm text-[#374151] mt-1 break-all">{viewService.imageUrl || "—"}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
                  <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-medium">Created</span>
                  <p className="text-sm text-[#111827] font-medium mt-0.5">{formatDate(viewService.createdAt)}</p>
                </div>
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
                  <span className="text-[10px] text-[#6B7280] uppercase tracking-wider font-medium">Updated</span>
                  <p className="text-sm text-[#111827] font-medium mt-0.5">{formatDate(viewService.updatedAt)}</p>
                </div>
              </div>
            </div>
          )}
          <div className="mt-2">
            <Button
              onClick={() => setViewModalOpen(false)}
              className="w-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-sm h-10"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <AlertDialogContent className="bg-white border-[#FDE68A]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#111827]">Delete Service</AlertDialogTitle>
            <AlertDialogDescription className="text-[#6B7280]">
              Are you sure you want to delete this service? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-9 px-4">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white text-xs h-9 px-4"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
