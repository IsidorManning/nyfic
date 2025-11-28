declare module 'canvas-confetti' {
  export type ConfettiOptions = {
    particleCount?: number;
    angle?: number;
    spread?: number;
    startVelocity?: number;
    decay?: number;
    scalar?: number;
    origin?: { x?: number; y?: number };
  };
  export type CanvasConfetti = (options?: ConfettiOptions) => void;
  const confetti: CanvasConfetti;
  export default confetti;
}
