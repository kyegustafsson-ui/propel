/**
 * Icon Component — Wrapper for Feather Icons
 * Provides consistent sizing, theming, and spacing for all icons
 *
 * @typedef {object} IconProps
 * @property {React.ElementType} as - Feather icon component to render (e.g., FileText, Settings)
 * @property {number} [size=20] - Icon size in pixels
 * @property {string} [color='currentColor'] - Icon color (inherits text color by default)
 * @property {string} [className=''] - Additional CSS classes
 * @property {React.CSSProperties} [style={}] - Inline styles
 * @property {string} [label=''] - Accessibility label (aria-label)
 * @property {string} [title=''] - Tooltip title on hover
 *
 * @param {IconProps} props - Icon properties
 * @returns {React.ReactElement}
 */
const Icon = ({
  as: Component,
  size = 20,
  color = 'currentColor',
  className = '',
  style = {},
  label = '',
  title = '',
  ...rest
}) => {
  // Validate Component prop
  if (!Component) {
    console.warn('Icon: Missing "as" prop. Provide a Feather icon component.');
    return null;
  }

  return (
    <Component
      size={size}
      color={color}
      className={`icon ${className}`}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
        ...style
      }}
      aria-label={label}
      title={title}
      {...rest}
    />
  );
};

export default Icon;
