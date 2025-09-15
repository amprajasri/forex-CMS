// Validation utility functions for forms
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!email) {
    return { isValid: false, message: 'Email is required' };
  }
  
  if (!emailRegex.test(email)) {
    return { isValid: false, message: 'Please enter a valid email address' };
  }
  
  return { isValid: true, message: '' };
};

export const validatePassword = (password, isLogin = false) => {
  if (!password) {
    return { isValid: false, message: 'Password is required' };
  }
  
  if (isLogin) {
    // For login, just check if password is provided
    if (password.length < 1) {
      return { isValid: false, message: 'Password is required' };
    }
    return { isValid: true, message: '' };
  }
  
  // For registration, check password strength
  if (password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters long' };
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one lowercase letter' };
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one uppercase letter' };
  }
  
  if (!/(?=.*\d)/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one number' };
  }
  
  if (!/(?=.*[!@#$%^&*])/.test(password)) {
    return { isValid: false, message: 'Password must contain at least one special character (!@#$%^&*)' };
  }
  
  return { isValid: true, message: '' };
};

export const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) {
    return { isValid: false, message: 'Please confirm your password' };
  }
  
  if (password !== confirmPassword) {
    return { isValid: false, message: 'Passwords do not match' };
  }
  
  return { isValid: true, message: '' };
};

export const validateName = (name, fieldName = 'Name') => {
  if (!name) {
    return { isValid: false, message: `${fieldName} is required` };
  }
  
  if (name.length < 2) {
    return { isValid: false, message: `${fieldName} must be at least 2 characters long` };
  }
  
  if (name.length > 50) {
    return { isValid: false, message: `${fieldName} must not exceed 50 characters` };
  }
  
  if (!/^[a-zA-Z\s'-]+$/.test(name)) {
    return { isValid: false, message: `${fieldName} can only contain letters, spaces, apostrophes, and hyphens` };
  }
  
  return { isValid: true, message: '' };
};

export const validatePhone = (phone) => {
  if (!phone) {
    // Phone is optional, so empty is valid
    return { isValid: true, message: '' };
  }
  
  // Remove all non-digit characters for validation
  const cleanPhone = phone.replace(/\D/g, '');
  
  if (cleanPhone.length !== 10) {
    return { isValid: false, message: 'Mobile number must be exactly 10 digits' };
  }
  
  // Check if it starts with a valid digit (not 0 or 1 for US numbers)
  if (cleanPhone[0] === '0' || cleanPhone[0] === '1') {
    return { isValid: false, message: 'Mobile number cannot start with 0 or 1' };
  }
  
  return { isValid: true, message: '' };
};

export const getPasswordStrength = (password) => {
  if (!password) return { strength: 0, label: '', color: '' };
  
  let score = 0;
  
  // Length check
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  
  // Character variety
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[!@#$%^&*]/.test(password)) score += 1;
  
  // Return strength assessment
  if (score <= 2) return { strength: score, label: 'Weak', color: 'danger' };
  if (score <= 4) return { strength: score, label: 'Medium', color: 'warning' };
  return { strength: score, label: 'Strong', color: 'success' };
};

export const formatPhoneNumber = (phone) => {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Limit to 10 digits only
  const limited = cleaned.slice(0, 10);
  
  // Return only digits without any formatting
  return limited;
};

// Real-time validation for form fields
export const validateField = (fieldName, value, formData = {}) => {
  switch (fieldName) {
    case 'email':
      return validateEmail(value);
    case 'password':
      return validatePassword(value, false); // Registration password validation
    case 'loginPassword':
      return validatePassword(value, true); // Login password validation
    case 'confirmPassword':
      return validateConfirmPassword(formData.password, value);
    case 'firstName':
      return validateName(value, 'First name');
    case 'lastName':
      return validateName(value, 'Last name');
    case 'phone':
      return validatePhone(value);
    default:
      return { isValid: true, message: '' };
  }
};

// Validate entire form
export const validateForm = (formData, isLoginForm = false) => {
  const errors = {};
  
  if (isLoginForm) {
    // Login form validation
    const emailValidation = validateEmail(formData.email);
    if (!emailValidation.isValid) {
      errors.email = emailValidation.message;
    }
    
    const passwordValidation = validatePassword(formData.password, true);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.message;
    }
  } else {
    // Registration form validation
    const firstNameValidation = validateName(formData.firstName, 'First name');
    if (!firstNameValidation.isValid) {
      errors.firstName = firstNameValidation.message;
    }
    
    const lastNameValidation = validateName(formData.lastName, 'Last name');
    if (!lastNameValidation.isValid) {
      errors.lastName = lastNameValidation.message;
    }
    
    const emailValidation = validateEmail(formData.email);
    if (!emailValidation.isValid) {
      errors.email = emailValidation.message;
    }
    
    const passwordValidation = validatePassword(formData.password, false);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.message;
    }
    
    const confirmPasswordValidation = validateConfirmPassword(formData.password, formData.confirmPassword);
    if (!confirmPasswordValidation.isValid) {
      errors.confirmPassword = confirmPasswordValidation.message;
    }
    
    const phoneValidation = validatePhone(formData.phone);
    if (!phoneValidation.isValid) {
      errors.phone = phoneValidation.message;
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};