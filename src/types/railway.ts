export type QuotaCode = "GN" | "TQ" | "PT" | "LD" | "SS";

export type ClassCode = "1A" | "2A" | "3A" | "3E" | "SL" | "CC" | "EC" | "2S";

export type CoachBuildType = "LHB" | "ICF" | "VANDE_BHARAT" | "UNKNOWN";

export type CoachCategory =
  | "1A"
  | "2A"
  | "3A"
  | "3E"
  | "SL"
  | "CC"
  | "EC"
  | "2S"
  | "GEN"
  | "BRAKE"
  | "PANTRY"
  | "OTHER";

export type BerthType = "LB" | "MB" | "UB" | "SL" | "SU" | "W" | "M" | "A";

export type WindowAlignment =
  | "FULL_WINDOW"
  | "PARTIAL_WINDOW"
  | "PILLAR_BLOCKED"
  | "AISLE";

export type TravelerProfile =
  | "SOLO_OVERNIGHT"
  | "SENIOR_CITIZEN"
  | "WORK_LAPTOP"
  | "SCENIC_WINDOW"
  | "FAMILY_GROUP";

export type CameraPreset =
  | "DOLLHOUSE"
  | "FOCUS_SEAT"
  | "FIRST_PERSON_POV"
  | "AISLE_WALK";

export interface StationResult {
  code: string;
  name: string;
  city?: string;
  state?: string;
}

export interface TrainSuggestion {
  trainNumber: string;
  trainName: string;
}

export type AvailabilityStatusType =
  | "AVL"
  | "RAC"
  | "WL"
  | "REGRET"
  | "NOT_AVAILABLE"
  | "UNKNOWN";

export interface AvailabilityChip {
  classCode: string;
  status: string;
  statusType: AvailabilityStatusType;
  availableCount?: number;
  fare?: number;
  prediction?: string;
  predictionPercentage?: number;
  reportedVacantCount?: number;
  vacantSegmentOrigins?: string[];
  message?: string;
  fetchedAt?: string;
}

export interface TrainSearchItem {
  trainNumber: string;
  trainName: string;
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  trainSource?: string;
  dDay?: number;
  runDays: string[];
  coachType: CoachBuildType;
  classes: string[];
  availableQuotas?: QuotaCode[];
  quotaClasses?: Partial<Record<QuotaCode, string[]>>;
  availabilityByClass: Record<string, AvailabilityChip>;
}

export interface VacantBerthSegment {
  berthNumber: number;
  coachId: string;
  from: string;
  to: string;
  berthCode?: string;
  coversJourney: boolean;
}

export interface CoachCompositionItem {
  position: number;
  coachId: string;
  classCode: string;
  coachType: CoachBuildType;
  category?: CoachCategory;
  isReservable?: boolean;
  vacantBerths?: number;
  splitVacantBerths?: number;
}

export interface CoachVacancyBreakdown {
  fullSeats: number[];
  splitSeats: number[];
  vacantBerthDetails: VacantBerthSegment[];
  splitOrigins: string[];
}

export interface TrainCompositionResponse {
  trainNumber: string;
  trainName?: string;
  trainType?: string;
  coachType: CoachBuildType;
  coaches: CoachCompositionItem[];
  source: string;
  trainStartDate?: string;
  trainSourceStation?: string;
  destinationStation?: string;
  remoteStation?: string;
  chartPrepared?: boolean;
  chartType?: 1 | 2;
  vacantBoardedFrom?: string;
  vacantToStation?: string;
  coachVacancies?: Record<string, CoachVacancyBreakdown>;
}

export interface TrainRouteStop {
  stopSequence: number;
  stationCode: string;
  stationName: string;
  arrivalTime: string | null;
  departureTime: string | null;
  dayCount: number;
  distanceKm: number;
  isHalt: boolean;
  platform?: string;
}

export interface TrainRouteResponse {
  trainNumber: string;
  trainName: string;
  trainType: string;
  sourceCode: string;
  sourceName: string;
  destinationCode: string;
  destinationName: string;
  runningDays: string[];
  totalStops: number;
  totalHalts: number;
  totalDistanceKm: number;
  returnTrain?: string;
  stops: TrainRouteStop[];
}

export type CoachAvailabilityMode = "CURRENT_VACANCY" | "ADVANCE_PREFERENCE";

export interface CoachAvailabilityResponse {
  trainNumber: string;
  coachId: string;
  classCode: string;
  date: string;
  fromCode: string;
  toCode: string;
  quota: QuotaCode;
  mode: CoachAvailabilityMode;
  chartPrepared: boolean;
  chartType?: 1 | 2;
  statusText: string;
  statusType: AvailabilityStatusType;
  availableCount: number;
  fare?: number;
  prediction?: string;
  predictionPercentage?: number;
  vacantSeats: number[];
  splitVacantSeats?: number[];
  vacantBerthDetails?: VacantBerthSegment[];
  coachVacantCounts?: Record<string, { full: number; split: number }>;
  coachVacancies?: Record<string, CoachVacancyBreakdown>;
  reportedVacantCount?: number;
  vacantSegmentOrigins?: string[];
  occupiedSeats: number[];
  message?: string;
}

export interface RunningStationStop {
  stationCode: string;
  stationName: string;
  distanceKm?: number;
  scheduledArrival?: string;
  actualArrival?: string;
  scheduledDeparture?: string;
  actualDeparture?: string;
  delayMinutes: number;
  platform?: string;
  hasArrived?: boolean;
  hasDeparted?: boolean;
  isCurrent?: boolean;
}

export interface RunningStatusResponse {
  trainNumber: string;
  trainName?: string;
  startDate: string;
  currentStationCode?: string;
  currentStationName?: string;
  delayMinutes: number;
  statusMessage: string;
  expectedPlatform?: string;
  lastUpdated?: string;
  trainSource?: string;
  trainDestination?: string;
  locationSource?: string;
  locoNo?: string;
  locoKind?: string;
  locoSpeed?: number;
  stations: RunningStationStop[];
}

export interface TrainImageResponse {
  trainNumber: string;
  imageUrl: string;
  images: string[];
}

export interface PnrPassenger {
  number: number;
  bookingStatus: string;
  currentStatus: string;
  coachId?: string;
  berthNumber?: number;
  berthCode?: string;
}

export interface PnrStatusResponse {
  pnr: string;
  trainNumber: string;
  trainName: string;
  dateOfJourney: string;
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  boardingCode?: string;
  classCode: string;
  quota?: string;
  chartPrepared: boolean;
  departureTime?: string;
  arrivalTime?: string;
  passengers: PnrPassenger[];
}

export interface ApiErrorResponse {
  ok: false;
  errorCode:
    | "MISSING_API_KEY"
    | "RATE_LIMITED"
    | "NOT_FOUND"
    | "INVALID_INPUT"
    | "UPSTREAM_ERROR";
  message: string;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  cached?: boolean;
  data: T;
}
