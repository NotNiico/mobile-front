export interface AuthResponse {
  userId: number;
  fullName: string;
  email: string;
  role: 'Empleado' | 'EmpleadoExterno' | 'Administrador';
  token: string;
  refreshToken: string;
  mustChangePassword: boolean;
}

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  pendingEmail: string | null;
  role: 'Empleado' | 'EmpleadoExterno' | 'Administrador';
  organizationId: number;
  organizationName: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
  invitationPending: boolean;
  createdAt: string;
}

export interface BusinessHours {
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export interface SpaceImage {
  id: number;
  url: string;
  thumbnailUrl: string;
  sortOrder: number;
}

export interface Space {
  id: number;
  name: string;
  description: string;
  capacity: number;
  type: string;
  hasProjector: boolean;
  hasSound: boolean;
  isCoworking: boolean;
  requiresApproval: boolean;
  isActive: boolean;
  minDurationMinutes: number;
  maxDurationMinutes: number;
  createdAt: string;
  images: SpaceImage[];
  businessHours: BusinessHours[];
}

export type BookingMode = 'Hourly' | 'Daily';

export interface Resource {
  id: number;
  name: string;
  category: string;
  description: string;
  quantity: number;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  requiresApproval: boolean;
  isActive: boolean;
  bookingMode: BookingMode;
  minDurationMinutes: number;
  maxDurationMinutes: number;
  minDurationDays: number;
  maxDurationDays: number;
  createdAt: string;
  businessHours: BusinessHours[];
}

export interface BusySlot {
  reservationId: number;
  startTime: string;
  endTime: string;
  status: string;
  quantity: number | null;
}

export interface SpaceAvailability {
  spaceId: number;
  from: string;
  to: string;
  busySlots: BusySlot[];
}

export interface ResourceAvailability {
  resourceId: number;
  totalQuantity: number;
  from: string;
  to: string;
  busySlots: BusySlot[];
}

export type ReservationStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Expired';

export interface Reservation {
  id: number;
  userId: number;
  userFullName: string;
  type: 'Space' | 'Resource';
  targetId: number;
  targetName: string;
  quantity: number | null;
  startTime: string;
  endTime: string;
  purpose: string;
  status: ReservationStatus;
  createdAt: string;
  hasCheckin: boolean;
  checkedInAt: string | null;
  approvalComments: string | null;
  approvalDecidedAt: string | null;
  approverName: string | null;
}

export interface PaginatedReservations {
  items: Reservation[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateReservationBody {
  type: 1 | 2;
  targetId: number;
  startTime: string;
  endTime: string;
  purpose: string;
  quantity: number | null;
}

export interface Checkin {
  id: number;
  reservationId: number;
  code: string;
  checkedInAt: string | null;
  createdAt: string;
}

export interface ApiError {
  message: string;
}
