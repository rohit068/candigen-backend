/**
 * Experience level for candidate profile.
 * Fresher / 0-1 / 1-3 / 3-5 / 5+
 */
export enum ExperienceYears {
  FRESHER = 'Fresher',
  ZERO_TO_ONE = '0-1',
  ONE_TO_THREE = '1-3',
  THREE_TO_FIVE = '3-5',
  FIVE_PLUS = '5+',
}

/**
 * Current employment status.
 */
export enum CurrentStatus {
  STUDENT = 'Student',
  EMPLOYED = 'Employed',
  UNEMPLOYED = 'Unemployed',
}

/**
 * Predefined target roles (expand as needed).
 */
export enum TargetRole {
  SOFTWARE_ENGINEER = 'Software Engineer',
  FRONTEND_DEVELOPER = 'Frontend Developer',
  BACKEND_DEVELOPER = 'Backend Developer',
  FULLSTACK_DEVELOPER = 'Fullstack Developer',
  DATA_SCIENTIST = 'Data Scientist',
  PRODUCT_MANAGER = 'Product Manager',
  DEV_OPS = 'DevOps Engineer',
  QA_ENGINEER = 'QA Engineer',
  OTHER = 'Other',
}

/**
 * Preferred interview language (can select multiple).
 */
export enum PreferredLanguage {
  ENGLISH = 'English',
  HINDI = 'Hindi',
  HINGLISH = 'Hinglish',
}

export const EXPERIENCE_YEARS_VALUES = Object.values(ExperienceYears);
export const CURRENT_STATUS_VALUES = Object.values(CurrentStatus);
export const TARGET_ROLE_VALUES = Object.values(TargetRole);
export const PREFERRED_LANGUAGE_VALUES = Object.values(PreferredLanguage);
