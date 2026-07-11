import Input from './Input';
import { formatPhoneBR } from '@/lib/phoneMask';

export default function PhoneInput({ onChange, ...props }) {
  function handleChange(event) {
    const formatted = formatPhoneBR(event.target.value);
    onChange({ target: { value: formatted } });
  }

  return <Input {...props} type="tel" inputMode="numeric" onChange={handleChange} />;
}
