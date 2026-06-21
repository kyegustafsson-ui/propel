import { useState, useCallback } from 'react';
import FormValidator from '../utils/formValidator';

/**
 * @typedef {Function} ValidationRule
 * @param {string|number} value - Field value to validate
 * @returns {{isValid: boolean, error: string|null}} Validation result
 */

/**
 * @typedef {Object} FormState
 * @property {Object.<string, string|number>} values - Current field values
 * @property {Object.<string, string|null>} errors - Field error messages
 * @property {Object.<string, boolean>} touched - Fields marked as touched
 * @property {(name: string, value: string|number) => void} setValue - Update field value
 * @property {(name: string) => void} setFieldTouched - Mark field as touched
 * @property {(name: string, rules: ValidationRule[]) => boolean} validateField - Validate single field
 * @property {(name: string, value: string|number, rules?: ValidationRule[]) => void} handleChange - Change + validate
 * @property {(name: string) => void} handleBlur - Touch field on blur
 * @property {(fieldRules: Object.<string, ValidationRule[]>) => boolean} validateForm - Validate all fields
 * @property {() => void} reset - Reset to initial state
 * @property {(name: string) => Object} getFieldStyle - Get CSS styles for field
 * @property {boolean} isValid - All fields valid
 * @property {boolean} isDirty - Any field touched
 */

/**
 * useFormValidation Hook
 * Manage form state, validation, and visual feedback with real-time error display
 *
 * @param {Object.<string, string|number>} [initialValues={}] - Initial field values
 * @returns {FormState} Form state management object
 *
 * Usage:
 *   const form = useFormValidation({
 *     entryPrice: '',
 *     exitPrice: '',
 *     riskAmount: ''
 *   });
 *
 *   const handleChange = (e) => {
 *     form.setValue(e.target.name, e.target.value);
 *     form.validateField(e.target.name, [
 *       (value) => FormValidator.required(value, 'Entry Price'),
 *       (value) => FormValidator.positiveNumber(value, 'Entry Price')
 *     ]);
 *   };
 */
export const useFormValidation = (initialValues = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const setValue = useCallback((name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  const setFieldTouched = useCallback((name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
  }, []);

  const validateField = useCallback((name, rules) => {
    const value = values[name];
    let isValid = true;
    let error = null;

    for (const rule of rules) {
      const result = rule(value);
      if (!result.isValid) {
        error = result.error;
        isValid = false;
        break;
      }
    }

    setErrors((prev) => {
      const newErrors = { ...prev };
      if (error) {
        newErrors[name] = error;
      } else {
        delete newErrors[name];
      }
      return newErrors;
    });

    return isValid;
  }, [values]);

  const handleChange = useCallback(
    (name, value, rules = []) => {
      setValue(name, value);
      if (rules.length > 0) {
        validateField(name, rules);
      }
    },
    [setValue, validateField]
  );

  const handleBlur = useCallback((name) => {
    setFieldTouched(name);
  }, [setFieldTouched]);

  const validateForm = useCallback((fieldRules) => {
    let formIsValid = true;
    const newErrors = {};

    Object.entries(fieldRules).forEach(([fieldName, rules]) => {
      const value = values[fieldName];
      for (const rule of rules) {
        const result = rule(value);
        if (!result.isValid) {
          newErrors[fieldName] = result.error;
          formIsValid = false;
          break;
        }
      }
    });

    setErrors(newErrors);
    return formIsValid;
  }, [values]);

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
  }, [initialValues]);

  const getFieldStyle = useCallback(
    (name) => {
      const isValid = !errors[name];
      const isTouched = touched[name] || false;
      return FormValidator.getFieldStyle(isValid, isTouched);
    },
    [errors, touched]
  );

  return {
    values,
    errors,
    touched,
    setValue,
    setFieldTouched,
    validateField,
    handleChange,
    handleBlur,
    validateForm,
    reset,
    getFieldStyle,
    isValid: Object.keys(errors).length === 0,
    isDirty: Object.keys(touched).length > 0
  };
};

export default useFormValidation;
