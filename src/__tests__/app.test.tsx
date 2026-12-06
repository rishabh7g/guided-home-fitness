import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('Guided Home Fitness multi-profile UI flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows ProfileSelectScreen on first visit, loads Elena upon tap, and allows switching back', async () => {
    render(<App />);

    expect(await screen.findByText('Choose Your Profile')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Elena/i }));

    expect(await screen.findByText(/Ready to Move, Elena\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Today's Workout: Day 1/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Switch profile/i }));
    expect(await screen.findByText('Choose Your Profile')).toBeInTheDocument();
  });

  it('supports ?profile=elena direct link, Watch Video pause/resume, and offline fallback', async () => {
    window.history.replaceState(null, '', '/?profile=elena');
    render(<App />);

    expect(await screen.findByText(/Ready to Move, Elena\?/i)).toBeInTheDocument();
    expect(window.location.search).toBe('');

    vi.useFakeTimers();

    fireEvent.click(screen.getByRole('button', { name: /Start Today's Workout/i }));
    expect(screen.getByText('Get Ready')).toBeInTheDocument();
    expect(screen.getByText('Seated Ankle Pumps and Circles')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Skip/i }));
    expect(screen.getByText('60 Seconds')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pause/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Watch Video/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTitle('Seated Ankle Pumps and Circles')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Resume/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close Video' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pause/i })).toBeInTheDocument();

    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: false,
    });
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });

    fireEvent.click(screen.getByRole('button', { name: /Watch Video/i }));
    expect(screen.getByText(/Connect to internet to watch video/i)).toBeInTheDocument();
  });

  it('offers Continue Workout for timed same-day checkpoints and restores remaining time', async () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');

    window.localStorage.setItem('ghf_active_profile_id', 'elena');
    window.localStorage.setItem(
      'ghf_profile_elena_active_session',
      JSON.stringify({
        cursor: {
          dayId: 'day_1',
          exerciseIndex: 2,
          setIndex: 0,
          stepIndex: 0,
          side: 'both',
          stage: 'active',
        },
        remainingSec: 30,
        elapsedSec: 240,
        savedDate: `${yyyy}-${mm}-${dd}`,
      })
    );

    render(<App />);
    expect(await screen.findByRole('button', { name: /Continue Workout/i })).toBeInTheDocument();
    expect(screen.getByText(/Paused at Exercise 3 of 7/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue Workout/i }));
    expect(screen.getByText('Chair Sit-to-Stand')).toBeInTheDocument();
    expect(screen.getByText('40 Seconds (Slow Pace)')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pause/i })).toBeInTheDocument();
  });

  it('switches between Day 1 and Day 2 on the Home screen', async () => {
    window.localStorage.setItem('ghf_active_profile_id', 'elena');
    render(<App />);

    expect(await screen.findByText(/Today's Workout: Day 1/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Switch to Day 2/i }));
    expect(screen.getByText(/Today's Workout: Day 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Posture, Side Glutes & Core/i)).toBeInTheDocument();
  });
});
