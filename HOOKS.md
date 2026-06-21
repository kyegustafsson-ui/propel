# Custom Hooks Reference

**Version:** 1.2.2

All custom React hooks used in the app.

---

## useFormValidation

**File:** `src/hooks/useFormValidation.js`

**Purpose:** Manage form state with real-time validation and visual feedback

**Signature:**
```javascript
useFormValidation(initialValues = {})
  -> {
    values,           // Current field values
    errors,           // Field validation errors
    touched,          // Fields interacted with by user
    setValue,         // Update field value
    setFieldTouched,  // Mark field touched
    validateField,    // Validate single field
    handleChange,     // Change + validate
    handleBlur,       // Touch field
    validateForm,     // Validate all fields
    reset,            // Reset to initial state
    getFieldStyle,    // Get CSS for field (valid/invalid/touched)
    isValid,          // All fields valid?
    isDirty           // Any field touched?
  }
```

**Usage:**
```javascript
const form = useFormValidation({
  entryPrice: '',
  exitPrice: '',
  riskAmount: ''
});

// In JSX
<input
  name="entryPrice"
  value={form.values.entryPrice}
  onChange={(e) => form.setValue(e.target.name, e.target.value)}
  onBlur={(e) => form.handleBlur(e.target.name)}
  style={form.getFieldStyle(e.target.name)}
/>

// Validate with rules
form.validateField('entryPrice', [
  (value) => FormValidator.required(value, 'Entry Price'),
  (value) => FormValidator.positiveNumber(value, 'Entry Price')
]);

// Submit
if (form.isValid) {
  submitTrade(form.values);
  form.reset();
}
```

**Features:**
- Real-time field validation
- Visual feedback (green border = valid, red = invalid)
- Touched state tracking
- Form-wide validation
- Reset capability

**Type Safety:** FormState typedef defined in file

---

## useError

**File:** `src/hooks/useError.js`

**Purpose:** Manage error state and display errors in modal

**Signature:**
```javascript
useError()
  -> {
    error,          // ErrorState object
    showError,      // Show error modal
    clearError,     // Close error modal
    showTradeError, // Show trade-specific error
    showDataError   // Show data loading error
  }
```

**Error State:**
```javascript
{
  isOpen: boolean,
  title: string,
  message: string,
  details: any,
  error: any,
  onRetry: () => void | null
}
```

**Usage:**
```javascript
const { error, showError, clearError } = useError();

// Show error
try {
  const result = await tradingAPI.logTrade(data);
} catch (err) {
  showError(err, 'TradeLogger', () => {
    // Retry logic
  });
}

// In JSX
<ErrorModal
  isOpen={error.isOpen}
  title={error.title}
  message={error.message}
  error={error.error}
  onClose={clearError}
  onRetry={error.onRetry}
/>
```

**Contextual Errors:**
```javascript
// Trade-specific error
showTradeError(error, retryFn);

// Data loading error
showDataError(error, retryFn);
```

**Type Safety:** ErrorState, UseErrorReturn typedefs defined in file

---

## useSettings

**File:** `src/hooks/useSettings.js`

**Purpose:** Manage settings (theme, font) with persistence

**Signature:**
```javascript
useSettings()
  -> {
    theme,      // 'dark' | 'light'
    font,       // Font name ('jetbrains', 'inter', etc)
    toggleTheme,   // () => void
    changeFont     // (fontName: string) => void
  }
```

**Usage:**
```javascript
const { theme, font, toggleTheme, changeFont } = useSettings();

// Toggle dark/light mode
<button onClick={toggleTheme}>
  {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
</button>

// Change font
<select onChange={(e) => changeFont(e.target.value)}>
  <option value="jetbrains">JetBrains Mono</option>
  <option value="inter">Inter</option>
  {/* ... more fonts */}
</select>
```

**Persistence:**
- theme stored in localStorage['theme']
- font stored in localStorage['font']
- Automatically applied to document (CSS variables updated)

**Available Fonts:**
- jetbrains (JetBrains Mono)
- ibmplex (IBM Plex Mono)
- inter (Inter)
- josefin (Josefin Sans)
- ranade (Ranade)
- manrope (Manrope)
- sreda (Sreda)
- comicsans (Comic Sans MS)

---

## Hook Patterns

### Custom Validation Rules

Create reusable validation rules for useFormValidation:

```javascript
const rules = {
  required: (fieldName) => 
    (value) => FormValidator.required(value, fieldName),
  
  positive: (fieldName) =>
    (value) => FormValidator.positiveNumber(value, fieldName),
  
  minMax: (fieldName, min, max) =>
    (value) => FormValidator.length(value, min, max, fieldName)
};

// Use in component
form.validateField('entryPrice', [
  rules.required('Entry Price'),
  rules.positive('Entry Price')
]);
```

### Error Handling Pattern

```javascript
const { showError, clearError } = useError();

const handleSubmit = async () => {
  try {
    const result = await API.submit(data);
    if (!result.success) {
      showError(new Error(result.error), 'Action', () => {
        handleSubmit(); // Retry
      });
    }
  } catch (error) {
    showError(error, 'Component', () => {
      handleSubmit(); // Retry
    });
  }
};
```

### Settings Initialization

Theme and font are loaded on app startup:

```javascript
// App.jsx
useEffect(() => {
  const theme = localStorage.getItem('theme') || 'dark';
  const font = localStorage.getItem('font') || 'jetbrains';
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.fontFamily = getFontFamily(font);
}, []);
```

---

## Hook Performance Tips

1. **Memoize callbacks:**
   ```javascript
   const handleValidate = useCallback((name, rules) => {
     form.validateField(name, rules);
   }, [form.values]); // Dependency on values
   ```

2. **Extract derived state:**
   ```javascript
   const isFormReady = useMemo(() => {
     return form.isValid && form.isDirty;
   }, [form.isValid, form.isDirty]);
   ```

3. **Avoid inline objects in dependencies:**
   ```javascript
   // Bad
   useEffect(() => {
     // ...
   }, [{ name: 'value' }]); // New object every render!

   // Good
   const config = useMemo(() => ({ name: 'value' }), []);
   useEffect(() => {
     // ...
   }, [config]);
   ```

---

## Creating New Hooks

**Template:**
```javascript
/**
 * @typedef {Object} MyHookReturn
 * @property {any} value - Hook value
 * @property {() => void} action - Hook action
 */

/**
 * Description of what hook does
 * @param {any} initialValue - Initial state value
 * @returns {MyHookReturn} Hook return object
 */
export const useMyHook = (initialValue) => {
  const [state, setState] = useState(initialValue);

  const action = useCallback(() => {
    setState(prev => prev); // Update logic
  }, []);

  return { value: state, action };
};

export default useMyHook;
```

**Guidelines:**
- Add JSDoc typedef for return type
- Use useCallback for functions
- Provide clean return interface
- Export as named export + default
- Add comments explaining behavior

---

## Hook Debugging

**Check hook state:**
- Use React DevTools extension
- Expand component in DevTools
- See hook state in "Hooks" panel

**Test hook in isolation:**
```javascript
// Create test component
function TestComponent() {
  const hook = useMyHook();
  return <div>{JSON.stringify(hook)}</div>;
}

// Render in App temporarily to debug
```

**Console logging:**
```javascript
const [state, setState] = useState(init);

useEffect(() => {
  console.log('State changed:', state);
}, [state]);
```

---

## Hooks Checklist

- [x] useFormValidation — Form state + validation
- [x] useError — Error state + display
- [x] useSettings — Theme + font persistence

All hooks are fully typed with JSDoc.
