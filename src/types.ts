export interface Experience {
  id: string;
  role: string;
  org: string;
  period: string;
  current?: boolean;
  logo: string;
  description: string;
  highlights: string[];
}

export interface Service {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  deliverables: string[];
}

export interface Step {
  title: string;
  text: string;
  icon?: IconName;
}

export interface Stat {
  icon?: IconName;
  value: number;
  prefix?: string;
  suffix?: string;
  unit?: string;
  label: string;
}

export interface Client {
  name: string;
  logo: string;
  width: number;
  height: number;
  /** Display height in px, balanced across logos of different shapes. */
  h: number;
  /** "gray": keep the logo's own tones (for logos on a solid badge) instead of the flat monochrome filter. */
  tone?: "gray";
}

export interface Option {
  label: string;
  points: number;
  feedback: string;
}

export interface Question {
  id: string;
  question: string;
  options: Option[];
  /** Sorts leads by budget: included in the result message, never shown as a weak area. */
  budget?: boolean;
}

export interface Credential {
  icon?: IconName;
  kind: string;
  title: string;
  text?: string;
}

export interface Topic {
  id: string;
  label: string;
  icon: IconName;
}

export interface TrainingFormat {
  id: string;
  title: string;
  text: string;
  icon: IconName;
}

export interface RequestType {
  id: string;
  label: string;
  hint: string;
  /** Shows the training-topic picker in the request form. */
  training?: boolean;
}

export interface Faq {
  q: string;
  a: string;
}

export type IconName =
  | 'chat' | 'phone' | 'send' | 'copy' | 'trend' | 'megaphone' | 'layout' | 'shield'
  | 'sun' | 'moon' | 'arrow' | 'refresh' | 'instagram' | 'linkedin' | 'sms'
  | 'user' | 'users' | 'cap' | 'pulse' | 'pen' | 'database' | 'compass' | 'power' | 'target'
  | 'calendar' | 'clipboard' | 'file' | 'clock' | 'briefcase' | 'layers' | 'presentation'
  | 'mail' | 'bubble' | 'bubbles' | 'x' | 'pin';
