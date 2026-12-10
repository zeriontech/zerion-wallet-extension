import React from 'react';
import { Link, Route, Routes, type To } from 'react-router-dom';
import { useBackgroundKind } from 'src/ui/components/Background';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageBottom } from 'src/ui/components/PageBottom';
import { PageColumn } from 'src/ui/components/PageColumn';
import { PageStickyFooter } from 'src/ui/components/PageStickyFooter';
import { Button } from 'src/ui/ui-kit/Button';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import { XpDropScoring } from './XpDropScoring';
import * as styles from './styles.module.css';

function Step({
  title,
  text,
  image,
  next,
  button,
}: {
  title: string;
  text: string;
  image: string;
  next: To;
  button: string;
}) {
  useBackgroundKind({ kind: 'white' });
  return (
    <>
      <PageColumn>
        <NavigationTitle title={null} documentTitle={title} />
        <VStack gap={32} className={styles.onboardingStep}>
          <VStack gap={0}>
            <UIText kind="headline/h3" color="var(--neutral-800)">
              Welcome to
            </UIText>
            <UIText kind="headline/hero" className={styles.gradientText}>
              {title}
            </UIText>
          </VStack>
          <img
            alt=""
            src={`https://cdn.zerion.io/images/dna-assets/extension-xp-drop-${image}.png`}
            srcSet={`https://cdn.zerion.io/images/dna-assets/extension-xp-drop-${image}.png, https://cdn.zerion.io/images/dna-assets/extension-xp-drop-${image}_2x.png 2x`}
            className={styles.coverImage}
          />
          <UIText kind="body/accent" className={styles.onboardingText} color="var(--neutral-700)">
            {text}
          </UIText>
        </VStack>
      </PageColumn>
      <PageStickyFooter>
        <Button kind="primary" as={Link} to={next}>
          {button}
        </Button>
        <PageBottom />
      </PageStickyFooter>
    </>
  );
}

const steps = [
  [
    '',
    'Rewards',
    'Unlock exclusive rewards by completing quests using Zerion Wallet',
    'rewards',
    '/xp-drop/onboarding/quests',
    'Continue',
  ],
  [
    '/quests',
    'Quests',
    'Each quest brings you closer to more XP and higher Levels',
    'quests',
    '/xp-drop/onboarding/new-home-for-dna',
    'Continue',
  ],
  [
    '/new-home-for-dna',
    'New Home for DNA',
    'All DNA on the wallet will be merged, stats combined and moved to the Zero Network',
    'dna',
    '/xp-drop/onboarding/levels',
    'Continue',
  ],
  [
    '/levels',
    'Levels',
    'Higher levels unlock unique quests, perks and rewards',
    'levels',
    '/xp-drop/onboarding/scoring',
    'Check Your Level',
  ],
] as const;

export function XpDropOnboarding() {
  return (
    <Routes>
      {steps.map(([path, title, text, image, next, button]) => (
        <Route
          key={path}
          path={path || '/'}
          element={<Step title={title} text={text} image={image} next={next} button={button} />}
        />
      ))}
      <Route path="/scoring" element={<XpDropScoring />} />
    </Routes>
  );
}
