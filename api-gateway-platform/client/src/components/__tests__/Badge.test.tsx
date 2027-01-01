import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../Badge';

const variantOf = (element: HTMLElement) => element.className.replace('badge ', '');

describe('Badge', () => {
  it('reads a successful status code as success', () => {
    render(<Badge status={200} />);
    expect(variantOf(screen.getByText('200'))).toBe('badge-success');
  });

  it('treats 429 as its own warning, not as a failure', () => {
    render(<Badge status={429} />);
    expect(variantOf(screen.getByText('429'))).toBe('badge-warning');
  });

  it('marks 4xx and 5xx as danger', () => {
    render(<Badge status={404} />);
    expect(variantOf(screen.getByText('404'))).toBe('badge-danger');
    render(<Badge status={503} />);
    expect(variantOf(screen.getByText('503'))).toBe('badge-danger');
  });

  it('keeps 3xx out of the success colour', () => {
    render(<Badge status={302} />);
    expect(variantOf(screen.getByText('302'))).toBe('badge-info');
  });

  it('reads key states the same way an operator would', () => {
    render(<Badge status="ACTIVE" />);
    expect(variantOf(screen.getByText('ACTIVE'))).toBe('badge-success');
    render(<Badge status="REVOKED" />);
    expect(variantOf(screen.getByText('REVOKED'))).toBe('badge-danger');
    render(<Badge status="ADMIN" />);
    expect(variantOf(screen.getByText('ADMIN'))).toBe('badge-warning');
  });

  it('takes a label of its own over the raw status', () => {
    render(<Badge status={200} label="Healthy" />);
    expect(screen.getByText('Healthy')).toBeTruthy();
    expect(screen.queryByText('200')).toBeNull();
  });
});
