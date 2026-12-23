import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const MONDAY = new Date(2026, 11, 7, 10, 0, 0);
const TUESDAY = new Date(2026, 11, 8, 10, 0, 0);
const SUNDAY = new Date(2026, 11, 13, 10, 0, 0);

describe('Guided Home Fitness multi-profile UI flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
    vi.useFakeTimers({ now: MONDAY, shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows ProfileSelectScreen on first visit, loads Rekha upon tap, and allows switching back', async () => {
    render(<App />);

    expect(await screen.findByText('Choose Your Profile')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Rekha/i }));

    expect(await screen.findByText(/Monday's Workout/i)).toBeInTheDocument();
    expect(window.location.search).toBe('?profile=rekha');
    expect(screen.getByRole('button', { name: /Switch profile/i })).toHaveTextContent('Rekha');

    fireEvent.click(screen.getByRole('button', { name: /Switch profile/i }));
    expect(await screen.findByText('Choose Your Profile')).toBeInTheDocument();
    expect(window.location.search).toBe('');
  });

  it('supports ?profile=rekha direct link, Watch Video pause/resume, and offline fallback', async () => {
    window.history.replaceState(null, '', '/?profile=rekha');
    render(<App />);

    expect(await screen.findByText(/Monday's Workout/i)).toBeInTheDocument();
    expect(window.location.search).toBe('?profile=rekha');

    fireEvent.click(screen.getByRole('button', { name: /Start Today's Workout/i }));
    expect(screen.getByText('Get Ready')).toBeInTheDocument();
    expect(screen.getByText('Seated Ankle Pumps and Circles')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Skip/i }));
    expect(screen.queryByText('60 Seconds')).not.toBeInTheDocument();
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
    window.localStorage.setItem('ghf_active_profile_id', 'rekha');
    window.localStorage.setItem(
      'ghf_profile_rekha_active_session',
      JSON.stringify({
        cursor: {
          dayId: 'day_1',
          exerciseIndex: 4,
          setIndex: 0,
          stepIndex: 0,
          side: 'both',
          stage: 'active',
        },
        remainingSec: 22,
        elapsedSec: 240,
        savedDate: '2026-12-07',
      })
    );

    render(<App />);
    expect(await screen.findByRole('button', { name: /Continue Workout/i })).toBeInTheDocument();
    expect(screen.getByText(/Paused at Exercise 5 of 11/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue Workout/i }));
    expect(screen.getByText('Chair Sit-to-Stand')).toBeInTheDocument();
    expect(screen.getByText('Slow Pace')).toBeInTheDocument();
    expect(screen.getByText('22')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pause/i })).toBeInTheDocument();
  });

  it('automatically selects the workout by weekday and hides manual day switching for Rekha', async () => {
    window.localStorage.setItem('ghf_active_profile_id', 'rekha');

    const { unmount } = render(<App />);
    expect(await screen.findByText(/Monday's Workout/i)).toBeInTheDocument();
    expect(screen.getByText(/Chair & Standing/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to Day/i })).not.toBeInTheDocument();
    unmount();

    vi.setSystemTime(TUESDAY);
    const { unmount: unmountTuesday } = render(<App />);
    expect(await screen.findByText(/Tuesday's Workout/i)).toBeInTheDocument();
    expect(screen.getByText(/Active Recovery & Mobility/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to Day/i })).not.toBeInTheDocument();
    unmountTuesday();

    vi.setSystemTime(SUNDAY);
    render(<App />);
    expect(await screen.findByText(/Rest & Recovery Day/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start Today's Workout/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to Day/i })).not.toBeInTheDocument();
  });

  it('supports ?profile=bharat daily warm-up, Quick/Full mode toggle, and hides day switching', async () => {
    window.history.replaceState(null, '', '/?profile=bharat');
    render(<App />);

    expect(await screen.findByText('Daily Warm-Up')).toBeInTheDocument();
    expect(screen.getByText('Pre-Sarangi Warm-Up')).toBeInTheDocument();
    expect(screen.getByText(/7 exercises/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to Day/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Quick \(3 min\)/i }));
    expect(screen.getByText(/5 core exercises/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Start Morning Warm-Up/i }));
    expect(screen.getByText(/Warm-Up • 1 of 5/i)).toBeInTheDocument();
    expect(screen.getByText('Seated Ankle Pumps')).toBeInTheDocument();

    // Advance past Ankle Pumps (8s get ready + 40s active) and Seated March (8s + 50s)
    // Next should be Elbow Bends & Forearm Rotations (skipping optional #3 and #4)
    fireEvent.click(screen.getByRole('button', { name: /Skip/i }));
    act(() => {
      vi.advanceTimersByTime(41_000);
    });
    expect(screen.getByText('Gentle Seated March')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Skip/i }));
    act(() => {
      vi.advanceTimersByTime(51_000);
    });
    expect(screen.getByText('Elbow Bends & Forearm Rotations')).toBeInTheDocument();
  });

  it('allows reordering Bharat exercises, persists across reload, and resets to default', async () => {
    window.history.replaceState(null, '', '/?profile=bharat');
    const { unmount } = render(<App />);

    expect(await screen.findByText('Daily Warm-Up')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reorder Exercises/i }));
    expect(screen.getByRole('dialog', { name: 'Reorder Exercises' })).toBeInTheDocument();

    // Move Gentle Seated March up above Seated Ankle Pumps
    fireEvent.click(screen.getByRole('button', { name: 'Move Gentle Seated March up' }));
    expect(
      screen.getByText(/Starting with Seated Ankle Pumps helps keep morning blood pressure steady/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    unmount();

    // Reload and verify custom order persisted into session start
    render(<App />);
    expect(await screen.findByText('Daily Warm-Up')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Start Morning Warm-Up/i }));
    expect(screen.getByText('Gentle Seated March')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));

    // Reset back to default
    fireEvent.click(await screen.findByRole('button', { name: /Reorder Exercises/i }));
    fireEvent.click(screen.getByRole('button', { name: /Reset Default/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    fireEvent.click(screen.getByRole('button', { name: /Start Morning Warm-Up/i }));
    expect(screen.getByText('Seated Ankle Pumps')).toBeInTheDocument();
  });

  it('runs Post-Sarangi Ankle Pumps (30s) cooldown without overwriting morning warm-up checkpoint', async () => {
    window.history.replaceState(null, '', '/?profile=bharat');
    window.localStorage.setItem(
      'ghf_profile_bharat_active_session',
      JSON.stringify({
        cursor: {
          dayId: 'morning_warmup',
          exerciseIndex: 2,
          setIndex: 0,
          stepIndex: 0,
          side: 'both',
          stage: 'active',
        },
        remainingSec: 20,
        elapsedSec: 100,
        savedDate: '2026-12-07',
      })
    );

    render(<App />);
    expect(await screen.findByRole('button', { name: /Continue Workout/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Post-Sarangi Ankle Pumps \(30s\)/i }));
    expect(screen.getByText('Get Ready')).toBeInTheDocument();
    expect(screen.getByText('Seated Ankle Pumps')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Skip/i }));
    act(() => {
      vi.advanceTimersByTime(31_000);
    });
    expect(screen.getByText('Cooldown Complete!')).toBeInTheDocument();
    expect(screen.getByText(/safe to stand up slowly/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to Home/i }));
    expect(await screen.findByRole('button', { name: /Continue Workout/i })).toBeInTheDocument();
  });
});
