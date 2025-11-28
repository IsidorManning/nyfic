import { TimerProvider } from "@/lib/TimerContext";

export default function SessionsLayout({ children }) {
  return (
    <TimerProvider>
      <div className="-mx-4 sm:-mx-6 md:-mx-8 lg:-mx-10 xl:-mx-40">
        {children}
      </div>
    </TimerProvider>
  );
}
