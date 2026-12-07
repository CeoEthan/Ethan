import type { Business } from './types';

export interface ReceptionistContext {
  business: Business;
  lead: {
    caller_name: string;
    caller_phone: string;
    service_requested: string;
    job_details: string;
    urgency: string;
  };
  // What the receptionist is currently waiting for.
  stage:
    | 'name'
    | 'phone'
    | 'service'
    | 'details'
    | 'urgency'
    | 'confirm'
    | 'repair'
    | 'done';
}

export function createContext(business: Business): ReceptionistContext {
  return {
    business,
    lead: {
      caller_name: '',
      caller_phone: '',
      service_requested: '',
      job_details: '',
      urgency: '',
    },
    stage: 'name',
  };
}

export interface ReceptionistReply {
  text: string;
  readyForConfirmation: boolean;
}

const GOODBYE = (b: Business) =>
  `Perfect. I've passed that along to the team — someone from ${b.name} will reach out shortly. Thank you for calling ${b.name}, have a wonderful day.`;

const CONFIRMATION_WORDS = [
  'yes', 'yeah', 'yep', 'yup', 'correct', 'right', 'sure', 'sounds good',
  'that is correct', "that's correct", 'all correct', 'confirmed',
];
const NEGATION_STARTERS = ['no', 'nope', 'wrong', 'not correct', 'incorrect', "that's wrong", 'that is wrong', 'not right', 'actually', 'wait', 'sorry'];
const NON_ANSWERS = ['what', 'sorry', 'pardon', 'excuse me', 'come again', 'huh', 'say that again', 'i could not hear'];

// Words a caller uses when describing work — never a person's name.
const JOB_WORDS = [
  'clog', 'clogged', 'leak', 'leaking', 'burst', 'broken', 'toilet', 'drain', 'sink',
  'pipe', 'pipes', 'water', 'heater', 'faucet', 'tap', 'repair', 'fix', 'plumbing',
  'need', 'need', 'want', 'service', 'emergency', 'blocked', 'backed', 'shower', 'bathtub',
];

function normalize(text: string): string {
  return text.toLowerCase().replace(/[.,!?]/g, '').trim();
}

function isConfirmation(text: string): boolean {
  const n = normalize(text);
  return (
    CONFIRMATION_WORDS.includes(n) ||
    (n.split(' ').length <= 4 && n.includes('correct'))
  );
}

function isNegation(text: string): boolean {
  const n = normalize(text);
  return NEGATION_STARTERS.some(
    (w) => n === w || n.startsWith(w + ' ') || (w === 'no' && n.length <= 4)
  );
}

function isNonAnswer(text: string): boolean {
  return NON_ANSWERS.includes(normalize(text));
}

// "six zero four, five five five..." → digits, because voice input often
// spells numbers as words.
function spokenDigits(text: string): string {
  const map: Record<string, string> = {
    zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4',
    five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  };
  const cleaned = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  return cleaned
    .split(/\s+/)
    .map((w) => map[w] ?? w)
    .join('');
}

function extractPhone(text: string): string | null {
  const spoken = spokenDigits(text);
  const match = spoken.match(/(\d[\d\s.-]{5,}\d)/);
  if (!match) return null;
  const digits = match[1].replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 11 ? match[1].trim() : null;
}

function looksLikePhone(text: string): boolean {
  return extractPhone(text) !== null;
}

function extractName(text: string): string | null {
  // "my name is Sarah Mitchell" / "this is Tom" / "i'm Alex"
  const pattern = text.match(/(?:my name is|name is|this is|it's|its|i am|i'm)\s+([A-Za-z'’-]+(?:\s+[A-Za-z'’-]+){0,3})/i);
  const candidate = (pattern ? pattern[1] : text).trim();
  const words = candidate.split(/\s+/);
  if (words.length > 4) return null;
  const alpha = words.filter((w) => /^[A-Za-z'’-]+$/.test(w));
  if (alpha.length !== words.length || words.length === 0) return null;
  // Reject utterances that are clearly about the job, not a person.
  const lower = candidate.toLowerCase();
  if (JOB_WORDS.some((j) => lower.includes(j))) return null;
  return candidate;
}

function looksLikeService(text: string): boolean {
  return text.trim().split(/\s+/).length <= 12;
}

function findAnswer(input: string, business: Business): string | null {
  const normalized = input.toLowerCase();

  const serviceMatch = business.services.find((s) =>
    s.name.split(' ').some((word) => word.length > 3 && normalized.includes(word.toLowerCase()))
  );
  if (serviceMatch && /(price|cost|much|charge|rate|fee|quote)/.test(normalized)) {
    return `Our ${serviceMatch.name} starts at ${serviceMatch.price}. ${serviceMatch.note}. Would you like to book that?`;
  }
  if (/(price|pricing|cost|how much|charge|rate)/.test(normalized)) {
    return `It depends on the job, but here's a general idea: ${business.services
      .slice(0, 3)
      .map((s) => `${s.name} from ${s.price}`)
      .join(', ')}. What kind of work are you looking at?`;
  }

  if (/(hour|open|when are you|when do you|close)/.test(normalized)) {
    const open = business.hours.filter((h) => !h.closed);
    if (open.length > 0) {
      return `We're open ${open
        .map((h) => `${h.day}s from ${h.open} to ${h.close}`)
        .join(', ')}.`;
    }
  }

  const areaFaq = business.faqs.find((f) => /(area|serve|location)/.test(f.question.toLowerCase()));
  if (/(where|area|serve|location|near|city|surrey|burnaby|richmond|vancouver)/.test(normalized) && areaFaq) {
    return areaFaq.answer;
  }

  for (const faq of business.faqs) {
    const keywords = faq.question.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
    if (keywords.some((kw) => normalized.includes(kw))) {
      return faq.answer;
    }
  }

  return null;
}

function firstName(fullName: string): string {
  return fullName.split(' ')[0] || fullName;
}

function readBack(ctx: ReceptionistContext): string {
  const l = ctx.lead;
  const summary = [
    `Name: ${l.caller_name}`,
    `Phone: ${l.caller_phone}`,
    `Service: ${l.service_requested}`,
    `Details: ${l.job_details}`,
    `Urgency: ${l.urgency}`,
  ].join(', ');
  return `Let me read that back to make sure I have it right. ${summary}. Is that all correct?`;
}

export function respond(input: string, ctx: ReceptionistContext): ReceptionistReply {
  const b = ctx.business;
  const text = input.trim();

  if (ctx.stage === 'done') {
    return { text: GOODBYE(b), readyForConfirmation: false };
  }

  if (ctx.stage === 'confirm') {
    if (isConfirmation(text)) {
      ctx.stage = 'done';
      return { text: GOODBYE(b), readyForConfirmation: true };
    }
    if (isNegation(text)) {
      // "No, I said 778 555 4432" — apply the correction directly if present.
      const corrected = extractPhone(text);
      if (corrected) {
        ctx.lead.caller_phone = corrected;
        return { text: readBack(ctx), readyForConfirmation: true };
      }
      ctx.stage = 'repair';
      return {
        text: 'I apologize — which detail was wrong: the name, the phone number, the service, the job details, or the urgency? Or just tell me the correct information.',
        readyForConfirmation: false,
      };
    }
    return { text: readBack(ctx), readyForConfirmation: true };
  }

  if (ctx.stage === 'repair') {
    // Try to work out which field the caller is correcting.
    const n = normalize(text);
    const phone = extractPhone(text);
    if (phone) {
      ctx.lead.caller_phone = phone;
      ctx.stage = 'confirm';
      return { text: readBack(ctx), readyForConfirmation: true };
    }
    if (/(name|called)/.test(n)) {
      ctx.stage = 'name';
      return { text: 'What is the correct name?', readyForConfirmation: false };
    }
    if (/(service|job type|kind of)/.test(n)) {
      ctx.stage = 'service';
      return { text: 'What is the correct service?', readyForConfirmation: false };
    }
    if (/(urgent|urgency|timing|when)/.test(n)) {
      ctx.stage = 'urgency';
      return { text: 'What is the correct urgency?', readyForConfirmation: false };
    }
    if (/(detail|description|about)/.test(n)) {
      ctx.stage = 'details';
      return { text: 'What are the correct job details?', readyForConfirmation: false };
    }
    // Still unclear — ask once more.
    return {
      text: 'I want to get this right. Was it the name, phone number, service, job details, or urgency that was wrong?',
      readyForConfirmation: false,
    };
  }

  const faqAnswer = findAnswer(text, b);

  switch (ctx.stage) {
    case 'name': {
      const name = extractName(text);
      if (isNonAnswer(text) || !name) {
        // Callers often state the job before their name — keep it as the service.
        if (!faqAnswer && !isNonAnswer(text) && looksLikeService(text) &&
            (JOB_WORDS.some((j) => normalize(text).includes(j)) || ctx.lead.service_requested === '')) {
          if (!ctx.lead.service_requested) ctx.lead.service_requested = text;
        }
        return {
          text: faqAnswer
            ? `${faqAnswer} Also, may I have your full name, please?`
            : "I'm sorry, I did not catch a name there. What is your full name, please?",
          readyForConfirmation: false,
        };
      }
      ctx.lead.caller_name = name;
      // Always confirm the phone next; skip the service question later if it
      // was already stated up front.
      ctx.stage = 'phone';
      return {
        text: `${faqAnswer ? faqAnswer + ' ' : ''}Thank you, ${firstName(name)}. And what is the best phone number to reach you at?`,
        readyForConfirmation: false,
      };
    }

    case 'phone': {
      if (isNonAnswer(text)) {
        return {
          text: 'Of course. What is the best phone number to reach you at?',
          readyForConfirmation: false,
        };
      }
      if (!looksLikePhone(text)) {
        return {
          text: "I'm sorry, I did not quite catch that number. Could you say it again, one digit at a time if that is easier?",
          readyForConfirmation: false,
        };
      }
      ctx.lead.caller_phone = extractPhone(text) ?? text;
      // If the caller already stated the service up front, skip to details.
      if (ctx.lead.service_requested) {
        ctx.stage = 'details';
        return {
          text: `${faqAnswer ? faqAnswer + ' ' : ''}Got it. Could you tell me a bit more about the job? Any details that would help the technician prepare?`,
          readyForConfirmation: false,
        };
      }
      ctx.stage = 'service';
      return {
        text: `${faqAnswer ? faqAnswer + ' ' : ''}Got it. What kind of service can we help you with today?`,
        readyForConfirmation: false,
      };
    }

    case 'service': {
      if (isNonAnswer(text)) {
        return {
          text: 'Of course. What kind of service do you need today?',
          readyForConfirmation: false,
        };
      }
      if (!looksLikeService(text)) {
        return {
          text: "I'm sorry, could you describe the service you need in a few words?",
          readyForConfirmation: false,
        };
      }
      ctx.lead.service_requested = text;
      ctx.stage = 'details';
      return {
        text: `${faqAnswer ? faqAnswer + ' ' : ''}Understood. Could you tell me a bit more about the job? Any details that would help the technician prepare?`,
        readyForConfirmation: false,
      };
    }

    case 'details': {
      if (isNonAnswer(text)) {
        return {
          text: 'Of course. Could you tell me a bit more about the job?',
          readyForConfirmation: false,
        };
      }
      ctx.lead.job_details = text;
      ctx.stage = 'urgency';
      return {
        text: `${faqAnswer ? faqAnswer + ' ' : ''}Thank you. And how urgent is this — is it an emergency, should it be done this week, or is it flexible?`,
        readyForConfirmation: false,
      };
    }

    case 'urgency': {
      if (isNonAnswer(text)) {
        return {
          text: 'Of course. How urgent is the job — an emergency, this week, or flexible?',
          readyForConfirmation: false,
        };
      }
      ctx.lead.urgency = text;
      ctx.stage = 'confirm';
      return { text: readBack(ctx), readyForConfirmation: true };
    }
  }

  // Should not reach here — fail safe to goodbye.
  ctx.stage = 'done';
  return { text: GOODBYE(b), readyForConfirmation: false };
}
