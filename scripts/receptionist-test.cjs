var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../src/lib/receptionist.ts
var receptionist_exports = {};
__export(receptionist_exports, {
  createContext: () => createContext,
  respond: () => respond
});
module.exports = __toCommonJS(receptionist_exports);
function createContext(business) {
  return {
    business,
    lead: {
      caller_name: "",
      caller_phone: "",
      service_requested: "",
      job_details: "",
      urgency: ""
    },
    stage: "name"
  };
}
var GOODBYE = (b) => `Perfect. I've passed that along to the team \u2014 someone from ${b.name} will reach out shortly. Thank you for calling ${b.name}, have a wonderful day.`;
var CONFIRMATION_WORDS = [
  "yes",
  "yeah",
  "yep",
  "yup",
  "correct",
  "right",
  "sure",
  "sounds good",
  "that is correct",
  "that's correct",
  "all correct",
  "confirmed"
];
var NEGATION_STARTERS = ["no", "nope", "wrong", "not correct", "incorrect", "that's wrong", "that is wrong", "not right", "actually", "wait", "sorry"];
var NON_ANSWERS = ["what", "sorry", "pardon", "excuse me", "come again", "huh", "say that again", "i could not hear"];
var JOB_WORDS = [
  "clog",
  "clogged",
  "leak",
  "leaking",
  "burst",
  "broken",
  "toilet",
  "drain",
  "sink",
  "pipe",
  "pipes",
  "water",
  "heater",
  "faucet",
  "tap",
  "repair",
  "fix",
  "plumbing",
  "need",
  "need",
  "want",
  "service",
  "emergency",
  "blocked",
  "backed",
  "shower",
  "bathtub"
];
function normalize(text) {
  return text.toLowerCase().replace(/[.,!?]/g, "").trim();
}
function isConfirmation(text) {
  const n = normalize(text);
  return CONFIRMATION_WORDS.includes(n) || n.split(" ").length <= 4 && n.includes("correct");
}
function isNegation(text) {
  const n = normalize(text);
  return NEGATION_STARTERS.some(
    (w) => n === w || n.startsWith(w + " ") || w === "no" && n.length <= 4
  );
}
function isNonAnswer(text) {
  return NON_ANSWERS.includes(normalize(text));
}
function spokenDigits(text) {
  const map = {
    zero: "0",
    oh: "0",
    one: "1",
    two: "2",
    three: "3",
    four: "4",
    five: "5",
    six: "6",
    seven: "7",
    eight: "8",
    nine: "9"
  };
  const cleaned = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  return cleaned.split(/\s+/).map((w) => map[w] ?? w).join("");
}
function extractPhone(text) {
  const spoken = spokenDigits(text);
  const match = spoken.match(/(\d[\d\s.-]{5,}\d)/);
  if (!match) return null;
  const digits = match[1].replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 11 ? match[1].trim() : null;
}
function looksLikePhone(text) {
  return extractPhone(text) !== null;
}
function extractName(text) {
  const pattern = text.match(/(?:my name is|name is|this is|it's|its|i am|i'm)\s+([A-Za-z'’-]+(?:\s+[A-Za-z'’-]+){0,3})/i);
  const candidate = (pattern ? pattern[1] : text).trim();
  const words = candidate.split(/\s+/);
  if (words.length > 4) return null;
  const alpha = words.filter((w) => /^[A-Za-z'’-]+$/.test(w));
  if (alpha.length !== words.length || words.length === 0) return null;
  const lower = candidate.toLowerCase();
  if (JOB_WORDS.some((j) => lower.includes(j))) return null;
  return candidate;
}
function looksLikeService(text) {
  return text.trim().split(/\s+/).length <= 12;
}
function findAnswer(input, business) {
  const normalized = input.toLowerCase();
  const serviceMatch = business.services.find(
    (s) => s.name.split(" ").some((word) => word.length > 3 && normalized.includes(word.toLowerCase()))
  );
  if (serviceMatch && /(price|cost|much|charge|rate|fee|quote)/.test(normalized)) {
    return `Our ${serviceMatch.name} starts at ${serviceMatch.price}. ${serviceMatch.note}. Would you like to book that?`;
  }
  if (/(price|pricing|cost|how much|charge|rate)/.test(normalized)) {
    return `It depends on the job, but here's a general idea: ${business.services.slice(0, 3).map((s) => `${s.name} from ${s.price}`).join(", ")}. What kind of work are you looking at?`;
  }
  if (/(hour|open|when are you|when do you|close)/.test(normalized)) {
    const open = business.hours.filter((h) => !h.closed);
    if (open.length > 0) {
      return `We're open ${open.map((h) => `${h.day}s from ${h.open} to ${h.close}`).join(", ")}.`;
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
function firstName(fullName) {
  return fullName.split(" ")[0] || fullName;
}
function readBack(ctx) {
  const l = ctx.lead;
  const summary = [
    `Name: ${l.caller_name}`,
    `Phone: ${l.caller_phone}`,
    `Service: ${l.service_requested}`,
    `Details: ${l.job_details}`,
    `Urgency: ${l.urgency}`
  ].join(", ");
  return `Let me read that back to make sure I have it right. ${summary}. Is that all correct?`;
}
function respond(input, ctx) {
  const b = ctx.business;
  const text = input.trim();
  if (ctx.stage === "done") {
    return { text: GOODBYE(b), readyForConfirmation: false };
  }
  if (ctx.stage === "confirm") {
    if (isConfirmation(text)) {
      ctx.stage = "done";
      return { text: GOODBYE(b), readyForConfirmation: true };
    }
    if (isNegation(text)) {
      const corrected = extractPhone(text);
      if (corrected) {
        ctx.lead.caller_phone = corrected;
        return { text: readBack(ctx), readyForConfirmation: true };
      }
      ctx.stage = "repair";
      return {
        text: "I apologize \u2014 which detail was wrong: the name, the phone number, the service, the job details, or the urgency? Or just tell me the correct information.",
        readyForConfirmation: false
      };
    }
    return { text: readBack(ctx), readyForConfirmation: true };
  }
  if (ctx.stage === "repair") {
    const n = normalize(text);
    const phone = extractPhone(text);
    if (phone) {
      ctx.lead.caller_phone = phone;
      ctx.stage = "confirm";
      return { text: readBack(ctx), readyForConfirmation: true };
    }
    if (/(name|called)/.test(n)) {
      ctx.stage = "name";
      return { text: "What is the correct name?", readyForConfirmation: false };
    }
    if (/(service|job type|kind of)/.test(n)) {
      ctx.stage = "service";
      return { text: "What is the correct service?", readyForConfirmation: false };
    }
    if (/(urgent|urgency|timing|when)/.test(n)) {
      ctx.stage = "urgency";
      return { text: "What is the correct urgency?", readyForConfirmation: false };
    }
    if (/(detail|description|about)/.test(n)) {
      ctx.stage = "details";
      return { text: "What are the correct job details?", readyForConfirmation: false };
    }
    return {
      text: "I want to get this right. Was it the name, phone number, service, job details, or urgency that was wrong?",
      readyForConfirmation: false
    };
  }
  const faqAnswer = findAnswer(text, b);
  switch (ctx.stage) {
    case "name": {
      const name = extractName(text);
      if (isNonAnswer(text) || !name) {
        if (!faqAnswer && !isNonAnswer(text) && looksLikeService(text) && (JOB_WORDS.some((j) => normalize(text).includes(j)) || ctx.lead.service_requested === "")) {
          if (!ctx.lead.service_requested) ctx.lead.service_requested = text;
        }
        return {
          text: faqAnswer ? `${faqAnswer} Also, may I have your full name, please?` : "I'm sorry, I did not catch a name there. What is your full name, please?",
          readyForConfirmation: false
        };
      }
      ctx.lead.caller_name = name;
      ctx.stage = ctx.lead.service_requested ? "details" : "phone";
      const next = ctx.lead.service_requested ? "Could you tell me a bit more about the job? Any details that would help the technician prepare?" : "And what is the best phone number to reach you at?";
      return {
        text: `${faqAnswer ? faqAnswer + " " : ""}Thank you, ${firstName(name)}. ${next}`,
        readyForConfirmation: false
      };
    }
    case "phone": {
      if (isNonAnswer(text)) {
        return {
          text: "Of course. What is the best phone number to reach you at?",
          readyForConfirmation: false
        };
      }
      if (!looksLikePhone(text)) {
        return {
          text: "I'm sorry, I did not quite catch that number. Could you say it again, one digit at a time if that is easier?",
          readyForConfirmation: false
        };
      }
      ctx.lead.caller_phone = extractPhone(text) ?? text;
      ctx.stage = "service";
      return {
        text: `${faqAnswer ? faqAnswer + " " : ""}Got it. What kind of service can we help you with today?`,
        readyForConfirmation: false
      };
    }
    case "service": {
      if (isNonAnswer(text)) {
        return {
          text: "Of course. What kind of service do you need today?",
          readyForConfirmation: false
        };
      }
      if (!looksLikeService(text)) {
        return {
          text: "I'm sorry, could you describe the service you need in a few words?",
          readyForConfirmation: false
        };
      }
      ctx.lead.service_requested = text;
      ctx.stage = "details";
      return {
        text: `${faqAnswer ? faqAnswer + " " : ""}Understood. Could you tell me a bit more about the job? Any details that would help the technician prepare?`,
        readyForConfirmation: false
      };
    }
    case "details": {
      if (isNonAnswer(text)) {
        return {
          text: "Of course. Could you tell me a bit more about the job?",
          readyForConfirmation: false
        };
      }
      ctx.lead.job_details = text;
      ctx.stage = "urgency";
      return {
        text: `${faqAnswer ? faqAnswer + " " : ""}Thank you. And how urgent is this \u2014 is it an emergency, should it be done this week, or is it flexible?`,
        readyForConfirmation: false
      };
    }
    case "urgency": {
      if (isNonAnswer(text)) {
        return {
          text: "Of course. How urgent is the job \u2014 an emergency, this week, or flexible?",
          readyForConfirmation: false
        };
      }
      ctx.lead.urgency = text;
      ctx.stage = "confirm";
      return { text: readBack(ctx), readyForConfirmation: true };
    }
  }
  ctx.stage = "done";
  return { text: GOODBYE(b), readyForConfirmation: false };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  createContext,
  respond
});
