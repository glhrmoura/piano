type Listener = () => void;

const pressed = new Set<string>();
const listeners = new Set<Listener>();

export const pressedNotes: ReadonlySet<string> = pressed;

export const setNotePressed = (note: string, isPressed: boolean) => {
  if (isPressed === pressed.has(note)) return;
  if (isPressed) pressed.add(note);
  else pressed.delete(note);
  listeners.forEach((listener) => listener());
};

export const subscribePressedNotes = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
