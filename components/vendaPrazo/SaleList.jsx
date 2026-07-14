import { useState } from 'react';
import Pill from '@/components/ui/Pill';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';
import ErrorBanner from '@/components/ui/ErrorBanner';
import { formatMoney } from '@/lib/money';
import { parseLocalDate } from '@/lib/dates';
import { PAYMENT_METHODS } from '@/lib/paymentMethods';
import { toCents, remainingValue } from '@/lib/creditSaleCalculations';
import styles from './SaleList.module.css';

function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function PayForm({ sale, onPay, onCancel }) {
  const remaining = remainingValue(sale);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [paidAt, setPaidAt] = useState(todayIso);
  const [amount, setAmount] = useState(() => remaining.toFixed(2).replace('.', ','));
  const [error, setError] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const numericAmount = Number(String(amount).replace(',', '.'));
    if (!numericAmount || numericAmount <= 0) {
      setError('Informe um valor válido');
      return;
    }
    if (toCents(numericAmount) > toCents(remaining)) {
      setError(`O valor não pode ser maior que o restante (${formatMoney(remaining)})`);
      return;
    }
    onPay(sale.id, { paymentMethod, paidAt, amount: numericAmount });
  }

  return (
    <form className={styles.payForm} onSubmit={handleSubmit}>
      {error && (
        <div className={styles.payFormError}>
          <ErrorBanner>{error}</ErrorBanner>
        </div>
      )}
      <Input
        label="Valor recebido (R$)"
        inputMode="decimal"
        value={amount}
        onChange={(event) => {
          setAmount(event.target.value);
          setError(null);
        }}
        required
      />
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
        <Button type="submit">Confirmar recebimento</Button>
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
  const isPartial = !isPaid && (sale.paidValue ?? 0) > 0;

  return (
    <div className={styles.entry}>
      <div className={styles.row}>
        <div className={styles.info}>
          <div className={styles.client}>{clientName}</div>
          <div className={styles.meta}>
            {sale.description} · vence{' '}
            {parseLocalDate(sale.dueDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
            {categoryName && ` · ${categoryName}`}
          </div>
          {isPartial && (
            <div className={styles.meta}>
              Recebido {formatMoney(sale.paidValue)} de {formatMoney(sale.value)} · falta{' '}
              {formatMoney(remainingValue(sale))}
            </div>
          )}
          {!isPaid && !paying && (
            <button type="button" className={styles.payLink} onClick={() => setPaying(true)}>
              Registrar recebimento
            </button>
          )}
        </div>
        <span className={styles.value}>{formatMoney(sale.value)}</span>
        <Pill tone={isPaid ? 'positive' : 'neutral'}>
          {isPaid ? 'Paga' : isPartial ? 'Parcial' : 'Pendente'}
        </Pill>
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
