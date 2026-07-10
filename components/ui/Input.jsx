import styles from './Field.module.css';

export default function Input({ label, id, className = '', ...props }) {
  const inputId = id ?? props.name;

  return (
    <label className={styles.field} htmlFor={inputId}>
      {label && <span className={styles.label}>{label}</span>}
      <input id={inputId} className={`${styles.control} ${className}`} {...props} />
    </label>
  );
}
