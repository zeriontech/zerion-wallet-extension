import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBackgroundKind } from 'src/ui/components/Background';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageColumn } from 'src/ui/components/PageColumn';
import { PageTop } from 'src/ui/components/PageTop';
import { CircleSpinner } from 'src/ui/ui-kit/CircleSpinner';
import { HStack } from 'src/ui/ui-kit/HStack';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import * as styles from './styles.module.css';

const criteria = [
  ['🚀', 'Multichain Profile'],
  ['💬', 'Social & NFT Activity'],
  ['🦸', 'Zerion OG'],
  ['🧭', 'Days Onchain'],
  ['💎', 'Zerion DNA Holder'],
  ['💸', 'Gas Spent'],
];

export function XpDropScoring() {
  useBackgroundKind({ kind: 'white' });
  const navigate = useNavigate();
  const [counter, setCounter] = useState(1);
  useEffect(() => {
    const timer = setInterval(() => setCounter((value) => value + 1), 1_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (counter > criteria.length) navigate('/xp-drop/claim');
  }, [counter, navigate]);
  return (
    <PageColumn>
      <NavigationTitle title={null} documentTitle="Checking Criteria" />
      <PageTop />
      <VStack gap={24}>
        <div className={styles.progressCounter}>
          <CircleSpinner size="56px" trackColor="var(--white)" />
          <UIText kind="headline/h2" className={styles.progressCounterValue}>
            {counter}
          </UIText>
        </div>
        <VStack gap={0}>
          <UIText kind="headline/hero">Checking Criteria</UIText>
          <UIText kind="headline/h3" color="var(--neutral-500)">
            Let’s check what your wallet is about
          </UIText>
        </VStack>
        <VStack gap={12}>
          {criteria.slice(counter).map(([image, text]) => (
            <HStack key={text} gap={16} alignItems="center" className={styles.criteriaItem}>
              <div className={styles.criteriaImage}>{image}</div>
              <UIText kind="body/accent">{text}</UIText>
            </HStack>
          ))}
        </VStack>
      </VStack>
    </PageColumn>
  );
}
