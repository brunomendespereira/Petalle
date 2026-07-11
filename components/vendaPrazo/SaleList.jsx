import { useState } from 'react';
import Pill from '@/components/ui/Pill';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';
import { formatMoney } from '@/lib/money';
import { parseLocalDate } from '@/lib/dates';
import { PAYMENT_METHODS } from '@/lib/paymentMethods';
import styles from './SaleList.module.css';

function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function PayForm({ sale, onPay, onCancel }) {
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [paidAt, setPaidAt] = useState(todayIso);

  function handleSubmit(event) {
    event.preventDefault();
    onPay(sale.id, { paymentMethod, paidAt });
  }

  return (
    <form className={styles.payForm} onSubmit={handleSubmit}>
      <Select
        label="Forma de pagamento"
        value={paymentMethod}
        onChange={(event) => setPaymentMethod(event.target.value)}
      >
        {PAYMENT_METHODS.map((method) => (
          <option key={method} value={method}>
            {method}
          </option>
        ))}
      </Select>
      <Input
        label="Data do pagamento"
        type="date"
        value={paidAt}
        onChange={(event) => setPaidAt(event.target.value)}
      />
      <div className={styles.actions}>
        <Button type="submit">Confirmar pagamento</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function SaleRow({ sale, clientName, categoryName, onPay }) {
  const [paying, setPaying] = useState(false);
  const isPaid = sale.status === 'paga';

  return (
    <div className={styles.entry}>
      <div className={styles.row}>
        <div className={styles.info}>
          <div className={styles.client}>{clientName}</div>
          <div className={styles.meta}>
            {sale.description} · vence {parseLocalDate(sale.dueDate).toLocaleDateString('pt-BR')}
            {categoryName && ` · ${categoryName}`}
          </div>
          {!isPaid && !paying && (
            <button type="button" className={styles.payLink} onClick={() => setPaying(true)}>
              Marcar como paga
            </button>
          )}
        </div>
        <span className={styles.value}>{formatMoney(sale.value)}</span>
        <Pill tone={isPaid ? 'positive' : 'neutral'}>{isPaid ? 'Paga' : 'Pendente'}</Pill>
      </div>
      {paying && (
        <PayForm
          sale={sale}
          onPay={(id, data) => {
            onPay(id, data);
            setPaying(false);
          }}
          onCancel={() => setPaying(false)}
        />
      )}
    </div>
  );
}

export default function SaleList({ sales, clients, categories, onPay }) {
  if (sales.length === 0) {
    return <p className={styles.empty}>Nenhuma venda a prazo cadastrada ainda.</p>;
  }

  function clientName(clientId) {
    return clients.find((client) => client.id === clientId)?.name ?? 'Cliente removido';
  }

  function categoryName(categoryId) {
    return categories.find((category) => category.id === categoryId)?.name;
  }

  return (
    <div>
      {sales.map((sale) => (
        <SaleRow
          key={sale.id}
          sale={sale}
          clientName={clientName(sale.clientId)}
          categoryName={categoryName(sale.categoryId)}
          onPay={onPay}
        />
      ))}
    </div>
  );
}
