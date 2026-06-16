export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function getToken(): string | null {
  return localStorage.getItem('token') || localStorage.getItem('customerToken') || localStorage.getItem('adminToken');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  if (res.headers.get('content-type')?.includes('text/csv')) {
    const blob = await res.blob();
    return blob as unknown as T;
  }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json') && !contentType.includes('text/csv')) {
    const text = await res.text();
    throw new Error(`API returned ${contentType || 'unknown'} content type instead of JSON`);
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data;
}

export interface DashboardStats {
  totalUsers: number;
  totalWorkers: number;
  totalBookings: number;
  totalCategories: number;
  activeWorkers: number;
  monthlyRevenue: number;
  averageRating: number;
}

export interface MonthlyBooking {
  month: string;
  bookings: number;
}

export interface PendingWorker {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  skills: string[];
  category?: { _id: string; name: string };
  isAvailable: boolean;
  rating: number;
  verificationStatus: string;
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
}

export interface CreateWorkerPayload {
  name: string;
  phone: string;
  email?: string;
  category: string;
  service?: string;
  skills?: string[];
  experience?: string;
  city?: string;
  address?: string;
  hourlyRate?: number;
  description?: string;
  status?: 'active' | 'pending';
  isAvailable?: boolean;
  image?: string;
}

export interface CreateWorkerResponse {
  success: boolean;
  message: string;
  worker: PendingWorker;
}

export interface Worker {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  skills: string[];
  category?: { _id: string; name: string };
  experience?: string;
  city?: string;
  address?: string;
  hourlyRate?: number;
  description?: string;
  isAvailable: boolean;
  rating: number;
  reviews?: number;
  jobsCompleted?: number;
  distance?: string;
  avatar?: string;
  avatarColor?: string;
  image?: string;
  profilePicture?: string;
  profileImage?: string;
  photo?: string;
  verificationStatus: string;
  createdAt: string;
  updatedAt: string;
}

export const getWorkerProfileImage = (worker: any): string => {
  const uploadedImage =
    worker?.profilePicture ||
    worker?.profileImage ||
    worker?.photo ||
    worker?.image;

  if (uploadedImage) return uploadedImage;

  const name = worker?.fullName || worker?.name || "Worker";
  const service =
    typeof worker?.category === 'object' && worker?.category?.name
      ? worker.category.name
      : worker?.category || "Professional";

  const seedText = `${name}-${service}`;
  let hash = 0;

  for (let i = 0; i < seedText.length; i++) {
    hash = seedText.charCodeAt(i) + ((hash << 5) - hash);
  }

  const imageNumber = Math.abs(hash % 70) + 1;

  return `https://i.pravatar.cc/150?img=${imageNumber}`;
};

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetWorkersResponse {
  success: boolean;
  workers: Worker[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface GetTopRatedWorkersResponse {
  success: boolean;
  workers: Worker[];
}

export interface AdminBooking {
  _id: string;
  user?: { _id: string; name: string; email: string; phone?: string };
  worker?: {
    _id: string;
    name: string;
    email?: string;
    phone?: string;
    category?: { _id: string; name: string };
    skills?: string[];
    city?: string;
  };
  date: string;
  time?: string;
  location?: string;
  service?: string;
  status: string;
  amount: number;
  notes?: string;
  createdAt: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  workerName?: string;
  workerPhone?: string;
  workerService?: string;
  workerRate?: number;
  workerId?: string;
  bookingDate?: string;
  bookingTime?: string;
}

export interface BookingDetailResponse {
  success: boolean;
  booking: AdminBooking;
}

export interface BookingsListResponse {
  success: boolean;
  bookings: AdminBooking[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface UpdateBookingStatusPayload {
  status: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role?: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: string;
  };
}

export interface LoginResponse {
  token: string;
  user: { id: string; name: string; email: string; role: string };
}

export interface Service {
  _id: string;
  name: string;
  description: string;
  imageUrl: string;
  status: 'pending' | 'approved' | 'rejected' | 'active' | 'inactive';
  categoryType?: string;
  city?: string;
  budget?: number;
  preferredDate?: string;
  preferredTime?: string;
  notes?: string;
  createdBy?: { _id: string; name: string; email: string };
  createdByRole?: 'admin' | 'customer';
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServicePayload {
  name: string;
  description?: string;
  imageUrl?: string;
  status?: 'active' | 'inactive';
}

export interface ServicesListResponse {
  success: boolean;
  services: Service[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface ServiceResponse {
  success: boolean;
  message: string;
  service: Service;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export const api = {
  register: (data: RegisterPayload) =>
    request<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (email: string, password: string) =>
    request<LoginResponse>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  userLogin: (email: string, password: string) =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  forgotPassword: (email: string) =>
    request<ForgotPasswordResponse>('/api/admin/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  userForgotPassword: (email: string) =>
    request<ForgotPasswordResponse>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (data: ResetPasswordPayload) =>
    request<ResetPasswordResponse>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  adminResetPassword: (data: ResetPasswordPayload) =>
    request<ResetPasswordResponse>('/api/admin/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getDashboardStats: () => request<DashboardStats>('/api/admin/dashboard/stats'),

  getBookingsOverview: () => request<MonthlyBooking[]>('/api/admin/dashboard/bookings-overview'),

  getPendingVerifications: () => request<PendingWorker[]>('/api/admin/workers/pending-verifications'),

  approveWorker: (id: string) =>
    request<{ message: string; worker: PendingWorker }>(`/api/admin/workers/${id}/approve`, {
      method: 'PATCH',
    }),

  rejectWorker: (id: string) =>
    request<{ message: string; worker: PendingWorker }>(`/api/admin/workers/${id}/reject`, {
      method: 'PATCH',
    }),

  exportReport: async () => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/api/admin/dashboard/export-report`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'admin-report.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  },

  getBookings: (params?: { status?: string; search?: string; date?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.date) query.set('date', params.date);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<BookingsListResponse>(`/api/admin/bookings${qs ? `?${qs}` : ''}`);
  },

  getBookingById: (id: string) =>
    request<BookingDetailResponse>(`/api/admin/bookings/${id}`),

  updateBookingStatus: (id: string, status: string) =>
    request<BookingDetailResponse>(`/api/admin/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getCategories: () => request<Category[]>('/api/admin/categories'),

  createWorker: (data: CreateWorkerPayload) =>
    request<CreateWorkerResponse>('/api/admin/workers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getWorkers: (params?: { search?: string; status?: string; category?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.category) query.set('category', params.category);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<GetWorkersResponse>(`/api/admin/workers${qs ? `?${qs}` : ''}`);
  },

  getPublicCategories: () => request<Category[]>('/api/categories'),

  getPublicWorkers: (params?: { search?: string; category?: string; availability?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.category) query.set('category', params.category);
    if (params?.availability) query.set('availability', params.availability);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<{ data: Worker[]; total: number; page: number; limit: number; totalPages: number }>(`/api/workers${qs ? `?${qs}` : ''}`);
  },

  createCustomerWorker: (data: CreateWorkerPayload) =>
    request<CreateWorkerResponse>('/api/workers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getTopRatedWorkers: () =>
    request<GetTopRatedWorkersResponse>('/api/workers/top-rated'),

  getWorkerById: (id: string) =>
    request<Worker>(`/api/workers/${id}`),

  updateWorker: (id: string, data: CreateWorkerPayload) =>
    request<CreateWorkerResponse>(`/api/admin/workers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteWorker: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/admin/workers/${id}`, {
      method: 'DELETE',
    }),

  getServices: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<ServicesListResponse>(`/api/services${qs ? `?${qs}` : ''}`);
  },

  getPublicServices: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<ServicesListResponse>(`/api/services/public${qs ? `?${qs}` : ''}`);
  },

  getActiveServices: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<ServicesListResponse>(`/api/services/public${qs ? `?${qs}` : ''}`);
  },

  getServiceById: (id: string) =>
    request<ServiceResponse>(`/api/services/${id}`),

  createService: (data: CreateServicePayload) =>
    request<ServiceResponse>('/api/services', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateService: (id: string, data: CreateServicePayload) =>
    request<ServiceResponse>(`/api/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteService: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/services/${id}`, {
      method: 'DELETE',
    }),

  getMyServices: () => request<ServicesListResponse>('/api/services/my-services'),
  createCustomerService: (data: any) =>
    request<ServiceResponse>('/api/services/customer', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCustomerService: (id: string, data: any) =>
    request<ServiceResponse>(`/api/services/customer/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteCustomerService: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/services/customer/${id}`, {
      method: 'DELETE',
    }),
  adminGetServices: () => request<ServicesListResponse>('/api/services'),
  adminApproveService: (id: string) =>
    request<ServiceResponse>(`/api/services/${id}/approve`, {
      method: 'PATCH',
    }),
  adminRejectService: (id: string) =>
    request<ServiceResponse>(`/api/services/${id}/reject`, {
      method: 'PATCH',
    }),

  createBooking: (data: any) =>
    request<any>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getUserBookings: (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    query.set('mine', 'true');
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<BookingsListResponse>(`/api/bookings?${qs}`);
  },

  getTrackingDetails: (bookingId: string) =>
    request<any>(`/api/bookings/${bookingId}/tracking`),

  getAdminTracking: () =>
    request<{ success: boolean; tracking: any[] }>('/api/admin/tracking'),
};
