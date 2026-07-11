import { useState } from 'react';
import Input from '@/components/ui/Input';
import PhoneInput from '@/components/ui/PhoneInput';
import Button from '@/components/ui/Button';

export default function NewClientForm({ onAdd }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    onAdd({ name: trimmedName, phone: phone.trim() || null });
    setName('');
    setPhone('');
  }

  return (
    <form onSubmit={handleSubmit}>
      <Input
        label="Nome"
        name="name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
      />
      <PhoneInput
        label="Telefone (opcional)"
        name="phone"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <Button type="submit" fullWidth>
        + Novo cliente
      </Button>
    </form>
  );
}
