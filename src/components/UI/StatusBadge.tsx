import styles from './UI.module.css';

interface StatusBadgeProps {
  text: string;
  color: string;
}

export default function StatusBadge({ text, color }: StatusBadgeProps) {
  return (
    <div className={styles.badge} style={{ color, borderColor: color }}>
      {text}
    </div>
  );
}
