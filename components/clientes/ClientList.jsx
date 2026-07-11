import { useState } from 'react';
import Pill from '@/components/ui/Pill';
import { formatMoney } from '@/lib/money';
import styles from './ClientList.module.css';

function ClientRow({ client, balance, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(client.name);
  const [phone, setPhone] = useState(client.phone ?? '');

  function save() {
    const trimmedName = name.trim();
    if (trimmedName) {
      onEdit(client.id, { name: trimmedName, phone: phone.trim() || null });
    }
    setEditing(false);
  }

  function cancel() {
    setName(client.name);
    setPhone(client.phone ?? '');
    setEditing(false);
  }

  if (editing) {
    return (
      <div className={styles.entry}>
        <div className={styles.editRow}>
          <input
            className={styles.editInput}
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label={`Editar nome de ${client.name}`}
            autoFocus
          />
          <input
            className={styles.editInput}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            aria-label={`Editar telefone de ${client.name}`}
            placeholder="Telefone"
          />
        </div>
        <button type="button" className={styles.iconBtn} onClick={save} aria-label="Salvar">
          ✓
        </button>
        <button type="button" className={styles.iconBtn} onClick={cancel} aria-label="Cancelar">
          ✕
        </button>
      </div>
    );
  }

  return (
    <div className={styles.entry}>
      <div className={styles.info}>
        <div className={styles.name}>{client.name}</div>
        {client.phone && <div className={styles.phone}>{client.phone}</div>}
      </div>
      {balance > 0 ? (
        <Pill tone="neutral">Deve {formatMoney(balance)}</Pill>
      ) : (
        <Pill tone="positive">Em dia</Pill>
      )}
      <button
        type="button"
        className={styles.iconBtn}
        onClick={() => setEditing(true)}
        aria-label={`Editar ${client.name}`}
      >
        ✎
      </button>
      <button
        type="button"
        className={styles.iconBtn}
        onClick={() => onDelete(client.id)}
        aria-label={`Excluir ${client.name}`}
      >
        ✕
      </button>
    </div>
  );
}

export default function ClientList({ clients, balances, onEdit, onDelete }) {
  if (clients.length === 0) {
    return <p className={styles.empty}>Nenhum cliente cadastrado ainda.</p>;
  }

  return (
    <div>
      {clients.map((client) => (
        <ClientRow
          key={client.id}
          client={client}
          balance={balances[client.id] ?? 0}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
