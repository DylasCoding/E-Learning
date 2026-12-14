export type ID = string;

export type ISODateString = string;

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

export interface SelectOption<TValue = string> {
  label: string;
  value: TValue;
}
