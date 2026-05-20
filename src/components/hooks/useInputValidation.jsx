import { useState, useCallback } from 'react';
import {
  isValidEmail,
  isValidPhone,
  isValidCPF,
  sanitizeInput,
} from '@/lib/securityUtils';

const validators = {
  email: isValidEmail,
  phone: isValidPhone,
  cpf: isValidCPF,
  required: (value) => value && value.trim().length > 0,
  minLength: (value, min) => value.length >= min,
  maxLength: (value, max) => value.length <= max,
  pattern: (value, pattern) => new RegExp(pattern).test(value),
};

export function useInputValidation(initialValues = {}, validationRules = {}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = useCallback((name, value) => {
    const rules = validationRules[name];
    if (!rules) return null;

    for (const rule of Array.isArray(rules) ? rules : [rules]) {
      const validator = validators[rule.type];
      if (!validator) continue;

      const isValid = rule.params
        ? validator(value, ...rule.params)
        : validator(value);

      if (!isValid) {
        return rule.message || `Campo "${name}" é inválido`;
      }
    }

    return null;
  }, [validationRules]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    const sanitized = sanitizeInput(value);
    
    setValues(prev => ({ ...prev, [name]: sanitized }));
    
    if (touched[name]) {
      const error = validateField(name, sanitized);
      setErrors(prev => ({
        ...prev,
        [name]: error,
      }));
    }
  }, [validateField, touched]);

  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    
    const error = validateField(name, values[name]);
    setErrors(prev => ({
      ...prev,
      [name]: error,
    }));
  }, [validateField, values]);

  const validateAll = useCallback(() => {
    const newErrors = {};
    let isValid = true;

    Object.keys(validationRules).forEach(name => {
      const error = validateField(name, values[name]);
      if (error) {
        newErrors[name] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  }, [validateField, validationRules, values]);

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
  }, [initialValues]);

  return {
    values,
    errors,
    touched,
    handleChange,
    handleBlur,
    validateAll,
    reset,
    setValues,
  };
}