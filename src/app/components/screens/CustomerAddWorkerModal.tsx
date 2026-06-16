import { useState, useEffect, useMemo, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Button } from "../ui/button";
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
import { api, Category } from "../../../api";
import { indianCapitals } from "../ui/indianCapitals";
import { Loader2, AlertCircle, CheckCircle2, X, Upload, Trash2 } from "lucide-react";

interface CustomerAddWorkerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function CustomerAddWorkerModal({ open, onOpenChange, onSuccess }: CustomerAddWorkerModalProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    service: "",
    skills: "",
    experience: "",
    city: "",
    address: "",
    hourlyRate: "",
    description: "",
    availability: "available",
  });

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const serviceOptions = useMemo(() => {
    return categories.map((c) => c.name).filter(Boolean);
  }, [categories]);

  useEffect(() => {
    if (open) {
      setError(null);
      setSuccess(false);
      setSubmitting(false);
      setProfileImage(null);
      setForm({
        name: "",
        phone: "",
        email: "",
        service: "",
        skills: "",
        experience: "",
        city: "",
        address: "",
        hourlyRate: "",
        description: "",
        availability: "available",
      });
      loadCategories();
    }
  }, [open]);

  const loadCategories = async () => {
    setLoadingCategories(true);
    try {
      const data = await api.getPublicCategories();
      const list = Array.isArray(data) ? data : [];
      setCategories(list as Category[]);
    } catch {
      setCategories([]);
    } finally {
      setLoadingCategories(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG, and WEBP files are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("File size must be under 2MB.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => setProfileImage(reader.result as string);
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removePhoto = () => {
    setProfileImage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!form.name.trim()) {
      setError("Full name is required");
      return;
    }
    if (!form.phone.trim()) {
      setError("Phone number is required");
      return;
    }
    if (!form.service) {
      setError("Please select a service.");
      return;
    }
    if (!form.city.trim()) {
      setError("City is required");
      return;
    }
    if (!form.hourlyRate || Number(form.hourlyRate) <= 0) {
      setError("Hourly rate is required");
      return;
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address");
      return;
    }

    setSubmitting(true);
    try {
      const skillsArr = form.skills
        ? form.skills.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      await api.createCustomerWorker({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        category: form.service,
        service: form.service,
        skills: skillsArr,
        experience: form.experience.trim() || undefined,
        city: form.city.trim(),
        address: form.address.trim() || undefined,
        hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : undefined,
        description: form.description.trim() || undefined,
        isAvailable: form.availability === "available",
        image: profileImage || undefined,
      });

      setSuccess(true);
      setTimeout(() => {
        onOpenChange(false);
        onSuccess();
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Failed to add worker");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-[#FFFBEB] border-[#FDE68A]">
        <DialogHeader>
          <DialogTitle className="text-[#111827] flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-[#D97706] to-[#F59E0B] rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">+</span>
            </div>
            Add New Worker
          </DialogTitle>
          <DialogDescription className="text-[#6B7280]">
            Fill in the worker details below. Required fields are marked.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-sm text-red-700">
            <AlertCircle size={15} className="shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
              <X size={14} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 text-sm text-emerald-700">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>Worker added successfully</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Picture */}
          <div className="space-y-3 pb-1">
            <Label className="text-[#111827] text-xs font-medium">Profile Picture</Label>

            {!profileImage ? (
              <div className="flex flex-wrap items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#FEF3C7] border-2 border-dashed border-[#FDE68A] flex items-center justify-center text-[#D97706] shrink-0">
                  <Upload size={22} />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={submitting || success}
                  className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-8"
                >
                  <Upload size={14} className="mr-1" />
                  Upload Photo
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#FDE68A] shrink-0">
                  <img src={profileImage} alt="Preview" className="w-full h-full object-cover" />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={removePhoto}
                  disabled={submitting || success}
                  className="border-red-200 text-red-600 hover:bg-red-50 text-xs h-8"
                >
                  <Trash2 size={14} className="mr-1" />
                  Remove
                </Button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileUpload}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="John Doe"
                disabled={submitting || success}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+91 9876543210"
                disabled={submitting || success}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="john@example.com"
                disabled={submitting || success}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">
                Service / Category <span className="text-red-500">*</span>
              </Label>
              {loadingCategories ? (
                <div className="flex items-center gap-2 h-9 px-3 rounded-md border border-[#FDE68A] bg-white text-sm text-[#6B7280]">
                  <Loader2 size={14} className="animate-spin" />
                  <span>Loading services...</span>
                </div>
              ) : (
                <Select
                  value={form.service}
                  onValueChange={(v) => updateField("service", v)}
                  disabled={submitting || success}
                >
                  <SelectTrigger className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9">
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-[#FDE68A] z-[9999] max-h-60 overflow-y-auto">
                    {serviceOptions.map((svc) => (
                      <SelectItem key={svc} value={svc} className="text-sm">
                        {svc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Skills</Label>
              <Input
                value={form.skills}
                onChange={(e) => updateField("skills", e.target.value)}
                placeholder="Plumbing, Wiring, Painting"
                disabled={submitting || success}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
              <p className="text-[10px] text-[#9CA3AF]">Comma-separated</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Experience</Label>
              <Input
                value={form.experience}
                onChange={(e) => updateField("experience", e.target.value)}
                placeholder="5 years"
                disabled={submitting || success}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">
                City <span className="text-red-500">*</span>
              </Label>
              <Select
                value={form.city}
                onValueChange={(v) => updateField("city", v)}
                disabled={submitting || success}
              >
                <SelectTrigger className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9">
                  <SelectValue placeholder="Select worker city" />
                </SelectTrigger>
                <SelectContent className="bg-white border-[#FDE68A] z-[9999] max-h-60 overflow-y-auto">
                  {indianCapitals.map((city) => (
                    <SelectItem key={city} value={city} className="text-sm">
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">
                Hourly Rate (₹) <span className="text-red-500">*</span>
              </Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={form.hourlyRate}
                onChange={(e) => updateField("hourlyRate", e.target.value)}
                placeholder="500"
                disabled={submitting || success}
                className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[#111827] text-xs font-medium">Availability</Label>
              <Select
                value={form.availability}
                onValueChange={(v) => updateField("availability", v)}
                disabled={submitting || success}
              >
                <SelectTrigger className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9">
                  <SelectValue placeholder="Select availability" />
                </SelectTrigger>
                <SelectContent className="bg-white border-[#FDE68A] z-[9999]">
                  <SelectItem value="available" className="text-sm">Available</SelectItem>
                  <SelectItem value="busy" className="text-sm">Busy</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#111827] text-xs font-medium">Address</Label>
            <Textarea
              value={form.address}
              onChange={(e) => updateField("address", e.target.value)}
              placeholder="Full address details"
              disabled={submitting || success}
              className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm min-h-[60px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[#111827] text-xs font-medium">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Brief description about the worker"
              disabled={submitting || success}
              className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm min-h-[60px]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#FDE68A]">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-9 px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || success}
              className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white shadow-sm text-xs h-9 px-4 min-w-[100px]"
            >
              {submitting ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 size={14} className="animate-spin" />
                  Saving...
                </span>
              ) : success ? (
                "Saved!"
              ) : (
                "Add Worker"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
