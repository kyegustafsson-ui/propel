/**
 * Form Validation Utility
 * Real-time field validation with visual feedback
 * @typedef {Object} ValidationResult
 * @property {boolean} isValid - Whether validation passed
 * @property {string|null} error - Error message if invalid
 */

/**
 * @typedef {Object} FieldStyle
 * @property {string} borderColor - Border color (CSS variable reference)
 * @property {string} backgroundColor - Background color (CSS rgba value or variable)
 */

export const FormValidator = {
  /**
   * Validate required field
   * @param {string|number} value - Field value to validate
   * @param {string} [fieldName='This field'] - Field name for error message
   * @returns {ValidationResult} Validation result with isValid and error
   */
  required: (value, fieldName = 'This field') => {
    if (!value || value.toString().trim() === '') {
      return { isValid: false, error: `${fieldName} is required` };
    }
    return { isValid: true, error: null };
  },

  /**
   * Validate number field
   * @param {string|number} value - Field value to validate
   * @param {string} [fieldName='This field'] - Field name for error message
   * @returns {ValidationResult} Validation result
   */
  number: (value, fieldName = 'This field') => {
    if (value === '' || value === null) return { isValid: true, error: null };
    if (isNaN(value)) {
      return { isValid: false, error: `${fieldName} must be a number` };
    }
    return { isValid: true, error: null };
  },

  /**
   * Validate number is positive (>= 0)
   * @param {string|number} value - Field value to validate
   * @param {string} [fieldName='This field'] - Field name for error message
   * @returns {ValidationResult} Validation result
   */
  positiveNumber: (value, fieldName = 'This field') => {
    if (value === '' || value === null) return { isValid: true, error: null };
    if (isNaN(value) || parseFloat(value) < 0) {
      return { isValid: false, error: `${fieldName} must be a positive number` };
    }
    return { isValid: true, error: null };
  },

  /**
   * Validate number is greater than minimum
   * @param {string|number} value - Field value to validate
   * @param {number} minValue - Minimum required value (exclusive)
   * @param {string} [fieldName='This field'] - Field name for error message
   * @returns {ValidationResult} Validation result
   */
  greaterThan: (value, minValue, fieldName = 'This field') => {
    if (value === '' || value === null) return { isValid: true, error: null };
    if (isNaN(value) || parseFloat(value) <= minValue) {
      return { isValid: false, error: `${fieldName} must be greater than ${minValue}` };
    }
    return { isValid: true, error: null };
  },

  /**
   * Validate date format (YYYY-MM-DD)
   * @param {string} value - Date string to validate
   * @param {string} [fieldName='Date'] - Field name for error message
   * @returns {ValidationResult} Validation result
   */
  date: (value, fieldName = 'Date') => {
    if (!value) return { isValid: true, error: null };
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(value)) {
      return { isValid: false, error: `${fieldName} must be in YYYY-MM-DD format` };
    }
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return { isValid: false, error: `${fieldName} is not a valid date` };
    }
    return { isValid: true, error: null };
  },

  /**
   * Validate time format (HH:MM in 24-hour format)
   * @param {string} value - Time string to validate (HH:MM)
   * @param {string} [fieldName='Time'] - Field name for error message
   * @returns {ValidationResult} Validation result
   */
  time: (value, fieldName = 'Time') => {
    if (!value) return { isValid: true, error: null };
    const timeRegex = /^\d{2}:\d{2}$/;
    if (!timeRegex.test(value)) {
      return { isValid: false, error: `${fieldName} must be in HH:MM format` };
    }
    const [hours, minutes] = value.split(':').map(Number);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return { isValid: false, error: `${fieldName} is not a valid time` };
    }
    return { isValid: true, error: null };
  },

  /**
   * Validate string length constraints
   * @param {string} value - Field value to validate
   * @param {number} minLength - Minimum required length
   * @param {number|null} [maxLength=null] - Maximum allowed length (optional)
   * @param {string} [fieldName='This field'] - Field name for error message
   * @returns {ValidationResult} Validation result
   */
  length: (value, minLength, maxLength = null, fieldName = 'This field') => {
    if (!value) value = '';
    if (value.length < minLength) {
      return { isValid: false, error: `${fieldName} must be at least ${minLength} characters` };
    }
    if (maxLength && value.length > maxLength) {
      return { isValid: false, error: `${fieldName} must be less than ${maxLength} characters` };
    }
    return { isValid: true, error: null };
  },

  /**
   * Validate multiple fields at once
   * @param {Object.<string, {value: (string|number), rules: Function[]}>} fields - Field definitions with validation rules
   * @returns {{isValid: boolean, errors: Object.<string, string|null>}} Form validation result
   */
  validateForm: (fields) => {
    const errors = {};
    let isValid = true;

    Object.entries(fields).forEach(([fieldName, field]) => {
      const { value, rules } = field;

      for (const rule of rules) {
        const result = rule(value);
        if (!result.isValid) {
          errors[fieldName] = result.error;
          isValid = false;
          break; // Stop at first error for this field
        }
      }
    });

    return { isValid, errors };
  },

  /**
   * Get visual feedback style for a field based on validation state
   * @param {boolean} isValid - Whether field passed validation
   * @param {boolean} isTouched - Whether field has been interacted with by user
   * @returns {FieldStyle} Style object with CSS properties for field styling
   */
  getFieldStyle: (isValid, isTouched) => {
    if (!isTouched) {
      return {
        borderColor: 'var(--border-color)',
        backgroundColor: 'var(--bg-tertiary)'
      };
    }

    if (isValid) {
      return {
        borderColor: 'var(--accent-success)',
        backgroundColor: 'rgba(16, 185, 129, 0.05)'
      };
    }

    return {
      borderColor: 'var(--accent-danger)',
      backgroundColor: 'rgba(239, 68, 68, 0.05)'
    };
  }
};

export default FormValidator;
