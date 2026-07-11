import { useState } from 'react';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';

export default function NewSaleForm({ clients, onAdd }) {
  const [clientId, setClientId] = useState('');
  const [description, setDescription] = useState('');
  const [value, setValue] = useState('');
  const [dueDate, setDueDate] = useState('');

  function reset() {
    setClientId('');
    setDescription('');
    setValue('');
    setDueDate('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const numericValue = Number(String(value).replace(',', '.'));
    if (!clientId || !description.trim() || !numericValue || numericValue <= 0 || !dueDate) return;

    onAdd({ clientId, description: description.trim(), value: numericValue, dueDate });
    reset();
  }

  return (
    <form onSubmit={handleSubmit}>
      <Select
        label="Cliente"
        name="clientId"
        value={clientId}
        onChange={(event) => setClientId(event.target.value)}
        required
      >
        <option value="">Selecione</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id}>
            {client.name}
          </option>
        ))}
      </Select>
      <Input
        label="Descrição"
        name="description"
        placeholder="Ex: Pacote unhas em gel"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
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
      <Input
        label="Vencimento"
        type="date"
        name="dueDate"
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
        required
      />
      <Button type="submit" fullWidth>
        + Nova venda a prazo
      </Button>
    </form>
  );
}
