export function timerClassName(isRunning: boolean, currentTimer: number): string {
  if (isRunning) {
    return currentTimer <= 10 ? 'timer-urgent' : 'timer-running';
  }
  return currentTimer <= 0 ? 'timer-expired' : 'timer-stopped';
}
