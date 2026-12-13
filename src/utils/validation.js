export const AGRICULTURAL_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Grains',
  'Pulses',
  'Dairy',
];

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function normalizeMobile(mobile) {
  return String(mobile || '').replace(/[\s\-().]/g, '');
}

export function isValidMobile(mobile) {
  return /^\+?[0-9]{10,15}$/.test(normalizeMobile(mobile));
}

export function evaluatePasswordStrength(password) {
  const value = String(password || '');
  const checks = {
    minLength: value.length >= 8,
    hasUpper: /[A-Z]/.test(value),
    hasLower: /[a-z]/.test(value),
    hasNumber: /[0-9]/.test(value),
    hasSpecial: /[^A-Za-z0-9]/.test(value),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  return {
    checks,
    score: passed,
    isStrong: passed === 5,
  };
}

export function validateRegistrationForm(values, role, otpRequired, otpVerified) {
  const errors = {};

  if (!values.fullName || values.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  }

  if (!isValidMobile(values.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid 10–15 digit mobile number.';
  } else if (otpRequired && !otpVerified) {
    errors.mobileNumber = 'Please complete mobile OTP verification before submitting.';
  }

  if (!isValidEmail(values.email)) {
    errors.email = 'Enter a valid email address.';
  }

  const strength = evaluatePasswordStrength(values.password);
  if (!strength.isStrong) {
    errors.password =
      'Password must be 8+ chars with uppercase, lowercase, number, and special character.';
  }

  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!values.address || values.address.trim().length < 5) {
    errors.address = 'Enter your complete street / regional address.';
  }

  if (role === 'farmer') {
    if (!values.farmName || values.farmName.trim().length < 2) {
      errors.farmName = 'Enter your farm or collective name.';
    }
    if (!values.farmLocation || values.farmLocation.trim().length < 2) {
      errors.farmLocation = 'Enter your farm district or valley location.';
    }
    const exp = Number(values.farmingExperience);
    if (values.farmingExperience === '' || !Number.isFinite(exp) || exp < 0 || exp > 80) {
      errors.farmingExperience = 'Enter valid farming experience (0–80 years).';
    }
    if (!Array.isArray(values.productCategories) || values.productCategories.length === 0) {
      errors.productCategories = 'Select at least one agricultural product category.';
    }
  }

  return errors;
}
