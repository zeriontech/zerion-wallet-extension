import React from 'react';
import { VStack } from 'src/ui/ui-kit/VStack';
import { UIText } from 'src/ui/ui-kit/UIText';
import type { UnverifiedReason } from './simulationWarningHelpers';
import * as styles from './UnverifiedWarning.module.css';

const DESCRIPTION: Record<UnverifiedReason, string> = {
  'unsupported-network':
    'Our security provider Blockaid does not support this network for security checks. Please proceed with caution.',
  'simulation-incomplete':
    'We were unable to simulate the transaction or complete all security checks. Please proceed with caution. Security checks are powered by Blockaid.',
};

export function UnverifiedWarning({
  reason = 'unsupported-network',
}: {
  reason?: UnverifiedReason;
}) {
  return (
    <div className={styles.card}>
      <VStack gap={8}>
        <UIText kind="small/accent" color="currentColor">
          Transaction Unverified
        </UIText>
        <UIText kind="small/regular" color="currentColor">
          {DESCRIPTION[reason]}
        </UIText>
      </VStack>
    </div>
  );
}
