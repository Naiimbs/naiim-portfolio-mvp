import React from 'react';
import { parseCaseStudyArray } from '../../../utils/caseStudyContent';

export default function AssestiniCommercial({ content = {} }) {
  const defaultSteps = [
    {
      num: '01',
      title: 'Quotation',
      desc: 'Client price, tax configuration, payment terms and scope captured in a structured commercial document.',
    },
    {
      num: '02',
      title: 'Agreement',
      desc: 'Quote accepted and snapshotted. The agreed price becomes the immutable commercial reference for the project.',
    },
    {
      num: '03',
      title: 'Project Launch',
      desc: 'Accepted quote automatically generates the project structure: tasks, milestones and WBS from the estimation.',
    },
    {
      num: '04',
      title: 'Delivery Tracking',
      desc: 'Project health, margin, time tracking and operational data connected back to the original commercial scope.',
    },
  ];
  const steps = parseCaseStudyArray(content.stepsJson, defaultSteps).filter((step) => step && typeof step === 'object');

  return (
    <section className="case-section alt">
      <div className="container">
        <div className="eyebrow">
          <span></span> {content.eyebrow || '04 · COMMERCIAL WORKFLOW'}
        </div>
        <h2>{content.title || 'From quotation to delivery.'}</h2>
        <p className="case-copy mb-5">
          {content.lead || 'An accepted quotation becomes the commercial reference for the entire project. The Accepted Quote Snapshot preserves the agreed client price, tax configuration, payment terms and scope — creating an immutable source of truth between estimation and delivery.'}
        </p>

        {/* Quote → Project sequence with process steps */}
        <div className="case-process">
          {steps.map((step, idx) => (
            <div key={idx}>
              <b>{step.num}</b>
              <strong>{step.title}</strong>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>

        {/* Visual relationship callout */}
        <div className="mt-4 p-4 rounded-4 border bg-white d-flex flex-wrap align-items-center justify-content-center gap-3 text-center">
          <div>
            <div className="fw-bold" style={{ fontFamily: "'IBM Plex Sans', 'IBM Plex Sans Arabic',sans-serif" }}>
              Quote
            </div>
            <div className="small text-muted">Commercial proposal</div>
          </div>
          <i className="bi bi-arrow-right text-success fs-5"></i>
          <div>
            <div className="fw-bold" style={{ fontFamily: "'IBM Plex Sans', 'IBM Plex Sans Arabic',sans-serif" }}>
              Agreement
            </div>
            <div className="small text-muted">Accepted snapshot</div>
          </div>
          <i className="bi bi-arrow-right text-success fs-5"></i>
          <div>
            <div className="fw-bold" style={{ fontFamily: "'IBM Plex Sans', 'IBM Plex Sans Arabic',sans-serif" }}>
              Project
            </div>
            <div className="small text-muted">Auto-generated</div>
          </div>
          <i className="bi bi-arrow-right text-success fs-5"></i>
          <div>
            <div className="fw-bold" style={{ fontFamily: "'IBM Plex Sans', 'IBM Plex Sans Arabic',sans-serif" }}>
              Delivery
            </div>
            <div className="small text-muted">Monitored vs. agreed scope</div>
          </div>
        </div>
      </div>
    </section>
  );
}
