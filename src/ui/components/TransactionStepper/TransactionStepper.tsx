import React from 'react';
import styles from './styles.module.css';

export type StepStatus = 'waiting' | 'signing' | 'pending' | 'confirmed' | 'failed';
export interface Step { label: string; status: StepStatus }
export function TransactionStepper({ steps }: { steps: Step[] }) {
  return <ol className={styles.stepper}>{steps.map((step, index) => <li key={`${step.label}:${index}`} className={styles[step.status]} aria-current={step.status === 'signing' || step.status === 'pending' ? 'step' : undefined}><span>{step.status === 'confirmed' ? '✓' : step.status === 'failed' ? '×' : index + 1}</span>{step.label}</li>)}</ol>;
}
