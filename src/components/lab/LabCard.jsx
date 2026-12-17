import React from 'react';

export default function LabCard({ icon, title, description }) {
  return (
    <div className="lab-card">
      <i className={`bi ${icon}`}></i>
      <h3 className="lab-card-title">{title}</h3>
      <p>{description}</p>
    </div>
  );
}
