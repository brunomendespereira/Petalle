import styles from './Field.module.css';

export default function Select({ label, id, className = '', children, ...props }) {
  const selectId = id ?? props.name;

  return (
    <label className={styles.field} htmlFor={selectId}>
      {label && <span className={styles.label}>{label}</span>}
      <select id={selectId} className={`${styles.control} ${className}`} {...props}>
        {children}
      </select>
    </label>
  );
}
