import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const STAGE_LABELS = ['01', '02', '03', '04', null];
const STAGE_ICONS = [
  'bi-tools',
  'bi-buildings',
  'bi-box-seam',
  'bi-vector-pen',
  'bi-stars',
];

export default function Timeline({ customTimeline }) {
  const { t } = useTranslation();
  const defaultSteps = t('about.timeline', { returnObjects: true }) || [];
  const steps = Array.isArray(customTimeline) && customTimeline.length > 0 ? customTimeline : defaultSteps;
  const currentStepFallback = Array.isArray(defaultSteps) ? defaultSteps[defaultSteps.length - 1] : null;
  const [activeIndex, setActiveIndex] = useState(Math.max(steps.length - 1, 0));
  const selectedIndex = Math.min(activeIndex, Math.max(steps.length - 1, 0));
  const activeStep = steps[selectedIndex];
  const progress = steps.length > 1 ? (selectedIndex / (steps.length - 1)) * 100 : 100;

  return (
    <div
      className="journey-flow"
      role="group"
      aria-label={t('about.eyebrow', 'The Journey')}
      style={{ '--journey-progress': `${progress}%` }}
    >
      <div className="journey-flow__track">
        <svg
          className="journey-flow__route"
          viewBox="0 0 1000 240"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className="journey-flow__route-base"
            d="M 100 160 C 165 160 230 80 300 80 S 435 160 500 160 S 635 80 700 80 S 835 160 900 160"
          />
          <path
            className="journey-flow__route-progress"
            d="M 100 160 C 165 160 230 80 300 80 S 435 160 500 160 S 635 80 700 80 S 835 160 900 160"
            pathLength="100"
            style={{ strokeDasharray: '100', strokeDashoffset: `${100 - progress}` }}
          />
        </svg>

        {steps.map((item, index) => {
          const isActive = selectedIndex === index;
          const isCurrentStep = index === steps.length - 1;
          const label = STAGE_LABELS[index] ?? t('about.nowLabel', 'NOW');
          const compactTitle = item.shortTitle || (isCurrentStep && currentStepFallback?.shortTitle) || item.title;
          const compactCaption = item.nodeCaption || (isCurrentStep && currentStepFallback?.nodeCaption) || item.small;
          return (
            <button
              className={`journey-node${isActive ? ' is-active' : ''}`}
              key={`${item.title || 'stage'}-${index}`}
              type="button"
              aria-pressed={isActive}
              aria-label={`${label}: ${item.title}${item.subtitle ? ` ${item.subtitle}` : ''}`}
              onClick={() => setActiveIndex(index)}
              style={{ '--journey-node-x': `${10 + index * 20}%`, '--journey-node-y': index % 2 === 0 ? '66.7%' : '33.3%' }}
            >
              <span className="journey-node__topline">
                <span className="journey-node__number">{label}</span>
                <i className={`bi ${STAGE_ICONS[index] || 'bi-stars'}`} aria-hidden="true" />
              </span>
              <span className="journey-node__title">{compactTitle}</span>
              {item.subtitle && <span className="journey-node__subtitle">{item.subtitle}</span>}
              {compactCaption && <span className="journey-node__caption">{compactCaption}</span>}
            </button>
          );
        })}
      </div>

      {activeStep && (
        <div className="journey-detail" key={selectedIndex} aria-live="polite" aria-atomic="true">
          <span className="journey-detail__index">{STAGE_LABELS[selectedIndex] ?? t('about.nowLabel', 'NOW')}</span>
          <div className="journey-detail__content">
            <h3>{activeStep.title}</h3>
            {activeStep.subtitle && <p className="journey-detail__subtitle">{activeStep.subtitle}</p>}
            {activeStep.small && <p className="journey-detail__description">{activeStep.small}</p>}
          </div>
          {selectedIndex === steps.length - 1 && (
            <span className="journey-detail__current">
              <span /> {t('about.nowLabel', 'NOW')}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
