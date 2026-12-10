import React from 'react';

export function FormFieldset({ startTitle, endTitle, startContent, endContent, startDescription, endDescription, inputId }: {
  startTitle: React.ReactNode;
  endTitle: React.ReactNode;
  startContent: React.ReactNode;
  endContent: React.ReactNode;
  startDescription?: React.ReactNode;
  endDescription?: React.ReactNode;
  inputId: string;
}) {
  return <fieldset onClick={(event) => { if (event.target === event.currentTarget) document.getElementById(inputId)?.focus(); }}>
    <div><label htmlFor={inputId}>{startTitle}</label><span>{endTitle}</span></div>
    <div>{startContent}{endContent}</div>
    {startDescription || endDescription ? <div><span>{startDescription}</span><span>{endDescription}</span></div> : null}
  </fieldset>;
}
