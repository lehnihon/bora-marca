import { fireEvent, screen } from '@testing-library/react-native';

/** Abre o seletor do campo e escolhe, como o diálogo do sistema faria. */
export async function pick(name: string, date: Date) {
  await fireEvent.press(await screen.findByTestId(`field-${name}`));
  await fireEvent(screen.getByTestId(`picker-${name}`), 'valueChange', {}, date);
}

export const pickDate = (name: string, iso: string) => pick(name, new Date(`${iso}T12:00:00`));
export const pickTime = (name: string, time: string) =>
  pick(name, new Date(`2030-01-01T${time}:00`));
