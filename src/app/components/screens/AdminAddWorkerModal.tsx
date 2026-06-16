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
import { Loader2, AlertCircle, CheckCircle2, X, Upload, Camera, Trash2 } from "lucide-react";

interface AdminAddWorkerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function AdminAddWorkerModal({ open, onOpenChange, onSuccess }: AdminAddWorkerModalProps) {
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
    status: "pending",
  });

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");

  const serviceOptions = useMemo(() => {
    return categories.map((c) => c.name).filter(Boolean);
  }, [categories]);

  useEffect(() => {
    if (open) {
      setError(null);
      setSuccess(false);
      setSubmitting(false);
      setProfileImage(null);
      setCameraMode(false);
      setCameraError(null);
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
        status: "pending",
      });
      loadCategories();
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  const loadCategories = async () => {
    setLoadingCategories(true);
    try {
      const data = await api.getCategories();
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

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraMode(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setCameraError("Only JPG, PNG, and WEBP files are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setCameraError("File size must be under 2MB.");
      return;
    }
    setCameraError(null);
    const reader = new FileReader();
    reader.onload = () => setProfileImage(reader.result as string);
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const openCamera = async (mode = facingMode) => {
    try {
      setCameraError("");

      if (!window.isSecureContext) {
        setCameraError("Camera requires HTTPS. Please open this site on HTTPS or localhost.");
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError("Camera is not supported in this browser.");
        return;
      }

      stopCamera();

      let stream;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (firstError) {
        console.warn("Preferred camera failed, trying default camera:", firstError);
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      streamRef.current = stream;
      setCameraMode(true);

      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.muted = true;
          videoRef.current.play().catch(console.error);
        }
      }, 100);
    } catch (error: any) {
      console.error("Camera error:", error.name, error.message);

      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        setCameraError("Camera permission is blocked. Please allow camera permission from browser site settings and try again.");
      } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
        setCameraError("No camera device found.");
      } else if (error.name === "NotReadableError" || error.name === "TrackStartError") {
        setCameraError("Camera is being used by another app. Please close other camera apps and try again.");
      } else if (error.name === "OverconstrainedError") {
        setCameraError("Selected camera is not available. Please try again.");
      } else {
        setCameraError("Unable to access camera. Please check browser camera permission and try again.");
      }
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setProfileImage(dataUrl);
    stopCamera();
  };

  const removePhoto = () => {
    setProfileImage(null);
    setCameraMode(false);
    stopCamera();
  };

  const handleRetake = () => {
    setProfileImage(null);
    stopCamera();
    openCamera();
  };

  const switchCamera = async () => {
    const newMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(newMode);
    await openCamera(newMode);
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
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address");
      return;
    }

    setSubmitting(true);
    try {
      const skillsArr = form.skills
        ? form.skills.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      await api.createWorker({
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
        status: form.status as "active" | "pending",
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
            <span>Worker added successfully!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Picture */}
          <div className="space-y-3 pb-1">
            <Label className="text-[#111827] text-xs font-medium">Profile Picture</Label>

            {!profileImage && !cameraMode && (
              <div className="flex flex-wrap items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#FEF3C7] border-2 border-dashed border-[#FDE68A] flex items-center justify-center text-[#D97706] shrink-0">
                  <Camera size={22} />
                </div>
                <div className="flex flex-wrap gap-2">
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
                  <Button
                    type="button"
                    variant="outline"
                    onClick={openCamera}
                    disabled={submitting || success}
                    className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-8"
                  >
                    <Camera size={14} className="mr-1" />
                    Open Camera
                  </Button>
                </div>
                {cameraError && (
                  <p className="w-full text-xs text-red-600">{cameraError}</p>
                )}
              </div>
            )}

            {cameraMode && !profileImage && (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden bg-black max-w-[280px] mx-auto">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-auto" />
                </div>
                {cameraError && (
                  <p className="text-xs text-red-600 text-center">{cameraError}</p>
                )}
                <div className="flex gap-2 justify-center flex-wrap">
                  <Button
                    type="button"
                    onClick={capturePhoto}
                    className="bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:from-[#B45309] hover:to-[#D97706] text-white text-xs h-8"
                  >
                    Capture Photo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={switchCamera}
                    className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-8"
                  >
                    Switch Camera
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={removePhoto}
                    className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-8"
                  >
                    Close Camera
                  </Button>
                </div>
              </div>
            )}

            {profileImage && (
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#FDE68A] shrink-0">
                  <img src={profileImage} alt="Preview" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRetake}
                    disabled={submitting || success}
                    className="border-[#FDE68A] text-[#6B7280] hover:bg-[#FEF3C7] text-xs h-8"
                  >
                    Retake
                  </Button>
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
                Service <span className="text-red-500">*</span>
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
              <Label className="text-[#111827] text-xs font-medium">Hourly Rate (₹)</Label>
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
              <Label className="text-[#111827] text-xs font-medium">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => updateField("status", v)}
                disabled={submitting || success}
              >
                <SelectTrigger className="border-[#FDE68A] bg-white focus-visible:border-[#D97706] text-sm h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border-[#FDE68A]">
                  <SelectItem value="active" className="text-sm">Active</SelectItem>
                  <SelectItem value="pending" className="text-sm">Pending</SelectItem>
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
