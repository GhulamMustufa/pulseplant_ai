export type HealthStatus = "healthy" | "warning" | "critical";

export interface PumpReading {
  timestamp: string;
  temperatureC: number;
  vibrationMmS: number;
  powerKw: number;
  ambientTemperatureC: number;
  coolingLoadPercent: number;
}

export const PULSEPLANT_ASSET = {
  building: "Meridian Commercial Tower",
  location: "Plant Room B",
  name: "CHW-P-02",
  description: "Chiller Pump P2",
  manufacturer: "Grundfos",
  model: "NB 100-250",
};

export const PUMP_BASELINE = {
  temperatureC: 38,
  vibrationMmS: 2.4,
  powerKw: 18.6,
};

export const PUMP_STATUS = {
  healthStatus: "warning" as HealthStatus,
  healthScore: 78,
  operatingStatus: "Running",
  sensorConnected: true,
  lastReceived: "14:32:18",
};

export const DEMO_READINGS: PumpReading[] = [
  { timestamp: "12:00", temperatureC: 37.1, vibrationMmS: 2.2, powerKw: 17.8, ambientTemperatureC: 29, coolingLoadPercent: 68 },
  { timestamp: "12:30", temperatureC: 37.4, vibrationMmS: 2.3, powerKw: 18.1, ambientTemperatureC: 30, coolingLoadPercent: 71 },
  { timestamp: "13:00", temperatureC: 37.8, vibrationMmS: 2.5, powerKw: 18.4, ambientTemperatureC: 31, coolingLoadPercent: 74 },
  { timestamp: "13:30", temperatureC: 38.2, vibrationMmS: 2.8, powerKw: 19.1, ambientTemperatureC: 32, coolingLoadPercent: 78 },
  { timestamp: "14:00", temperatureC: 38.7, vibrationMmS: 3.1, powerKw: 19.8, ambientTemperatureC: 33, coolingLoadPercent: 82 },
  { timestamp: "14:30", temperatureC: 39.2, vibrationMmS: 3.4, powerKw: 20.6, ambientTemperatureC: 34, coolingLoadPercent: 86 },
];

export const DEMO_ALERTS = [
  {
    id: "ALT-204",
    severity: "warning",
    title: "Sustained vibration increase",
    detail: "Vibration rose 54% above the 2.4 mm/s baseline across five readings.",
    timestamp: "14:28",
  },
  {
    id: "ALT-203",
    severity: "info",
    title: "Cooling demand increased",
    detail: "Expected heatwave response: load increased as ambient temperature rose.",
    timestamp: "13:42",
  },
];

export const DEMO_MAINTENANCE = [
  {
    id: "WO-1048",
    priority: "High",
    title: "Inspect pump coupling and bearings",
    assignee: "Daniel Lee",
    window: "Tonight, 22:00–23:00",
    status: "Assigned",
  },
];

export const DEMO_EVENTS = [
  { time: "14:28", title: "Vibration threshold trend confirmed", detail: "Three sustained readings" },
  { time: "13:42", title: "Cooling load changed", detail: "Ambient 34°C, load 86%" },
  { time: "12:16", title: "Startup spike observed", detail: "Transient event; no alert raised" },
  { time: "08:05", title: "Maintenance baseline recorded", detail: "Health score 94" },
];
