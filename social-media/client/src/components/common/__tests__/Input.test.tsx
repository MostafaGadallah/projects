import { describe, it, expect } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Input } from '../Input';

describe('Input', () => {
  it('labels the field and passes the value through', () => {
    const onChange = (() => {}) as never;
    render(<Input label="Email" value="mostafa@example.com" onChange={onChange} readOnly />);
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('mostafa@example.com');
  });

  it('points the label at the field, so clicking it focuses the input', () => {
    render(<Input label="Email" />);
    const input = screen.getByLabelText('Email') as HTMLInputElement;
    expect(input.id).toBeTruthy();
    expect(document.querySelector(`label[for="${input.id}"]`)).toBeTruthy();
  });

  it('keeps an id the caller supplies', () => {
    render(<Input id="login-email" label="Email" />);
    expect((screen.getByLabelText('Email') as HTMLInputElement).id).toBe('login-email');
  });

  it('tells a screen reader why the field is invalid', () => {
    render(<Input label="Email" error="That address is not valid" />);
    const input = screen.getByLabelText('Email') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe('That address is not valid');
  });

  it('reports typing to the caller', () => {
    let typed = '';
    render(<Input label="Email" onChange={(event) => { typed = event.target.value; }} />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.co' } });
    expect(typed).toBe('a@b.co');
  });

  it('shows the error instead of the hint, not both', () => {
    const { rerender } = render(<Input label="Email" helperText="We never share it" />);
    expect(screen.getByText('We never share it')).toBeTruthy();

    rerender(<Input label="Email" helperText="We never share it" error="That address is not valid" />);
    expect(screen.getByText('That address is not valid')).toBeTruthy();
    expect(screen.queryByText('We never share it')).toBeNull();
  });

  it('gives the caller the real input element', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input label="Email" ref={ref} />);
    expect(ref.current).toBe(screen.getByLabelText('Email'));
  });
});
