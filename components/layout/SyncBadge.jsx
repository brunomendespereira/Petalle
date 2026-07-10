import { useLiveQuery } from 'dexie-react-hooks';
import localDb from '@/lib/offline/localDb';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import styles from './TopBar.module.css';

export default function SyncBadge() {
  const online = useOnlineStatus();
  const pendingCount = useLiveQuery(() => localDb.mutationQueue.count(), [], 0);

  if (!online) {
    return <span className={`${styles.badge} ${styles.badgeOffline}`}>Offline</span>;
  }

  if (pendingCount > 0) {
    return (
      <span className={`${styles.badge} ${styles.badgePending}`}>
        {pendingCount} pendente{pendingCount > 1 ? 's' : ''}
      </span>
    );
  }

  return <span className={`${styles.badge} ${styles.badgeSynced}`}>Sincronizado</span>;
}
