/*
 * Nomad Consulting: scoring rules for the Mach IV self-reflection and the
 * Board Governance Risk Assessment. Pure functions, no network calls, no storage.
 * Works in the browser (window.NomadScoring) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NomadScoring = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Mach IV items as published by Christie and Geis (1970).
  // reverse: true means agreement indicates LOWER Machiavellianism.
  var MACH_IV_ITEMS = [
    { text: 'Never tell anyone the real reason you did something unless it is useful to do so.', reverse: false },
    { text: 'The best way to handle people is to tell them what they want to hear.', reverse: false },
    { text: 'One should take action only when sure it is morally right.', reverse: true },
    { text: 'Most people are basically good and kind.', reverse: true },
    { text: 'It is safest to assume that all people have a vicious streak and it will come out when they are given a chance.', reverse: false },
    { text: 'Honesty is the best policy in all cases.', reverse: true },
    { text: 'There is no excuse for lying to someone else.', reverse: true },
    { text: "Generally speaking, people won't work hard unless they're forced to do so.", reverse: false },
    { text: 'All in all, it is better to be humble and honest than to be important and dishonest.', reverse: true },
    { text: 'When you ask someone to do something for you, it is best to give the real reasons for wanting it rather than giving reasons which carry more weight.', reverse: true },
    { text: 'Most people who get ahead in the world lead clean, moral lives.', reverse: true },
    { text: 'Anyone who completely trusts anyone else is asking for trouble.', reverse: false },
    { text: 'The biggest difference between most criminals and other people is that the criminals are stupid enough to get caught.', reverse: false },
    { text: 'Most people are brave.', reverse: true },
    { text: 'It is wise to flatter important people.', reverse: false },
    { text: 'It is possible to be good in all respects.', reverse: true },
    { text: 'P.T. Barnum was wrong when he said that there\'s a sucker born every minute.', reverse: true },
    { text: 'It is hard to get ahead without cutting corners here and there.', reverse: false },
    { text: 'People suffering from incurable diseases should have the choice of being put painlessly to death.', reverse: false },
    { text: 'Most people forget more easily the death of their parents than the loss of their property.', reverse: false }
  ];

  var MACH_SCALE = [
    { value: 1, label: 'Strongly disagree' },
    { value: 2, label: 'Disagree' },
    { value: 3, label: 'Slightly disagree' },
    { value: 4, label: 'No opinion' },
    { value: 5, label: 'Slightly agree' },
    { value: 6, label: 'Agree' },
    { value: 7, label: 'Strongly agree' }
  ];

  function scoreMachIV(answers) {
    if (!Array.isArray(answers) || answers.length !== MACH_IV_ITEMS.length) {
      throw new Error('Answer all 20 statements.');
    }
    var total = 0;
    for (var i = 0; i < answers.length; i++) {
      var a = answers[i];
      if (typeof a !== 'number' || !Number.isInteger(a) || a < 1 || a > 7) {
        throw new Error('Statement ' + (i + 1) + ' needs an answer from 1 to 7.');
      }
      total += MACH_IV_ITEMS[i].reverse ? 8 - a : a;
    }
    return { total: total, min: 20, max: 140, midpoint: 80, mean: total / 20 };
  }

  // Module A: Governance Opportunity Scan. 0 = in place, 1 = partial, 2 = missing.
  var INDICATORS = [
    { number: 1, group: 'Information channels', text: 'Board receives financial statements directly from the bookkeeper, controller, or auditor' },
    { number: 2, group: 'Information channels', text: 'Finance or audit committee meets the auditor or bookkeeper without the executive' },
    { number: 3, group: 'Information channels', text: 'Staff engagement survey goes straight to a board committee' },
    { number: 4, group: 'Information channels', text: 'Full Form 990 goes to every voting board member before filing (Part VI line 11a)' },
    { number: 5, group: 'Information channels', text: 'Board minutes record votes, dissent, and executive sessions (Part VI line 8a)' },
    { number: 6, group: 'Accountability', text: 'Board completes a written annual evaluation of the executive' },
    { number: 7, group: 'Accountability', text: 'Executive pay set by independent directors using comparability data (Part VI line 15a)' },
    { number: 8, group: 'Accountability', text: 'Conflict-of-interest policy with annual written disclosures that someone reviews (Part VI lines 12a to 12c)' },
    { number: 9, group: 'Accountability', text: 'Whistleblower policy with a reporting route outside the executive (Part VI line 13)' },
    { number: 10, group: 'Accountability', text: 'Document retention and destruction policy (Part VI line 14)' },
    { number: 11, group: 'Power concentration', text: 'Majority of voting board members are independent (Part VI line 1b)' },
    { number: 12, group: 'Power concentration', text: 'Board term limits in effect' },
    { number: 13, group: 'Power concentration', text: 'Board nominations controlled by the board, not the executive' },
    { number: 14, group: 'Power concentration', text: 'Executive is not a voting member or chair of the board' },
    { number: 15, group: 'Power concentration', text: 'No family or business ties between the executive and board officers (Part VI line 2)' },
    { number: 16, group: 'Power concentration', text: 'Written emergency and planned succession policy' },
    { number: 17, group: 'Financial controls', text: 'Two approvals required for payments above a set threshold' },
    { number: 18, group: 'Financial controls', text: 'Restricted funds tracked and reconciled monthly' },
    { number: 19, group: 'Financial controls', text: "Executive's own expenses approved by a board officer" },
    { number: 20, group: 'Financial controls', text: 'Hiring and firing follow a written HR process with documented reasons' }
  ];

  // Order in which a board should close gaps (from the plan, Tier 2).
  var GAP_PRIORITY = [1, 2, 3, 4, 5, 9, 17, 18, 19, 11, 12, 13, 14, 15, 16, 6, 7, 8, 10, 20];

  var OVERRIDES = [
    { id: 'diversion', text: 'Form 990 Part VI line 5 answered yes (significant diversion of assets)' },
    { id: 'restricted', text: 'Restricted funds spent against donor terms' },
    { id: 'reporting', text: 'Outcome numbers reported to a funder that cannot be reconciled to records' },
    { id: 'retaliation', text: 'A credible report of retaliation' }
  ];

  // Module C: People Data Signals. Each present signal scores 1.
  var SIGNALS = [
    'Voluntary turnover over 1.5 times the organization\'s 3-year average',
    'One leader accounts for over 50% of exits while supervising under 30% of staff',
    '2 or more exits in 12 months cite the same leader conduct',
    'Exit interviews run by the executive, or not done',
    '2 or more complaints about the same person in 12 months',
    'Any allegation of retaliation',
    'Paid staff logging unpaid or "volunteer" hours for the organization',
    '2 or more mid-term board resignations in 12 months',
    'Staff survey trust in the bottom quarter, or down 15% or more year over year',
    'More non-disparagement terms in separations in the last 12 months than the prior 24'
  ];

  function sum(arr) {
    return arr.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
  }

  function opportunityLevel(total) {
    if (total >= 25) return 'high';
    if (total >= 13) return 'elevated';
    return 'low';
  }

  function opportunitySignalHigh(indicators) {
    var total = sum(indicators);
    var level = opportunityLevel(total);
    if (level === 'high') return true;
    if (level === 'elevated') {
      return [1, 2, 3, 9].some(function (n) { return indicators[n - 1] === 2; });
    }
    return false;
  }

  function conductLevel(mean) {
    if (mean === null || mean === undefined || mean === '' || isNaN(mean)) return null;
    if (mean >= 2.5) return 'high';
    if (mean >= 2.0) return 'elevated';
    return 'low';
  }

  function flagLevel(n) {
    if (n === null || n === undefined || n === '' || isNaN(n)) return null;
    if (n >= 2) return 'high';
    if (n === 1) return 'elevated';
    return 'low';
  }

  function peopleLevel(total) {
    if (total === null || total === undefined || total === '' || isNaN(total)) return null;
    if (total >= 3) return 'high';
    if (total === 2) return 'elevated';
    return 'low';
  }

  function isNum(v) {
    return v !== null && v !== undefined && v !== '' && !isNaN(v);
  }

  // A board that rates the leader far more kindly than staff do (or the reverse)
  // may be seeing a managed picture. A gap of 1.0 or more is a finding on its own.
  function gapLevel(boardMean, staffMean) {
    if (!isNum(boardMean) || !isNum(staffMean)) return null;
    return Math.abs(Number(boardMean) - Number(staffMean)) >= 1.0 ? 'elevated' : 'low';
  }

  function behaviorLevels(b) {
    b = b || {};
    return {
      conduct: conductLevel(b.conductMean),
      flags: flagLevel(b.flaggedItems),
      people: peopleLevel(b.peopleTotal),
      gap: gapLevel(b.boardMean, b.staffMean)
    };
  }

  function behaviorSignalHigh(b) {
    var l = behaviorLevels(b);
    var vals = [l.conduct, l.flags, l.people, l.gap];
    if (vals.indexOf('high') !== -1) return true;
    return vals.filter(function (v) { return v === 'elevated'; }).length >= 2;
  }

  var TIERS = {
    1: { name: 'Maintain', response: 'Repeat the scan in 12 months.' },
    2: { name: 'Close the gaps', response: 'Start within 30 days and finish within 90.' },
    3: { name: 'Address the conduct', response: 'The board chair acts within 14 days.' },
    4: { name: 'Protect the organization', response: 'Hold an executive session and engage outside counsel within 7 days.' }
  };

  function assess(input) {
    var indicators = input.indicators;
    if (!Array.isArray(indicators) || indicators.length !== 20) {
      throw new Error('Score all 20 governance indicators.');
    }
    var overrides = input.overrides || [];
    var signals = Array.isArray(input.signals) ? input.signals : null;
    var behavior = Object.assign({}, input.behavior || {});
    if (signals) behavior.peopleTotal = signals.filter(Boolean).length;
    var opportunityTotal = sum(indicators);
    var oppHigh = opportunitySignalHigh(indicators);
    var levels = behaviorLevels(behavior);
    var behHigh = behaviorSignalHigh(behavior);
    // Some signals need legal advice whatever the tier. C7 (index 6): paid staff
    // logging unpaid or "volunteer" hours for their own employer.
    var counselNotices = [];
    if (signals && signals[6]) counselNotices.push('unpaid_hours');
    var tier;
    if (overrides.length > 0 || (oppHigh && behHigh)) tier = 4;
    else if (oppHigh) tier = 2;
    else if (behHigh) tier = 3;
    else tier = 1;

    var gaps = GAP_PRIORITY
      .filter(function (n) { return indicators[n - 1] === 2; })
      .map(function (n) { return INDICATORS[n - 1]; });

    var missingBehavior = [levels.conduct, levels.flags, levels.people].some(function (v) { return v === null; });

    return {
      tier: tier,
      tierName: TIERS[tier].name,
      response: TIERS[tier].response,
      opportunityTotal: opportunityTotal,
      opportunityLevel: opportunityLevel(opportunityTotal),
      opportunityHigh: oppHigh,
      behaviorLevels: levels,
      behaviorHigh: behHigh,
      overrideCount: overrides.length,
      missingBehavior: missingBehavior,
      counselNotices: counselNotices,
      gaps: gaps
    };
  }

  return {
    MACH_IV_ITEMS: MACH_IV_ITEMS,
    MACH_SCALE: MACH_SCALE,
    INDICATORS: INDICATORS,
    OVERRIDES: OVERRIDES,
    SIGNALS: SIGNALS,
    TIERS: TIERS,
    scoreMachIV: scoreMachIV,
    opportunityLevel: opportunityLevel,
    opportunitySignalHigh: opportunitySignalHigh,
    behaviorLevels: behaviorLevels,
    behaviorSignalHigh: behaviorSignalHigh,
    assess: assess
  };
});
