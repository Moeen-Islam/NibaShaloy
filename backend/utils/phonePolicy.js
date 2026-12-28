const COUNTRY_PHONE_RULES = [
  {
    iso: 'BD',
    name: 'Bangladesh',
    dialCode: '+880',
    minDigits: 10,
    maxDigits: 10,
    allowLeadingZero: true,
    displayDigits: '11 digits (01XXXXXXXXX) or 10 without 0',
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
    displayDigits: '10 digits',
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
    displayDigits: '10 digits',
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
    displayDigits: '10 digits',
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
    displayDigits: '9 digits',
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
    displayDigits: '10 digits',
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
    displayDigits: '10 digits',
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
    displayDigits: '10 digits',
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
    displayDigits: '9 digits',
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
    displayDigits: '9 digits',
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
    displayDigits: '9 digits',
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
    displayDigits: '8 digits',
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
    displayDigits: '8 digits',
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
    displayDigits: '8 digits',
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
    displayDigits: '9–10 digits',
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
    displayDigits: '8 digits',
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
    displayDigits: '10–11 digits',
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
    displayDigits: '9 digits',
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
    displayDigits: '9–10 digits',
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
    displayDigits: '10 digits',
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
    displayDigits: '9–10 digits',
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
    displayDigits: '11 digits',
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
    displayDigits: '9–12 digits',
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
    displayDigits: '10 digits',
    pattern: /^5\d{9}$/,
    example: '5321234567',
  },
];

const RULES_BY_ISO = new Map(COUNTRY_PHONE_RULES.map((c) => [c.iso, c]));
const RULES_BY_DIAL_DESC = [...COUNTRY_PHONE_RULES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length
);

const findCountryRule = (countryIso, rawPhone) => {
  if (countryIso && RULES_BY_ISO.has(String(countryIso).toUpperCase())) {
    return RULES_BY_ISO.get(String(countryIso).toUpperCase());
  }
  const compact = String(rawPhone || '').trim().replace(/[\s()-]/g, '');
  if (compact.startsWith('+')) {
    const matched = RULES_BY_DIAL_DESC.find((r) => compact.startsWith(r.dialCode));
    if (matched) return matched;
  }
  return RULES_BY_ISO.get('BD');
};

const normalizePhoneNumber = (phone) => {
  if (typeof phone !== 'string') return '';
  return phone.trim().replace(/[\s()-]/g, '');
};

const validatePhoneNumber = (phone, countryIso) => {
  const compact = normalizePhoneNumber(phone);
  if (!compact) {
    return {
      valid: false,
      cleaned: '',
      message: 'Contact number is required.',
    };
  }

  const rule = findCountryRule(countryIso, compact);
  let national = compact;

  if (national.startsWith(rule.dialCode)) {
    national = national.slice(rule.dialCode.length);
  } else if (national.startsWith('+')) {
    return {
      valid: false,
      cleaned: '',
      message: `Phone number does not match selected country code ${rule.dialCode} (${rule.name}).`,
    };
  }

  if (!/^\d+$/.test(national)) {
    return {
      valid: false,
      cleaned: '',
      message: 'Mobile number must contain digits only.',
    };
  }

  if (rule.allowLeadingZero && national.startsWith('0')) {
    national = national.slice(1);
  }

  if (national.length < rule.minDigits || national.length > rule.maxDigits) {
    const expectedText =
      rule.minDigits === rule.maxDigits
        ? `${rule.minDigits} digits`
        : `${rule.minDigits}–${rule.maxDigits} digits`;
    return {
      valid: false,
      cleaned: '',
      message:
        rule.iso === 'BD'
          ? `Bangladesh (${rule.dialCode}) mobile numbers require 11 digits with leading 0 (e.g. 01712345678) or 10 digits without 0.`
          : `${rule.name} (${rule.dialCode}) mobile numbers must be ${expectedText} (e.g. ${rule.example}).`,
    };
  }

  if (!rule.pattern.test(national)) {
    return {
      valid: false,
      cleaned: '',
      message: `Enter a valid ${rule.name} (${rule.dialCode}) mobile number (e.g. ${rule.example}).`,
    };
  }

  return {
    valid: true,
    cleaned: `${rule.dialCode}${national}`,
    country: rule.iso,
    national,
    message: '',
  };
};

module.exports = {
  COUNTRY_PHONE_RULES,
  findCountryRule,
  normalizePhoneNumber,
  validatePhoneNumber,
};
