export const HEALTH_EMERGENCY_REMARK =
  'In a health emergency, you can apply the next day after you return to the office. After approval, that leave can be converted to Sick Leave.';

export function HealthEmergencyRemark() {
  return <p className="text-sm text-muted">{HEALTH_EMERGENCY_REMARK}</p>;
}
