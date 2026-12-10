import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('App foundation scaffold', () => {
  it('renders the system title', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /Incubyte Event Ticket Booking System/i }),
    ).toBeInTheDocument();
  });
});
