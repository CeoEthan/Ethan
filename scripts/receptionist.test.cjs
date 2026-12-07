/* Test harness for the receptionist engine — run with node after esbuild bundle */
const { createContext, respond } = require('./receptionist-test.cjs');

const business = {
  id: 'b1',
  user_id: 'u1',
  name: 'Bright Path Plumbing',
  greeting: 'Thank you for calling Bright Path Plumbing, where we keep your home safe and dry. How may I help you today?',
  summary: 'Family-owned plumbing company serving the Lower Mainland for over 15 years.',
  phone: '(604) 555-0148',
  email: 'owner@brightpathplumbing.example',
  hours: [
    { day: 'Monday', open: '07:00', close: '18:00', closed: false },
    { day: 'Saturday', open: '09:00', close: '15:00', closed: false },
    { day: 'Sunday', open: '', close: '', closed: true },
  ],
  services: [
    { name: 'General plumbing repair', price: 'From $129', note: 'Leaks, clogs, running toilets' },
    { name: 'Drain cleaning', price: 'From $149', note: 'Kitchen, bathroom, main line' },
    { name: 'Water heater service', price: 'From $189', note: 'Repair and replacement' },
    { name: 'Emergency plumbing', price: 'From $249', note: 'Burst pipes, major leaks, 24/7' },
  ],
  faqs: [
    { question: 'What areas do you serve?', answer: 'We serve the Lower Mainland, including Vancouver, Burnaby, Surrey, and Richmond.' },
    { question: 'Do you offer emergency service?', answer: 'Yes. We offer 24/7 emergency plumbing for burst pipes and major leaks.' },
    { question: 'Are you licensed and insured?', answer: 'Yes. We are fully licensed, bonded, and insured in British Columbia.' },
  ],
};

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name}${extra ? ' — ' + extra : ''}`); }
}

function runScript(title, turns, expectations) {
  console.log(`\n=== ${title} ===`);
  const ctx = createContext(business);
  let last = null;
  for (const t of turns) last = respond(t, ctx);
  expectations(last, ctx);
}

// 1. Happy path with natural spoken phrasing
runScript(
  'Happy path — natural spoken phrasing',
  [
    'I need my drain looked at',
    'my name is Sarah Mitchell',
    'six zero four, five five five, zero one two three',
    'kitchen sink is completely clogged',
    'it should be done this week',
  ],
  (last, ctx) => {
    check('name captured', ctx.lead.caller_name === 'Sarah Mitchell', JSON.stringify(ctx.lead.caller_name));
    check('phone captured as digits', ctx.lead.caller_phone.replace(/\D/g, '') === '6045550123', JSON.stringify(ctx.lead.caller_phone));
    check('service captured', /drain/i.test(ctx.lead.service_requested), JSON.stringify(ctx.lead.service_requested));
    check('details captured', /clog/i.test(ctx.lead.job_details), JSON.stringify(ctx.lead.job_details));
    check('urgency captured', /week/i.test(ctx.lead.urgency), JSON.stringify(ctx.lead.urgency));
    check('read-back reached', /Is that all correct\?/.test(last.text), last.text);
  }
);

// 2. Interruption: caller asks a FAQ instead of giving name
runScript(
  'Caller asks FAQ instead of giving name',
  ['what are your hours?'],
  (last, ctx) => {
    check('answers hours AND asks name', /monday/i.test(last.text) && /name/i.test(last.text), last.text);
    check('did not save question as name', ctx.lead.caller_name === '', JSON.stringify(ctx.lead.caller_name));
  }
);

// 3. Caller says read-back is wrong, gives corrected phone
console.log('\n=== Caller says read-back is wrong ===');
{
  const ctx = createContext(business);
  respond('my water heater is broken', ctx);
  respond('Tom Jones', ctx);
  respond('604 555 9999', ctx);
  respond('water heater replacement', ctx);
  respond('it is leaking from the bottom', ctx);
  respond('it is an emergency', ctx);
  const no = respond('no, the number is wrong', ctx);
  check('re-opens correction instead of goodbye', !/passed that along/i.test(no.text), no.text);
  const fixed = respond('604 555 0000', ctx);
  check('phone updated', ctx.lead.caller_phone.replace(/\D/g, '') === '6045550000', JSON.stringify(ctx.lead.caller_phone));
  check('read-back again after fix', /Is that all correct\?/.test(fixed.text), fixed.text);
}

// 4. Emergency caller with correction mid-read-back
console.log('\n=== Correction after "no" ===');
{
  const ctx = createContext(business);
  respond('burst pipe in my basement', ctx);
  respond('Alex Chen', ctx);
  respond('778 555 4433', ctx);
  respond('emergency plumbing', ctx);
  respond('water everywhere, need someone now', ctx);
  respond('as soon as possible, emergency', ctx);
  check('read-back reached', ctx.stage === 'confirm', `stage=${ctx.stage}`);
  const wrong = respond('no I said 778 555 4432', ctx);
  check('correction accepted after no', ctx.lead.caller_phone.replace(/\D/g, '') === '7785554432', JSON.stringify(ctx.lead.caller_phone));
}

// 5. Yes confirmation variant
console.log('\n=== Plain "yeah" confirms ===');
{
  const ctx = createContext(business);
  respond('my toilet is clogged', ctx);
  respond('Bill Nye', ctx);
  respond('6045551234', ctx);
  respond('toilet keeps running', ctx);
  respond('flexible, sometime this month', ctx);
  const yes = respond('yeah', ctx);
  check('yeah treated as confirmation', /passed that along|thank you for calling/i.test(yes.text), yes.text);
}

// 6. FAQ answering before flow
console.log('\n=== Pure FAQ question at start ===');
{
  const ctx = createContext(business);
  const r = respond('do you serve surrey?', ctx);
  check('answers area FAQ and pivots to name', /surrey|lower mainland/i.test(r.text) && /name/i.test(r.text), r.text);
}

// 7. "What?" / didn't hear — must not pollute the data
console.log('\n=== Non-answers do not pollute fields ===');
{
  const ctx = createContext(business);
  respond('my name is Jane Doe', ctx);
  respond('what', ctx);
  check('phone still empty after "what"', ctx.lead.caller_phone === '', JSON.stringify(ctx.lead.caller_phone));
  const r2 = respond('six zero four five five five one two three four', ctx);
  check('phone captured after spoken digits', ctx.lead.caller_phone.replace(/\D/g, '') === '6045551234', JSON.stringify(ctx.lead.caller_phone));
}

// 8. Caller gives everything in one sentence (impatient caller)
console.log('\n=== Caller gives multiple fields at once ===');
{
  const ctx = createContext(business);
  const r1 = respond('my name is Frank Ocean, 604 555 7777, my dishwasher is leaking everywhere, it is an emergency', ctx);
  check('name extracted from compound sentence', ctx.lead.caller_name === 'Frank Ocean', JSON.stringify(ctx.lead.caller_name));
}

console.log(`\n=== RESULTS: ${pass} passed, ${fail} failed ===`);
process.exit(fail > 0 ? 1 : 0);
