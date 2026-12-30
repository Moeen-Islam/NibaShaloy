export const COUNTRY_PHONE_RULES = [
  {
    iso: 'BD',
    name: 'Bangladesh',
    dialCode: '+880',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '11 digits (with 0) or 10 digits',
    pattern: /^1[3-9]\d{8}$/,
    example: '01712345678',
  },
  {
    iso: 'IN',
    name: 'India',
    dialCode: '+91',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '10 digits',
    pattern: /^[6-9]\d{9}$/,
    example: '9876543210',
  },
  {
    iso: 'PK',
    name: 'Pakistan',
    dialCode: '+92',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '10 digits',
    pattern: /^3\d{9}$/,
    example: '3001234567',
  },
  {
    iso: 'NP',
    name: 'Nepal',
    dialCode: '+977',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '10 digits',
    pattern: /^9[78]\d{8}$/,
    example: '9841234567',
  },
  {
    iso: 'LK',
    name: 'Sri Lanka',
    dialCode: '+94',
    minDigits: 9,
    maxDigits: 9,
    allowLeadingZero: true,
    expectedLabel: '9 digits',
    pattern: /^7\d{8}$/,
    example: '712345678',
  },
  {
    iso: 'US',
    name: 'United States',
    dialCode: '+1',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: false,
    expectedLabel: '10 digits',
    pattern: /^[2-9]\d{9}$/,
    example: '2025550143',
  },
  {
    iso: 'CA',
    name: 'Canada',
    dialCode: '+1',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: false,
    expectedLabel: '10 digits',
    pattern: /^[2-9]\d{9}$/,
    example: '4165550199',
  },
  {
    iso: 'GB',
    name: 'United Kingdom',
    dialCode: '+44',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '10 digits',
    pattern: /^7\d{9}$/,
    example: '7700900123',
  },
  {
    iso: 'AU',
    name: 'Australia',
    dialCode: '+61',
    minDigits: 9,
    maxDigits: 9,
    allowLeadingZero: true,
    expectedLabel: '9 digits',
    pattern: /^4\d{8}$/,
    example: '412345678',
  },
  {
    iso: 'AE',
    name: 'United Arab Emirates',
    dialCode: '+971',
    minDigits: 9,
    maxDigits: 9,
    allowLeadingZero: true,
    expectedLabel: '9 digits',
    pattern: /^5\d{8}$/,
    example: '501234567',
  },
  {
    iso: 'SA',
    name: 'Saudi Arabia',
    dialCode: '+966',
    minDigits: 9,
    maxDigits: 9,
    allowLeadingZero: true,
    expectedLabel: '9 digits',
    pattern: /^5\d{8}$/,
    example: '501234567',
  },
  {
    iso: 'QA',
    name: 'Qatar',
    dialCode: '+974',
    minDigits: 8,
    maxDigits: 8,
    allowLeadingZero: false,
    expectedLabel: '8 digits',
    pattern: /^[3567]\d{7}$/,
    example: '55123456',
  },
  {
    iso: 'KW',
    name: 'Kuwait',
    dialCode: '+965',
    minDigits: 8,
    maxDigits: 8,
    allowLeadingZero: false,
    expectedLabel: '8 digits',
    pattern: /^[569]\d{7}$/,
    example: '50123456',
  },
  {
    iso: 'OM',
    name: 'Oman',
    dialCode: '+968',
    minDigits: 8,
    maxDigits: 8,
    allowLeadingZero: false,
    expectedLabel: '8 digits',
    pattern: /^[79]\d{7}$/,
    example: '91234567',
  },
  {
    iso: 'MY',
    name: 'Malaysia',
    dialCode: '+60',
    minDigits: 9,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '9–10 digits',
    pattern: /^1\d{8,9}$/,
    example: '123456789',
  },
  {
    iso: 'SG',
    name: 'Singapore',
    dialCode: '+65',
    minDigits: 8,
    maxDigits: 8,
    allowLeadingZero: false,
    expectedLabel: '8 digits',
    pattern: /^[89]\d{7}$/,
    example: '81234567',
  },
  {
    iso: 'DE',
    name: 'Germany',
    dialCode: '+49',
    minDigits: 10,
    maxDigits: 11,
    allowLeadingZero: true,
    expectedLabel: '10–11 digits',
    pattern: /^1[567]\d{8,9}$/,
    example: '15123456789',
  },
  {
    iso: 'FR',
    name: 'France',
    dialCode: '+33',
    minDigits: 9,
    maxDigits: 9,
    allowLeadingZero: true,
    expectedLabel: '9 digits',
    pattern: /^[67]\d{8}$/,
    example: '612345678',
  },
  {
    iso: 'IT',
    name: 'Italy',
    dialCode: '+39',
    minDigits: 9,
    maxDigits: 10,
    allowLeadingZero: false,
    expectedLabel: '9–10 digits',
    pattern: /^3\d{8,9}$/,
    example: '3123456789',
  },
  {
    iso: 'JP',
    name: 'Japan',
    dialCode: '+81',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '10 digits',
    pattern: /^[789]0\d{8}$/,
    example: '9012345678',
  },
  {
    iso: 'KR',
    name: 'South Korea',
    dialCode: '+82',
    minDigits: 9,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '9–10 digits',
    pattern: /^1\d{8,9}$/,
    example: '1012345678',
  },
  {
    iso: 'CN',
    name: 'China',
    dialCode: '+86',
    minDigits: 11,
    maxDigits: 11,
    allowLeadingZero: false,
    expectedLabel: '11 digits',
    pattern: /^1[3-9]\d{9}$/,
    example: '13800138000',
  },
  {
    iso: 'ID',
    name: 'Indonesia',
    dialCode: '+62',
    minDigits: 9,
    maxDigits: 12,
    allowLeadingZero: true,
    expectedLabel: '9–12 digits',
    pattern: /^8\d{8,11}$/,
    example: '81234567890',
  },
  {
    iso: 'TR',
    name: 'Turkey',
    dialCode: '+90',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    expectedLabel: '10 digits',
    pattern: /^5\d{9}$/,
    example: '5321234567',
  },
];

export function getCountryRule(countryIso = 'BD') {
  return (
    COUNTRY_PHONE_RULES.find((c) => c.iso === countryIso) ||
    COUNTRY_PHONE_RULES[0]
  );
}

export function getExpectedDigitDisplay(rule, rawInput = '') {
  const digitsOnly = rawInput.replace(/\D/g, '');
  const hasLeadingZero = rule.allowLeadingZero && digitsOnly.startsWith('0');
  const min = rule.minDigits + (hasLeadingZero ? 1 : 0);
  const max = rule.maxDigits + (hasLeadingZero ? 1 : 0);
  return {
    current: digitsOnly.length,
    min,
    max,
    targetLabel: min === max ? `${min} digits` : `${min}–${max} digits`,
  };
}

export function validatePhoneByCountry(rawInput = '', countryIso = 'BD') {
  const rule = getCountryRule(countryIso);
  const compact = rawInput.trim().replace(/[\s()-]/g, '');

  if (!compact) {
    return {
      valid: false,
      e164: '',
      rule,
      message: 'Contact number is required.',
    };
  }

  let national = compact;
  if (national.startsWith(rule.dialCode)) {
    national = national.slice(rule.dialCode.length);
  } else if (national.startsWith('+')) {
    return {
      valid: false,
      e164: '',
      rule,
      message: `Number must match selected country code ${rule.dialCode} (${rule.name}).`,
    };
  }

  if (!/^\d+$/.test(national)) {
    return {
      valid: false,
      e164: '',
      rule,
      message: 'Mobile number must contain digits only.',
    };
  }

  if (rule.allowLeadingZero && national.startsWith('0')) {
    national = national.slice(1);
  }

  if (national.length < rule.minDigits || national.length > rule.maxDigits) {
    const expected =
      rule.minDigits === rule.maxDigits
        ? `${rule.minDigits} digits`
        : `${rule.minDigits}–${rule.maxDigits} digits`;
    return {
      valid: false,
      e164: '',
      rule,
      message:
        rule.iso === 'BD'
          ? `Bangladesh (${rule.dialCode}) requires 11 digits with leading 0 (e.g. 01712345678) or 10 digits without 0.`
          : `${rule.name} (${rule.dialCode}) requires ${expected} (e.g. ${rule.example}).`,
    };
  }

  if (!rule.pattern.test(national)) {
    return {
      valid: false,
      e164: '',
      rule,
      message: `Enter a valid ${rule.name} (${rule.dialCode}) mobile number (e.g. ${rule.example}).`,
    };
  }

  return {
    valid: true,
    e164: `${rule.dialCode}${national}`,
    rule,
    message: '',
  };
}
