export interface BusinessHour {
  day: string;
  open: string;
  close: string;
  closed: boolean;
}

export interface BusinessService {
  name: string;
  price: string;
  note: string;
}

export interface BusinessFaq {
  question: string;
  answer: string;
}

export interface Business {
  id: string;
  user_id: string;
  name: string;
  greeting: string;
  summary: string;
  phone: string;
  email: string;
  hours: BusinessHour[];
  services: BusinessService[];
  faqs: BusinessFaq[];
  created_at: string;
  updated_at: string;
}

export interface TranscriptMessage {
  role: 'caller' | 'receptionist';
  text: string;
  at: string;
}

export interface Call {
  id: string;
  user_id: string;
  business_id: string | null;
  transcript: TranscriptMessage[];
  created_at: string;
}

export interface Lead {
  id: string;
  user_id: string;
  call_id: string | null;
  caller_name: string;
  caller_phone: string;
  service_requested: string;
  job_details: string;
  urgency: string;
  status: string;
  created_at: string;
}

export interface LeadDraft {
  caller_name: string;
  caller_phone: string;
  service_requested: string;
  job_details: string;
  urgency: string;
}
