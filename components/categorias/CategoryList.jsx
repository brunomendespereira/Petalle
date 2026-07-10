import { useState } from 'react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import styles from './CategoryList.module.css';

function CategoryRow({ category, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);

  function save() {
    const trimmed = name.trim();
    if (trimmed && trimmed !== category.name) {
      onEdit(category.id, trimmed);
    }
    setEditing(false);
  }

  function cancel() {
    setName(category.name);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className={styles.row}>
        <input
          className={styles.editInput}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') save();
            if (event.key === 'Escape') cancel();
          }}
          aria-label={`Editar nome de ${category.name}`}
          autoFocus
        />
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
    <div className={styles.row}>
      <span className={styles.name}>{category.name}</span>
      <button
        type="button"
        className={styles.iconBtn}
        onClick={() => setEditing(true)}
        aria-label={`Editar ${category.name}`}
      >
        ✎
      </button>
      <button
        type="button"
        className={styles.iconBtn}
        onClick={() => onDelete(category.id)}
        aria-label={`Excluir ${category.name}`}
      >
        ✕
      </button>
    </div>
  );
}

export default function CategoryList({ title, categories, onAdd, onEdit, onDelete }) {
  const [newName, setNewName] = useState('');

  function handleAdd(event) {
    event.preventDefault();
    if (!newName.trim()) return;
    onAdd(newName.trim());
    setNewName('');
  }

  return (
    <Card title={title}>
      {categories.map((category) => (
        <CategoryRow key={category.id} category={category} onEdit={onEdit} onDelete={onDelete} />
      ))}
      <form onSubmit={handleAdd} className={styles.addForm}>
        <input
          placeholder="Nova categoria"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          aria-label={`Nova categoria em ${title}`}
        />
        <Button type="submit">+</Button>
      </form>
    </Card>
  );
}
