export type QualificationLevel =
  | 'none'
  | 'starter'
  | 'builder'
  | 'developer'
  | 'innovator'
  | 'pioneer'
  | 'supervisor';

export interface QualificationConfig {
  name: QualificationLevel;
  minDirects: number;
  maxUnlockedLevel: number;
  displayName: string;
}

export interface UserQualification {
  qualification: QualificationLevel;
  directReferrals: number;
  maxUnlockedLevel: number;
}
