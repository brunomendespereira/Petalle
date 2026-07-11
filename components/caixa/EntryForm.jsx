import { useState } from 'react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PhoneInput from '@/components/ui/PhoneInput';
import Select from '@/components/ui/Select';
import { PAYMENT_METHODS } from '@/lib/paymentMethods';
import styles from './EntryForm.module.css';

function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export default function EntryForm({ categories, clients, onSubmit, onAddClient }) {
  const [type, setType] = useState('entrada');
  const [date, setDate] = useState(todayIso);
  const [value, setValue] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [clientId, setClientId] = useState('');
  const [description, setDescription] = useState('');
  const [addingClient, setAddingClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');

  const filteredCategories = categories.filter((category) => category.type === type);

  function reset() {
    setValue('');
    setCategoryId('');
    setClientId('');
    setDescription('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const numericValue = Number(String(value).replace(',', '.'));
    if (!numericValue || numericValue <= 0) return;

    onSubmit({
      type,
      date,
      value: numericValue,
      categoryId: categoryId || null,
      clientId: clientId || null,
      paymentMethod,
      description: description || null,
    });
    reset();
  }

  async function handleAddClient() {
    const trimmedName = newClientName.trim();
    if (!trimmedName) return;

    const client = await onAddClient({ name: trimmedName, phone: newClientPhone.trim() || null });
    setClientId(client.id);
    setNewClientName('');
    setNewClientPhone('');
    setAddingClient(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.toggle}>
        <button
          type="button"
          className={`${styles.toggleBtn} ${type === 'entrada' ? styles.activeEntrada : ''}`}
          onClick={() => setType('entrada')}
        >
          ↑ Entrada
        </button>
        <button
          type="button"
          className={`${styles.toggleBtn} ${type === 'saida' ? styles.activeSaida : ''}`}
          onClick={() => setType('saida')}
        >
          ↓ Saída
        </button>
      </div>

      <div className={styles.grid2}>
        <Input
          label="Data"
          type="date"
          name="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          required
        />
        <Input
          label="Valor (R$)"
          name="value"
          inputMode="decimal"
          placeholder="0,00"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
        />
      </div>

      <div className={styles.grid2}>
        <Select
          label="Categoria"
          name="categoryId"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">Nenhuma</option>
          {filteredCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select
          label="Pagamento"
          name="paymentMethod"
          value={paymentMethod}
          onChange={(event) => setPaymentMethod(event.target.value)}
        >
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method}>
              {method}
            </option>
          ))}
        </Select>
      </div>

      <Select
        label="Cliente (opcional)"
        name="clientId"
        value={clientId}
        onChange={(event) => setClientId(event.target.value)}
      >
        <option value="">Nenhum</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id}>
            {client.name}
          </option>
        ))}
      </Select>

      {addingClient ? (
        <div className={styles.newClient}>
          <Input
            label="Nome do cliente"
            name="newClientName"
            value={newClientName}
            onChange={(event) => setNewClientName(event.target.value)}
          />
          <PhoneInput
            label="Telefone (opcional)"
            name="newClientPhone"
            value={newClientPhone}
            onChange={(event) => setNewClientPhone(event.target.value)}
          />
          <div className={styles.newClientActions}>
            <Button type="button" onClick={handleAddClient}>
              Adicionar cliente
            </Button>
            <Button type="button" variant="ghost" onClick={() => setAddingClient(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" className={styles.newClientLink} onClick={() => setAddingClient(true)}>
          + Novo cliente
        </button>
      )}

      <Input
        label="Descrição (opcional)"
        name="description"
        placeholder="Ex: Cliente Maria - manicure"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />

      <Button type="submit" fullWidth>
        + Adicionar lançamento
      </Button>
    </form>
  );
}
