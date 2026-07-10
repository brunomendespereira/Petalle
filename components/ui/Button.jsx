import styles from './Button.module.css';

export default function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  ...props
}) {
  const classes = [styles.button, styles[variant], fullWidth ? styles.fullWidth : '', className]
    .filter(Boolean)
    .join(' ');

  return <button type="button" className={classes} {...props} />;
}
