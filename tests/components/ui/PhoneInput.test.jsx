import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PhoneInput from '@/components/ui/PhoneInput';

describe('PhoneInput', () => {
  it('mascara os dígitos digitados e repassa o valor mascarado no onChange', () => {
    const handleChange = vi.fn();
    render(<PhoneInput label="Telefone" name="phone" value="" onChange={handleChange} />);

    fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: '11999990000' } });

    expect(handleChange).toHaveBeenCalledWith(
      expect.objectContaining({ target: expect.objectContaining({ value: '(11) 99999-0000' }) })
    );
  });

  it('exibe o valor já mascarado recebido via prop', () => {
    render(
      <PhoneInput label="Telefone" name="phone" value="(11) 99999-0000" onChange={() => {}} />
    );

    expect(screen.getByLabelText('Telefone')).toHaveValue('(11) 99999-0000');
  });
});
